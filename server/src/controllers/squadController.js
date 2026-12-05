import { Squad } from '../models/Squad.js';
import { User } from '../models/User.js';
import { Expense } from '../models/Expense.js';
import { Settlement } from '../models/Settlement.js';
import { Activity } from '../models/Activity.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { generateUniqueInviteCode } from '../services/inviteCodeService.js';
import { recordActivity } from '../services/activityService.js';
import { calculateBalancesFromRecords } from '../services/balanceService.js';
import { simplifyDebts } from '../services/debtSimplifier.js';
import { withOptionalTransaction } from '../services/transactionHelper.js';
import { emitToSquad, emitToUser } from '../sockets/index.js';
import { createNotificationsForUsers } from '../services/notificationService.js';

export function getActiveMember(squad, userId) {
  return squad.members.find(
    (m) => String(m.userId._id || m.userId) === String(userId) && m.membershipStatus === 'active'
  );
}

export const createSquad = asyncHandler(async (req, res) => {
  const { name, description, image, memberEmails } = req.body;
  const creatorId = req.user._id;

  const result = await withOptionalTransaction(async (session) => {
    const inviteCode = await generateUniqueInviteCode(session);

    const members = [
      {
        userId: creatorId,
        role: 'owner',
        joinedAt: new Date(),
        membershipStatus: 'active',
      },
    ];

    const pendingInvites = [];
    const uniqueEmails = [...new Set((memberEmails || []).map((e) => e.toLowerCase()))].filter(
      (e) => e !== req.user.email
    );

    if (uniqueEmails.length > 0) {
      const foundUsers = await User.find({ email: { $in: uniqueEmails } }).session(session);
      const emailToUser = new Map(foundUsers.map((u) => [u.email, u]));

      for (const email of uniqueEmails) {
        const u = emailToUser.get(email);
        if (u) {
          members.push({
            userId: u._id,
            role: 'member',
            joinedAt: new Date(),
            membershipStatus: 'active',
          });
        } else {
          pendingInvites.push(email);
        }
      }
    }

    const squad = new Squad({
      name,
      description,
      image: image || '',
      inviteCode,
      createdBy: creatorId,
      members,
    });
    await squad.save({ session });

    await recordActivity(
      {
        squadId: squad._id,
        userId: creatorId,
        actionType: 'squad_created',
        relatedEntityId: squad._id,
        description: `${req.user.name} created squad "${squad.name}".`,
      },
      session
    );

    return { squad, pendingInvites };
  });

  const populated = await Squad.findById(result.squad._id).populate(
    'members.userId',
    'name email profileImage'
  );

  res.status(201).json({
    success: true,
    squad: populated,
    inviteCode: populated.inviteCode,
    pendingInvites: result.pendingInvites,
  });
});

export const getUserSquads = asyncHandler(async (req, res) => {
  const uid = req.user._id;

  const squads = await Squad.find({
    members: {
      $elemMatch: {
        userId: uid,
        membershipStatus: 'active',
      },
    },
  })
    .populate('members.userId', 'name email profileImage')
    .sort({ updatedAt: -1 });

  const squadIds = squads.map((s) => s._id);
  const [expenses, settlements] = await Promise.all([
    Expense.find({ squadId: { $in: squadIds } }),
    Settlement.find({ squadId: { $in: squadIds }, status: 'completed' }),
  ]);

  const enriched = squads.map((sq) => {
    const sqExpenses = expenses.filter((e) => String(e.squadId) === String(sq._id));
    const sqSettlements = settlements.filter((s) => String(s.squadId) === String(sq._id));
    const activeMemberIds = sq.members
      .filter((m) => m.membershipStatus === 'active')
      .map((m) => String(m.userId._id || m.userId));

    const balances = calculateBalancesFromRecords({
      memberIds: activeMemberIds,
      expenses: sqExpenses,
      settlements: sqSettlements,
    });

    const totalExpenses = sqExpenses.reduce((acc, e) => acc + e.totalAmount, 0);

    return {
      ...sq.toObject(),
      totalExpenses,
      myBalance: balances[String(uid)]?.netBalance || 0,
    };
  });

  res.status(200).json({
    success: true,
    squads: enriched,
  });
});

