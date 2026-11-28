import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../../middlewares/validate.js';
import { authRateLimit } from '../../middlewares/rateLimit.js';
import { requireAuth } from '../../middlewares/auth.js';
import { AppError } from '../../middlewares/errorHandler.js';
import * as authService from './auth.service.js';

const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email(), password: z.string().min(8).max(128), role: z.enum(['student', 'owner']) });
const loginSchema = z.object({ email: z.string().trim().email(), password: z.string().min(1) });
const tokenSchema = z.object({ token: z.string().min(1) });
const forgotSchema = z.object({ email: z.string().trim().email() });
const resetSchema = z.object({ token: z.string().min(1), password: z.string().min(8).max(128) });

function requireClientHeader(req) { if (!req.header('x-grahashala-client')) throw new AppError(400, 'VALIDATION_ERROR', 'Missing required client header'); }

export const authRouter = Router();
authRouter.post('/register', authRateLimit, validateBody(registerSchema), async (req, res) => {
  const out = await authService.register(req.body, { ip: req.ip, ua: req.header('user-agent'), requestId: req.requestId });
  authService.setRefreshCookie(res, out.refreshToken);
  res.status(201).json({ data: { user: authService.toPublicUser(out.user), accessToken: out.accessToken } });
});
authRouter.post('/login', authRateLimit, validateBody(loginSchema), async (req, res) => {
  const out = await authService.login(req.body, { ip: req.ip, ua: req.header('user-agent'), requestId: req.requestId });
  authService.setRefreshCookie(res, out.refreshToken);
  res.json({ data: { user: authService.toPublicUser(out.user), accessToken: out.accessToken } });
});
authRouter.post('/refresh', authRateLimit, async (req, res) => {
  requireClientHeader(req);
  const out = await authService.refresh(req.cookies?.refreshToken, { ip: req.ip, ua: req.header('user-agent'), requestId: req.requestId });
  authService.setRefreshCookie(res, out.refreshToken);
  res.json({ data: { user: authService.toPublicUser(out.user), accessToken: out.accessToken } });
});
authRouter.post('/logout', requireAuth, async (req, res) => { requireClientHeader(req); await authService.logout(req.cookies?.refreshToken); authService.clearRefreshCookie(res); res.json({ data: { ok: true } }); });
authRouter.post('/verify-email', authRateLimit, validateBody(tokenSchema), async (req, res) => { await authService.verifyEmail(req.body.token); res.json({ data: { ok: true } }); });
authRouter.post('/forgot-password', authRateLimit, validateBody(forgotSchema), async (req, res) => { await authService.forgotPassword(req.body.email); res.json({ data: { ok: true } }); });
authRouter.post('/reset-password', authRateLimit, validateBody(resetSchema), async (req, res) => { await authService.resetPassword(req.body.token, req.body.password); res.json({ data: { ok: true } }); });
authRouter.get('/me', requireAuth, async (req, res) => { res.json({ data: { userId: req.user.id, role: req.user.role } }); });
