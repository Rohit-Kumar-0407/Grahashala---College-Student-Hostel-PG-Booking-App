import { io } from 'socket.io-client';
import { getAccessToken } from '@/lib/api.js';

let socket;
let currentToken;

export function getSocket() {
  const token = getAccessToken();
  if (!token) return null;
  if (socket && currentToken === token) return socket;
  if (socket) socket.disconnect();
  currentToken = token;
  const base = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1').replace(/\/api\/v1\/?$/, '');
  socket = io(base, { auth: { token }, transports: ['websocket', 'polling'] });
  return socket;
}

export function closeSocket() {
  if (socket) socket.disconnect();
  socket = undefined;
  currentToken = undefined;
}
