import { io, Socket } from 'socket.io-client';
import { API_BASE_URL, getStoredToken } from './api';

let socket: Socket | null = null;

export function connectSocket(): Socket | null {
  const token = getStoredToken();
  if (!token) return null;

  if (socket && socket.connected) {
    return socket;
  }

  socket = io(API_BASE_URL, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });

  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
