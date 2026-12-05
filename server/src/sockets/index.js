import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { Squad } from '../models/Squad.js';

let ioInstance = null;

export function initSockets(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true,
    },
  });

  // Authenticate socket connections via JWT handshake
  ioInstance.use((socket, next) => {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

    if (!token) {
      return next(new Error('Authentication token required for socket connection'));
    }

    try {
      const payload = jwt.verify(token, env.jwtSecret);
      socket.userId = payload.sub;
      next();
    } catch {
      next(new Error('Invalid socket authentication token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    // Authorize squad room membership before joining
    socket.on('squad:join', async (squadId, ack) => {
      try {
        if (!squadId) return ack?.({ ok: false, message: 'squadId required' });
        const isMember = await Squad.exists({
          _id: squadId,
          members: {
            $elemMatch: {
              userId: socket.userId,
              membershipStatus: 'active',
            },
          },
        });

        if (!isMember) {
          return ack?.({ ok: false, message: 'Unauthorized squad room access' });
        }

        socket.join(`squad:${squadId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, message: 'Failed to join squad room' });
      }
    });

    socket.on('squad:leave', (squadId) => {
      if (squadId) socket.leave(`squad:${squadId}`);
    });
  });

  return ioInstance;
}

export function emitToSquad(squadId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`squad:${String(squadId)}`).emit(event, payload);
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}
