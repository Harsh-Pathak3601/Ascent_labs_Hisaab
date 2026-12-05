import mongoose from 'mongoose';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Squad } from '../models/Squad.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { calculateBalancesFromRecords } from '../services/balanceService.js';
import { fromPaise, toPaise } from '../utils/money.js';

function resolveDateRange(range, startDate, endDate) {
  const now = new Date();
  if (range === '7d') {
    return { $gte: new Date(now.getTime() - 7 * 86400000), $lte: now };
  }
  if (range === '30d') {
    return { $gte: new Date(now.getTime() - 30 * 86400000), $lte: now };
  }
  if (range === '90d') {
    return { $gte: new Date(now.getTime() - 90 * 86400000), $lte: now };
  }
  if (range === 'custom' && (startDate || endDate)) {
    const filter = {};
    if (startDate) filter.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      filter.$lte = end;
    }
    return filter;
  }
  return null;
}

export const getAnalytics = asyncHandler(async (req, res) => {
  const { squadId, range = 'all', startDate, endDate } = req.query;
  const uid = req.user._id;

  const userSquads = await Squad.find({
    members: {
      $elemMatch: { userId: uid, membershipStatus: 'active' },
    },
  }).populate('members.userId', 'name email profileImage');

  const allowedIds = userSquads.map((s) => s._id);
  let targetSquadIds = allowedIds;

  if (squadId && squadId !== 'all') {
    const found = userSquads.find((s) => String(s._id) === String(squadId));
    if (!found) {
      throw new ApiError(403, 'You do not have access to this squad');
    }
    targetSquadIds = [found._id];
  }

  const dateFilter = resolveDateRange(range, startDate, endDate);
  const expenseMatch = {
    squadId: { $in: targetSquadIds.map((id) => new mongoose.Types.ObjectId(id)) },
    ...(dateFilter ? { expenseDate: dateFilter } : {}),
  };

  const settlementMatch = {
    squadId: { $in: targetSquadIds.map((id) => new mongoose.Types.ObjectId(id)) },
    ...(dateFilter ? { createdAt: dateFilter } : {}),
  };

  // MongoDB Aggregation Pipelines for category, monthly, weekly, and member spending
  const [
    categoryAgg,
    monthlyAgg,
    weeklyAgg,
    memberPaidAgg,
    expenses,
    settlements,
  ] = await Promise.all([
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: {
            year: { $year: '$expenseDate' },
            month: { $month: '$expenseDate' },
          },
          amount: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: {
            year: { $isoWeekYear: '$expenseDate' },
            week: { $isoWeek: '$expenseDate' },
          },
          amount: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.week': 1 } },
    ]),
    Expense.aggregate([
      { $match: expenseMatch },
      {
        $group: {
          _id: '$paidBy',
          paid: { $sum: '$totalAmount' },
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user',
        },
      },
      { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          userId: '$_id',
          name: { $ifNull: ['$user.name', 'Member'] },
          paid: 1,
          count: 1,
        },
      },
      { $sort: { paid: -1 } },
    ]),
    Expense.find(expenseMatch).lean(),
    Settlement.find(settlementMatch)
      .populate('fromUser', 'name email')
      .populate('toUser', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  let totalSquadSpendingPaise = 0;
  let personalContributionPaise = 0;
  let personalSharePaise = 0;

  for (const exp of expenses) {
    totalSquadSpendingPaise += toPaise(exp.totalAmount);
    if (String(exp.paidBy) === String(uid)) {
      personalContributionPaise += toPaise(exp.totalAmount);
    }
    const myPart = (exp.participants || []).find(
      (p) => String(p.userId) === String(uid)
    );
    if (myPart) {
      personalSharePaise += toPaise(myPart.shareAmount);
    }
  }

  // Exact amount owed vs receivable across selected squads
  let amountReceivablePaise = 0;
  let amountOwedPaise = 0;

  for (const sq of userSquads) {
    if (!targetSquadIds.some((id) => String(id) === String(sq._id))) continue;
    const sqExpenses = expenses.filter((e) => String(e.squadId) === String(sq._id));
    const sqSettlements = settlements.filter(
      (s) => String(s.squadId) === String(sq._id) && s.status === 'completed'
    );
    const activeIds = sq.members
      .filter((m) => m.membershipStatus === 'active')
      .map((m) => String(m.userId._id || m.userId));

    const balances = calculateBalancesFromRecords({
      memberIds: activeIds,
      expenses: sqExpenses,
      settlements: sqSettlements,
    });
    const myNetPaise = balances[String(uid)]?.netPaise || 0;
    if (myNetPaise > 0) amountReceivablePaise += myNetPaise;
    else if (myNetPaise < 0) amountOwedPaise += Math.abs(myNetPaise);
  }

  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const spendingByCategory = categoryAgg.map((c) => ({
    name: c._id || 'Other',
    value: Math.round(c.total * 100) / 100,
    count: c.count,
    percentage:
      totalSquadSpendingPaise > 0
        ? Math.round((toPaise(c.total) / totalSquadSpendingPaise) * 1000) / 10
        : 0,
  }));

  const monthlySpending = monthlyAgg.map((m) => ({
    month: `${MONTH_NAMES[(m._id.month || 1) - 1]} ${String(m._id.year).slice(-2)}`,
    amount: Math.round(m.amount * 100) / 100,
    count: m.count,
  }));

  const weeklySpending = weeklyAgg.map((w) => ({
    week: `W${w._id.week} '${String(w._id.year).slice(-2)}`,
    amount: Math.round(w.amount * 100) / 100,
    count: w.count,
  }));

  const memberSpending = memberPaidAgg.map((m) => ({
    userId: String(m.userId),
    name: m.name.split(' ')[0],
    fullName: m.name,
    paid: Math.round(m.paid * 100) / 100,
    count: m.count,
  }));

  res.status(200).json({
    success: true,
    summary: {
      totalSquadSpending: fromPaise(totalSquadSpendingPaise),
      personalContribution: fromPaise(personalContributionPaise),
      personalShare: fromPaise(personalSharePaise),
      amountOwed: fromPaise(amountOwedPaise),
      amountReceivable: fromPaise(amountReceivablePaise),
      expenseCount: expenses.length,
    },
    spendingByCategory,
    monthlySpending,
    weeklySpending,
    memberSpending,
    settlementHistory: settlements,
  });
});
