import { Notification } from '../models/Notification.js';
import { emitToUser } from '../sockets/index.js';

export async function createNotificationsForUsers(
  { userIds, excludeUserId = null, squadId, type, title, message, relatedEntityId },
  session = null
) {
  const uniqueIds = [...new Set(userIds.map(String))].filter(
    (id) => !excludeUserId || id !== String(excludeUserId)
  );
  if (uniqueIds.length === 0) return [];

  const docs = uniqueIds.map((uid) => ({
    userId: uid,
    squadId,
    type,
    title,
    message,
    relatedEntityId,
    isRead: false,
  }));

  const created = await Notification.insertMany(docs, session ? { session } : {});

  created.forEach((notif) => {
    emitToUser(notif.userId, 'notification:new', notif);
  });

  return created;
}
