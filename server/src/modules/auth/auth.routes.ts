import { Router } from 'express';
import { loginSchema, registerSchema, verifyEmailSchema, forgotPasswordSchema, resetPasswordSchema } from '@grahashala/shared';
import { validateBody } from '../../middlewares/validate.js';
import { authRateLimit } from '../../middlewares/rateLimit.js';
import { AppError } from '../../middlewares/errorHandler.js';
import * as authService from './auth.service.js';
import { requireAuth } from '../../middlewares/auth.js';

export const authRouter = Router();

function requireClientHeader(req: import('express').Request) {
  if (!req.header('x-grahashala-client')) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Missing required client header');
  }
}

authRouter.post('/register', authRateLimit, validateBody(registerSchema), async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.register(req.body, { ip: req.ip, ua: req.header('user-agent') ?? undefined, requestId: req.requestId });
  authService.setRefreshCookie(res, refreshToken);
  res.status(201).json({ data: { user: authService.toPublicUser(user), accessToken } });
});

authRouter.post('/login', authRateLimit, validateBody(loginSchema), async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.login(req.body, { ip: req.ip, ua: req.header('user-agent') ?? undefined, requestId: req.requestId });
  authService.setRefreshCookie(res, refreshToken);
  res.json({ data: { user: authService.toPublicUser(user), accessToken } });
});

authRouter.post('/refresh', authRateLimit, async (req, res) => {
  requireClientHeader(req);
  const { user, accessToken, refreshToken } = await authService.refresh(req.cookies?.refreshToken, { ip: req.ip, ua: req.header('user-agent') ?? undefined, requestId: req.requestId });
  authService.setRefreshCookie(res, refreshToken);
  res.json({ data: { user: authService.toPublicUser(user), accessToken } });
});

authRouter.post('/logout', requireAuth, async (req, res) => {
  requireClientHeader(req);
  await authService.logout(req.cookies?.refreshToken);
  authService.clearRefreshCookie(res);
  res.json({ data: { ok: true } });
});

authRouter.post('/verify-email', authRateLimit, validateBody(verifyEmailSchema), async (req, res) => {
  await authService.verifyEmail(req.body.token);
  res.json({ data: { ok: true } });
});

authRouter.post('/forgot-password', authRateLimit, validateBody(forgotPasswordSchema), async (req, res) => {
  await authService.forgotPassword(req.body.email);
  res.json({ data: { ok: true } });
});

authRouter.post('/reset-password', authRateLimit, validateBody(resetPasswordSchema), async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.json({ data: { ok: true } });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  res.json({ data: { userId: req.user!.id, role: req.user!.role } });
});