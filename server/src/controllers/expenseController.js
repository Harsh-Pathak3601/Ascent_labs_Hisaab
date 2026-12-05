import { Expense } from '../models/Expense.js';
import { Squad } from '../models/Squad.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { computeSplits } from '../services/splitEngine.js';
import { recordActivity } from '../services/activityService.js';
import { withOptionalTransaction } from '../services/transactionHelper.js';
import { getActiveMember } from './squadController.js';
import { emitToSquad } from '../sockets/index.js';
import { createNotificationsForUsers } from '../services/notificationService.js';
import { formatINR } from '../utils/money.js';

function assertSquadParticipants(squad, paidBy, participants) {
  const activeIds = new Set(
    squad.members
      .filter((m) => m.membershipStatus === 'active')
      .map((m) => String(m.userId))
  );

  if (!activeIds.has(String(paidBy))) {
    throw new ApiError(400, 'Payer (paidBy) must be an active member of the squad');
  }

  for (const p of participants) {
    if (!activeIds.has(String(p.userId))) {
      throw new ApiError(
        400,
        `Participant ${p.userId} is not an active member of this squad`
      );
    }
  }
}

export const createExpense = asyncHandler(async (req, res) => {
  const {
    squadId,
    title,
    description,
    totalAmount,
    paidBy,
    splitType,
    participants,
    category,
    expenseDate,
    receiptUrl,
  } = req.body;

  const squad = await Squad.findById(squadId);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'Only active squad members can add expenses');
  }

  assertSquadParticipants(squad, paidBy, participants);

  const computedParticipants = computeSplits({
    totalAmount,
    splitType,
    participants,
  });

  const expense = await withOptionalTransaction(async (session) => {
    const doc = new Expense({
      squadId: squad._id,
      title,
      description,
      totalAmount,
      paidBy,
      participants: computedParticipants,
      splitType,
      category,
      expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      receiptUrl: receiptUrl || '',
      createdBy: req.user._id,
    });
    await doc.save({ session });

    await recordActivity(
      {
        squadId: squad._id,
        userId: req.user._id,
        actionType: 'expense_added',
        relatedEntityId: doc._id,
        description: `${req.user.name} logged "${doc.title}" (${formatINR(doc.totalAmount)}).`,
      },
      session
    );

    return doc;
  });

  emitToSquad(squad._id, 'expense:added', {
    squadId: squad._id,
    expense,
  });

  const activeIds = squad.members
    .filter((m) => m.membershipStatus === 'active')
    .map((m) => m.userId);
  await createNotificationsForUsers({
    userIds: activeIds,
    excludeUserId: req.user._id,
    squadId: squad._id,
    type: 'expense_added',
    title: `New expense in ${squad.name}`,
    message: `${req.user.name} added "${expense.title}" (${formatINR(expense.totalAmount)}).`,
    relatedEntityId: expense._id,
  });

  res.status(201).json({
    success: true,
    expense,
  });
});