export const getSquadDetails = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id).populate(
    'members.userId',
    'name email profileImage'
  );

  if (!squad) {
    throw new ApiError(404, 'Squad not found');
  }

  const requester = getActiveMember(squad, req.user._id);
  if (!requester) {
    throw new ApiError(403, 'You do not have access to this squad');
  }

  const [expenses, settlements, activities] = await Promise.all([
    Expense.find({ squadId: squad._id }).sort({ expenseDate: -1 }),
    Settlement.find({ squadId: squad._id }).sort({ createdAt: -1 }),
    Activity.find({ squadId: squad._id })
      .populate('userId', 'name email profileImage')
      .sort({ createdAt: -1 })
      .limit(50),
  ]);

  const activeMemberIds = squad.members
    .filter((m) => m.membershipStatus === 'active')
    .map((m) => String(m.userId._id || m.userId));

  const balances = calculateBalancesFromRecords({
    memberIds: activeMemberIds,
    expenses,
    settlements,
  });

  const suggestedSettlements = simplifyDebts(balances);

  res.status(200).json({
    success: true,
    squad,
    balances,
    suggestedSettlements,
    expenses,
    settlements,
    activities,
  });
});

export const updateSquad = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester || !['owner', 'admin'].includes(requester.role)) {
    throw new ApiError(403, 'Only squad owners or admins can update squad details');
  }

  const { name, description, image } = req.body;
  if (name !== undefined) squad.name = name;
  if (description !== undefined) squad.description = description;
  if (image !== undefined) squad.image = image;

  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'squad_updated',
    relatedEntityId: squad._id,
    description: `${req.user.name} updated squad details.`,
  });

  emitToSquad(squad._id, 'squad:updated', { squadId: squad._id, squad });

  res.status(200).json({
    success: true,
    squad,
  });
});

export const deleteSquad = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester || requester.role !== 'owner') {
    throw new ApiError(403, 'Only the squad owner can delete this squad');
  }

  await withOptionalTransaction(async (session) => {
    await Expense.deleteMany({ squadId: squad._id }).session(session);
    await Settlement.deleteMany({ squadId: squad._id }).session(session);
    await Activity.deleteMany({ squadId: squad._id }).session(session);
    await Squad.deleteOne({ _id: squad._id }).session(session);
  });

  emitToSquad(squad._id, 'squad:deleted', { squadId: squad._id });

  res.status(200).json({
    success: true,
    message: 'Squad and all associated records deleted',
  });
});

export const joinSquadByCode = asyncHandler(async (req, res) => {
  const code = req.body.inviteCode.trim().toUpperCase();
  const squad = await Squad.findOne({ inviteCode: code });

  if (!squad) {
    throw new ApiError(404, 'Invalid invitation code');
  }

  const existing = squad.members.find(
    (m) => String(m.userId) === String(req.user._id)
  );

  if (existing && existing.membershipStatus === 'active') {
    throw new ApiError(409, 'You are already a member of this squad');
  }

  if (existing) {
    existing.membershipStatus = 'active';
    existing.joinedAt = new Date();
  } else {
    squad.members.push({
      userId: req.user._id,
      role: 'member',
      joinedAt: new Date(),
      membershipStatus: 'active',
    });
  }

  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'member_joined',
    relatedEntityId: req.user._id,
    description: `${req.user.name} joined via invite code ${squad.inviteCode}.`,
  });

  emitToSquad(squad._id, 'squad:member_joined', {
    squadId: squad._id,
    user: req.user.toSafeJSON(),
  });

  const activeIds = squad.members
    .filter((m) => m.membershipStatus === 'active')
    .map((m) => m.userId);
  await createNotificationsForUsers({
    userIds: activeIds,
    excludeUserId: req.user._id,
    squadId: squad._id,
    type: 'member_joined',
    title: `New member in ${squad.name}`,
    message: `${req.user.name} joined the squad.`,
    relatedEntityId: req.user._id,
  });

  const populated = await Squad.findById(squad._id).populate(
    'members.userId',
    'name email profileImage'
  );

  res.status(200).json({
    success: true,
    squad: populated,
  });
});

export const leaveSquad = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const member = getActiveMember(squad, req.user._id);
  if (!member) {
    throw new ApiError(400, 'You are not an active member of this squad');
  }

  const activeOthers = squad.members.filter(
    (m) => m.membershipStatus === 'active' && String(m.userId) !== String(req.user._id)
  );

  if (member.role === 'owner' && activeOthers.length > 0) {
    throw new ApiError(
      400,
      'Transfer ownership or promote another admin before leaving the squad'
    );
  }

  member.membershipStatus = 'left';
  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'member_left',
    relatedEntityId: req.user._id,
    description: `${req.user.name} left the squad.`,
  });

  emitToSquad(squad._id, 'squad:member_left', {
    squadId: squad._id,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: 'You have left the squad',
  });
});

