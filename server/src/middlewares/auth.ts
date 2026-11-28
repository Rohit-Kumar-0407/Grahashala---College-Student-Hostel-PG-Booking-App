import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler.js';
import { verifyAccessToken } from '../modules/auth/auth.service.js';
import { UserModel } from '../modules/users/user.model.js';

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.header('authorization');
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
  try {
    const payload = verifyAccessToken(token);
    const user = await UserModel.findById(payload.sub).lean();
    if (!user || user.status !== 'active') return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid session'));
    req.user = { id: String(user._id), role: user.role };
    return next();
  } catch {
    return next(new AppError(401, 'UNAUTHENTICATED', 'Invalid or expired token'));
  }
}

export function requireRole(...roles: Array<'student' | 'owner' | 'admin'>) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, 'UNAUTHENTICATED', 'Authentication required'));
    if (!roles.includes(req.user.role)) return next(new AppError(403, 'FORBIDDEN', 'Insufficient role'));
    return next();
  };
}