export const getExpenses = asyncHandler(async (req, res) => {
  const { squadId, category, paidBy, search, startDate, endDate } = req.query;

  // Determine allowed squads for data isolation
  const userSquads = await Squad.find({
    members: {
      $elemMatch: { userId: req.user._id, membershipStatus: 'active' },
    },
  }).select('_id');

  const allowedSquadIds = userSquads.map((s) => String(s._id));

  const query = {};
  if (squadId) {
    if (!allowedSquadIds.includes(String(squadId))) {
      throw new ApiError(403, 'You do not have access to this squad');
    }
    query.squadId = squadId;
  } else {
    query.squadId = { $in: allowedSquadIds };
  }

  if (category) query.category = category;
  if (paidBy) query.paidBy = paidBy;
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }
  if (startDate || endDate) {
    query.expenseDate = {};
    if (startDate) query.expenseDate.$gte = new Date(startDate);
    if (endDate) query.expenseDate.$lte = new Date(endDate);
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const skip = (page - 1) * limit;

  const [expenses, total] = await Promise.all([
    Expense.find(query)
      .populate('paidBy', 'name email profileImage')
      .populate('participants.userId', 'name email profileImage')
      .sort({ expenseDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Expense.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    count: expenses.length,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    expenses,
  });
});

export const getExpenseById = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id)
    .populate('paidBy', 'name email profileImage')
    .populate('participants.userId', 'name email profileImage');

  if (!expense) throw new ApiError(404, 'Expense not found');

  const squad = await Squad.findById(expense.squadId);
  if (!squad || !getActiveMember(squad, req.user._id)) {
    throw new ApiError(403, 'You do not have permission to view this expense');
  }

  res.status(200).json({
    success: true,
    expense,
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');

  const squad = await Squad.findById(expense.squadId);
  if (!squad) throw new ApiError(404, 'Associated squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'You are not an active member of this squad');
  }

  const isCreatorOrPayer =
    String(expense.createdBy) === String(req.user._id) ||
    String(expense.paidBy) === String(req.user._id);
  const isPrivileged = ['owner', 'admin'].includes(requester.role);

  if (!isCreatorOrPayer && !isPrivileged) {
    throw new ApiError(403, 'You do not have permission to edit this expense');
  }

  const nextTotal = req.body.totalAmount ?? expense.totalAmount;
  const nextPaidBy = req.body.paidBy ?? expense.paidBy;
  const nextSplitType = req.body.splitType ?? expense.splitType;
  const nextParticipants = req.body.participants ?? expense.participants;

  assertSquadParticipants(squad, nextPaidBy, nextParticipants);

  const recomputed = computeSplits({
    totalAmount: nextTotal,
    splitType: nextSplitType,
    participants: nextParticipants,
  });

  await withOptionalTransaction(async (session) => {
    if (req.body.title !== undefined) expense.title = req.body.title;
    if (req.body.description !== undefined) expense.description = req.body.description;
    if (req.body.category !== undefined) expense.category = req.body.category;
    if (req.body.expenseDate !== undefined) {
      expense.expenseDate = new Date(req.body.expenseDate);
    }
    if (req.body.receiptUrl !== undefined) expense.receiptUrl = req.body.receiptUrl;

    expense.totalAmount = nextTotal;
    expense.paidBy = nextPaidBy;
    expense.splitType = nextSplitType;
    expense.participants = recomputed;

    await expense.save({ session });

    await recordActivity(
      {
        squadId: squad._id,
        userId: req.user._id,
        actionType: 'expense_updated',
        relatedEntityId: expense._id,
        description: `${req.user.name} updated "${expense.title}" (${formatINR(expense.totalAmount)}).`,
      },
      session
    );
  });

  emitToSquad(squad._id, 'expense:updated', {
    squadId: squad._id,
    expense,
  });

  const activeIds = squad.members
    .filter((m) => m.membershipStatus === 'active')
    .map((m) => m.userId);
  await createNotificationsForUsers({
    userIds: activeIds,
    excludeUserId: req.user._id,
    squadId: squad._id,
    type: 'expense_updated',
    title: `Expense updated in ${squad.name}`,
    message: `${req.user.name} updated "${expense.title}" (${formatINR(expense.totalAmount)}).`,
    relatedEntityId: expense._id,
  });

  res.status(200).json({
    success: true,
    expense,
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.findById(req.params.id);
  if (!expense) throw new ApiError(404, 'Expense not found');

  const squad = await Squad.findById(expense.squadId);
  if (!squad) throw new ApiError(404, 'Associated squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'You are not an active member of this squad');
  }

  const isCreator = String(expense.createdBy) === String(req.user._id);
  const isPrivileged = ['owner', 'admin'].includes(requester.role);

  if (!isCreator && !isPrivileged) {
    throw new ApiError(403, 'Only the expense creator or squad owner/admin can delete it');
  }

  await withOptionalTransaction(async (session) => {
    await Expense.deleteOne({ _id: expense._id }).session(session);
    await recordActivity(
      {
        squadId: squad._id,
        userId: req.user._id,
        actionType: 'expense_deleted',
        relatedEntityId: expense._id,
        description: `${req.user.name} deleted expense "${expense.title}" (${formatINR(expense.totalAmount)}).`,
      },
      session
    );
  });

  emitToSquad(squad._id, 'expense:deleted', {
    squadId: squad._id,
    expenseId: expense._id,
  });

  res.status(200).json({
    success: true,
    message: 'Expense deleted',
  });
});
