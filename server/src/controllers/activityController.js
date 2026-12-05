import { Activity } from '../models/Activity.js';
import { Squad } from '../models/Squad.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getActivities = asyncHandler(async (req, res) => {
  const { squadId } = req.query;

  const userSquads = await Squad.find({
    members: {
      $elemMatch: { userId: req.user._id, membershipStatus: 'active' },
    },
  }).select('_id');

  const allowedIds = userSquads.map((s) => String(s._id));

  const query = {};
  if (squadId) {
    if (!allowedIds.includes(String(squadId))) {
      throw new ApiError(403, 'You do not have access to this squad');
    }
    query.squadId = squadId;
  } else {
    query.squadId = { $in: allowedIds };
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
  const skip = (page - 1) * limit;

  const [activities, total] = await Promise.all([
    Activity.find(query)
      .populate('userId', 'name email profileImage')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Activity.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    activities,
  });
});
