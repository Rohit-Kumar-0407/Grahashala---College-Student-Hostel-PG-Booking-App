import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

let io;

export function initRealtime(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: env.CLIENT_URL ?? true, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token || (socket.handshake.headers.authorization || '').replace(/^Bearer\s+/i, '');
      if (!token) return next(new Error('UNAUTHORIZED'));
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
      socket.data.user = { id: String(payload.sub), role: payload.role };
      return next();
    } catch {
      return next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.data.user?.id;
    if (userId) socket.join(`user:${userId}`);
    socket.on('property:join', (propertyId) => { if (propertyId) socket.join(`property:${propertyId}`); });
    socket.on('property:leave', (propertyId) => { if (propertyId) socket.leave(`property:${propertyId}`); });
    socket.on('disconnect', () => logger.debug({ userId }, 'socket disconnected'));
  });

  logger.info('Socket.IO initialized');
  return io;
}

export function getIo() { return io; }
export function emitToUser(userId, event, data) { io?.to(`user:${userId}`).emit(event, data); }
export function emitToProperty(propertyId, event, data) { io?.to(`property:${propertyId}`).emit(event, data); }
