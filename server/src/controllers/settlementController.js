import { Settlement } from '../models/Settlement.js';
import { Squad } from '../models/Squad.js';
import { Expense } from '../models/Expense.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getActiveMember } from './squadController.js';
import { recordActivity } from '../services/activityService.js';
import { withOptionalTransaction } from '../services/transactionHelper.js';
import { calculateBalancesFromRecords } from '../services/balanceService.js';
import { simplifyDebts } from '../services/debtSimplifier.js';
import { emitToSquad } from '../sockets/index.js';
import { createNotificationsForUsers } from '../services/notificationService.js';
import { formatINR } from '../utils/money.js';

export const createSettlement = asyncHandler(async (req, res) => {
  const { squadId, fromUser, toUser, amount, status, paymentMethod, note } = req.body;

  if (String(fromUser) === String(toUser)) {
    throw new ApiError(400, 'fromUser and toUser cannot be the same user');
  }

  const squad = await Squad.findById(squadId);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'Only active squad members can record settlements');
  }

  if (!getActiveMember(squad, fromUser) || !getActiveMember(squad, toUser)) {
    throw new ApiError(400, 'Both fromUser and toUser must be active members of the squad');
  }

  // Only the recipient, sender, or squad owner/admin can directly record a completed settlement
  if (status === 'completed') {
    const isParty =
      String(req.user._id) === String(toUser) ||
      String(req.user._id) === String(fromUser);
    const isPrivileged = ['owner', 'admin'].includes(requester.role);
    if (!isParty && !isPrivileged) {
      throw new ApiError(403, 'Not authorized to record a completed settlement for these users');
    }
  }

  const settlement = await withOptionalTransaction(async (session) => {
    const doc = new Settlement({
      squadId: squad._id,
      fromUser,
      toUser,
      amount,
      status: status || 'pending',
      paymentMethod: paymentMethod || '',
      note: note || '',
      settledAt: status === 'completed' ? new Date() : undefined,
    });
    await doc.save({ session });

    await recordActivity(
      {
        squadId: squad._id,
        userId: req.user._id,
        actionType: 'settlement_recorded',
        relatedEntityId: doc._id,
        description: `${req.user.name} recorded a ${doc.status} settlement of ${formatINR(doc.amount)}.`,
      },
      session
    );

    return doc;
  });

  emitToSquad(squad._id, 'settlement:recorded', {
    squadId: squad._id,
    settlement,
  });

  await createNotificationsForUsers({
    userIds: [fromUser, toUser],
    excludeUserId: req.user._id,
    squadId: squad._id,
    type: status === 'completed' ? 'settlement_completed' : 'settlement_reminder',
    title:
      status === 'completed'
        ? `Settlement completed in ${squad.name}`
        : `Pending settlement in ${squad.name}`,
    message: `${req.user.name} recorded a ${settlement.status} settlement of ${formatINR(settlement.amount)}.`,
    relatedEntityId: settlement._id,
  });

  res.status(201).json({
    success: true,
    settlement,
  });
});

export const getSettlements = asyncHandler(async (req, res) => {
  const { squadId, status } = req.query;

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

  if (status) query.status = status;

  const settlements = await Settlement.find(query)
    .populate('fromUser', 'name email profileImage')
    .populate('toUser', 'name email profileImage')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: settlements.length,
    settlements,
  });
});

export const updateSettlement = asyncHandler(async (req, res) => {
  const settlement = await Settlement.findById(req.params.id);
  if (!settlement) throw new ApiError(404, 'Settlement not found');

  const squad = await Squad.findById(settlement.squadId);
  if (!squad) throw new ApiError(404, 'Associated squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'You are not an active member of this squad');
  }

  const { status, paymentMethod, note } = req.body;
  const uid = String(req.user._id);
  const isRecipient = uid === String(settlement.toUser);
  const isSender = uid === String(settlement.fromUser);
  const isPrivileged = ['owner', 'admin'].includes(requester.role);

  // Strict authorization: only recipient or owner/admin can mark completed
  if (status === 'completed' && !isRecipient && !isPrivileged) {
    throw new ApiError(
      403,
      'Only the payment recipient or squad owner/admin can mark a settlement as completed'
    );
  }

  if (!isRecipient && !isSender && !isPrivileged) {
    throw new ApiError(403, 'You are not authorized to update this settlement');
  }

  await withOptionalTransaction(async (session) => {
    settlement.status = status;
    if (paymentMethod !== undefined) settlement.paymentMethod = paymentMethod;
    if (note !== undefined) settlement.note = note;
    if (status === 'completed' && !settlement.settledAt) {
      settlement.settledAt = new Date();
    }

    await settlement.save({ session });

    await recordActivity(
      {
        squadId: squad._id,
        userId: req.user._id,
        actionType: 'settlement_updated',
        relatedEntityId: settlement._id,
        description: `${req.user.name} marked settlement (${formatINR(settlement.amount)}) as ${status}.`,
      },
      session
    );
  });

  emitToSquad(squad._id, 'settlement:updated', {
    squadId: squad._id,
    settlement,
  });

  await createNotificationsForUsers({
    userIds: [settlement.fromUser, settlement.toUser],
    excludeUserId: req.user._id,
    squadId: squad._id,
    type: status === 'completed' ? 'settlement_completed' : 'settlement_reminder',
    title:
      status === 'completed'
        ? `Settlement completed in ${squad.name}`
        : `Settlement updated in ${squad.name}`,
    message: `${req.user.name} marked settlement (${formatINR(settlement.amount)}) as ${status}.`,
    relatedEntityId: settlement._id,
  });

  res.status(200).json({
    success: true,
    settlement,
  });
});

export const getSettlementSuggestions = asyncHandler(async (req, res) => {
  const { squadId } = req.params;
  const squad = await Squad.findById(squadId).populate(
    'members.userId',
    'name email profileImage'
  );

  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'You do not have access to this squad');
  }

  const [expenses, settlements] = await Promise.all([
    Expense.find({ squadId: squad._id }),
    Settlement.find({ squadId: squad._id, status: 'completed' }),
  ]);

  const activeMemberIds = squad.members
    .filter((m) => m.membershipStatus === 'active')
    .map((m) => String(m.userId._id || m.userId));

  const balances = calculateBalancesFromRecords({
    memberIds: activeMemberIds,
    expenses,
    settlements,
  });

  const suggestions = simplifyDebts(balances);

  res.status(200).json({
    success: true,
    squadId: squad._id,
    balances,
    suggestions,
  });
});
