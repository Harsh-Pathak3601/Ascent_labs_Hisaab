import { Activity } from '../models/Activity.js';

export async function recordActivity(
  { squadId, userId, actionType, relatedEntityId, description },
  session = null
) {
  const doc = new Activity({
    squadId,
    userId,
    actionType,
    relatedEntityId,
    description,
  });

  if (session) {
    return doc.save({ session });
  }
  return doc.save();
}