export const addMemberManually = asyncHandler(async (req, res) => {
  const squad = await Squad.findById(req.params.id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester || !['owner', 'admin'].includes(requester.role)) {
    throw new ApiError(403, 'Only squad owners or admins can add members');
  }

  const email = req.body.email.toLowerCase();
  const targetUser = await User.findOne({ email });

  // Do not create fake User records for unregistered emails; return invitation flow instead
  if (!targetUser) {
    return res.status(200).json({
      success: true,
      invited: true,
      registered: false,
      message: `No registered account found for ${email}. Share invite code ${squad.inviteCode} so they can register and join.`,
      inviteCode: squad.inviteCode,
    });
  }

  const existing = squad.members.find(
    (m) => String(m.userId) === String(targetUser._id)
  );

  if (existing && existing.membershipStatus === 'active') {
    throw new ApiError(409, `${targetUser.name} is already a member of this squad`);
  }

  if (existing) {
    existing.membershipStatus = 'active';
    existing.role = req.body.role || 'member';
    existing.joinedAt = new Date();
  } else {
    squad.members.push({
      userId: targetUser._id,
      role: req.body.role || 'member',
      joinedAt: new Date(),
      membershipStatus: 'active',
    });
  }

  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'member_added',
    relatedEntityId: targetUser._id,
    description: `${req.user.name} added ${targetUser.name} (${targetUser.email}) to the squad.`,
  });

  emitToUser(targetUser._id, 'squad:invited_added', {
    squadId: squad._id,
    squadName: squad.name,
    addedBy: req.user.name,
  });
  emitToSquad(squad._id, 'squad:member_added', {
    squadId: squad._id,
    user: targetUser.toSafeJSON(),
  });

  await createNotificationsForUsers({
    userIds: [targetUser._id],
    squadId: squad._id,
    type: 'squad_invitation',
    title: `Added to ${squad.name}`,
    message: `${req.user.name} added you to ${squad.name}.`,
    relatedEntityId: squad._id,
  });

  const populated = await Squad.findById(squad._id).populate(
    'members.userId',
    'name email profileImage'
  );

  res.status(200).json({
    success: true,
    invited: false,
    registered: true,
    squad: populated,
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const squad = await Squad.findById(id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester || !['owner', 'admin'].includes(requester.role)) {
    throw new ApiError(403, 'Only owners or admins can remove members');
  }

  const target = getActiveMember(squad, userId);
  if (!target) {
    throw new ApiError(404, 'Member not found in this squad');
  }

  if (target.role === 'owner') {
    throw new ApiError(403, 'The squad owner cannot be removed');
  }

  if (requester.role === 'admin' && target.role === 'admin') {
    throw new ApiError(403, 'Admins cannot remove other admins');
  }

  target.membershipStatus = 'left';
  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'member_removed',
    relatedEntityId: target.userId,
    description: `${req.user.name} removed a member from the squad.`,
  });

  emitToSquad(squad._id, 'squad:member_removed', {
    squadId: squad._id,
    userId,
  });

  res.status(200).json({
    success: true,
    message: 'Member removed from squad',
  });
});

export const changeMemberRole = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const squad = await Squad.findById(id);
  if (!squad) throw new ApiError(404, 'Squad not found');

  const requester = getActiveMember(squad, req.user._id);
  if (!requester || requester.role !== 'owner') {
    throw new ApiError(403, 'Only the squad owner can change member roles');
  }

  const target = getActiveMember(squad, userId);
  if (!target) throw new ApiError(404, 'Active member not found');

  if (target.role === 'owner') {
    throw new ApiError(400, 'Cannot change the owner role directly');
  }

  target.role = req.body.role;
  await squad.save();

  await recordActivity({
    squadId: squad._id,
    userId: req.user._id,
    actionType: 'member_role_changed',
    relatedEntityId: target.userId,
    description: `${req.user.name} updated member role to ${req.body.role}.`,
  });

  res.status(200).json({
    success: true,
    message: `Member role updated to ${req.body.role}`,
    squad,
  });
});
