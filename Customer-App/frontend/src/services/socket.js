import { io } from 'socket.io-client';
import { getStoredToken } from './api';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || '/';

let socket = null;
let lastToken = '';

export function getSocket() {
  const token = getStoredToken();
  if (socket && token !== lastToken) {
    socket.disconnect();
    socket = null;
  }
  if (!socket) {
    lastToken = token;
    socket = io(SOCKET_URL, {
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1500,
    });
  }
  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
    lastToken = '';
  }
}
