import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import mongoose from 'mongoose';
import { nanoid } from 'nanoid';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { UserModel } from '../users/user.model.js';
import { RefreshTokenModel } from './refreshToken.model.js';
import { addDays, randomToken, sha256 } from '../../lib/tokens.js';
import { sendEmail } from '../../lib/mailer.js';

const ACCESS_TTL = env.JWT_ACCESS_TTL;

export function signAccessToken(user: { id: string; role: string }) {
  const options: SignOptions = { expiresIn: ACCESS_TTL as NonNullable<SignOptions['expiresIn']> };
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, options);
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as { sub: string; role: string };
}

function cookieOptions() {
  const secure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax' as const,
    path: '/api/v1/auth',
  };
}

export function setRefreshCookie(res: import('express').Response, token: string) {
  res.cookie('refreshToken', token, { ...cookieOptions(), maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000 });
}
export function clearRefreshCookie(res: import('express').Response) {
  res.clearCookie('refreshToken', cookieOptions());
}

async function issueRefreshToken(userId: string, familyId: string, meta: { ip?: string | undefined; ua?: string | undefined }) {
  const token = randomToken(48);
  const tokenHash = sha256(token);
  await RefreshTokenModel.create({
    userId,
    familyId,
    tokenHash,
    expiresAt: addDays(new Date(), env.JWT_REFRESH_TTL_DAYS),
    createdByIp: meta.ip,
    userAgent: meta.ua,
  });
  return token;
}

type Meta = { ip?: string | undefined; ua?: string | undefined; requestId?: string | undefined };

export async function register(input: { name: string; email: string; password: string; role: 'student' | 'owner' }, meta: Meta) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) throw new AppError(409, 'VALIDATION_ERROR', 'Email already registered');

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const emailToken = randomToken(24);
  const user = await UserModel.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    role: input.role,
    emailVerificationTokenHash: sha256(emailToken),
    emailVerificationExpiresAt: addDays(new Date(), 1),
    student: input.role === 'student' ? { verificationStatus: 'unverified' } : undefined,
    owner: input.role === 'owner' ? {} : undefined,
  });

  await sendEmail({
    to: user.email,
    subject: 'Verify your Grahashala email',
    text: `Verify your email with token: ${emailToken}`,
  });
  await writeAuditLog({ actorId: String(user._id), actorRole: user.role, action: 'auth.register', entityType: 'user', entityId: String(user._id), summary: 'User registered', ...(meta.requestId ? { requestId: meta.requestId } : {}) });

  const familyId = nanoid();
  const refreshToken = await issueRefreshToken(String(user._id), familyId, meta);
  const accessToken = signAccessToken({ id: String(user._id), role: user.role });
  return { user, accessToken, refreshToken };
}

export async function login(input: { email: string; password: string }, meta: Meta) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  if (user.status !== 'active') throw new AppError(403, 'FORBIDDEN', 'Account is not active');

  const familyId = nanoid();
  const refreshToken = await issueRefreshToken(String(user._id), familyId, meta);
  const accessToken = signAccessToken({ id: String(user._id), role: user.role });
  await writeAuditLog({ actorId: String(user._id), actorRole: user.role, action: 'auth.login', entityType: 'user', entityId: String(user._id), summary: 'User logged in', ...(meta.requestId ? { requestId: meta.requestId } : {}) });
  return { user, accessToken, refreshToken };
}

export async function refresh(refreshTokenRaw: string | undefined, meta: Meta) {
  if (!refreshTokenRaw) throw new AppError(401, 'UNAUTHENTICATED', 'Missing refresh token');
  const tokenHash = sha256(refreshTokenRaw);
  const record = await RefreshTokenModel.findOne({ tokenHash });
  if (!record) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid refresh token');

  if (record.revokedAt || record.replacedByTokenHash) {
    await RefreshTokenModel.updateMany({ familyId: record.familyId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
    await writeAuditLog({ actorId: String(record.userId), action: 'auth.refresh.reuse_detected', entityType: 'refresh_token_family', entityId: record.familyId, summary: 'Refresh token reuse detected; family revoked', ...(meta.requestId ? { requestId: meta.requestId } : {}) });
    throw new AppError(401, 'UNAUTHENTICATED', 'Refresh token reuse detected');
  }
  if (record.expiresAt.getTime() <= Date.now()) throw new AppError(401, 'UNAUTHENTICATED', 'Refresh token expired');

  const user = await UserModel.findById(record.userId);
  if (!user || user.status !== 'active') throw new AppError(401, 'UNAUTHENTICATED', 'Invalid session');

  const newToken = randomToken(48);
  const newHash = sha256(newToken);
  record.revokedAt = new Date();
  record.replacedByTokenHash = newHash;
  await record.save();
  await RefreshTokenModel.create({
    userId: user._id,
    familyId: record.familyId,
    tokenHash: newHash,
    expiresAt: addDays(new Date(), env.JWT_REFRESH_TTL_DAYS),
    createdByIp: meta.ip,
    userAgent: meta.ua,
  });
  const accessToken = signAccessToken({ id: String(user._id), role: user.role });
  return { user, accessToken, refreshToken: newToken };
}

export async function logout(refreshTokenRaw: string | undefined) {
  if (!refreshTokenRaw) return;
  const tokenHash = sha256(refreshTokenRaw);
  await RefreshTokenModel.updateOne({ tokenHash, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
}

export async function verifyEmail(token: string) {
  const tokenHash = sha256(token);
  const user = await UserModel.findOne({ emailVerificationTokenHash: tokenHash, emailVerificationExpiresAt: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired verification token');
  user.emailVerifiedAt = new Date();
  user.set('emailVerificationTokenHash', undefined);
  user.set('emailVerificationExpiresAt', undefined);
  await user.save();
}

export async function forgotPassword(email: string) {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user) return; // generic
  const token = randomToken(24);
  user.passwordResetTokenHash = sha256(token);
  user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();
  await sendEmail({ to: user.email, subject: 'Reset your Grahashala password', text: `Reset token: ${token}` });
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = sha256(token);
  const user = await UserModel.findOne({ passwordResetTokenHash: tokenHash, passwordResetExpiresAt: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired reset token');
  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS);
  user.set('passwordResetTokenHash', undefined);
  user.set('passwordResetExpiresAt', undefined);
  await user.save();
  await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
}

export function toPublicUser(user: { _id: mongoose.Types.ObjectId; name: string; email: string; role: string; emailVerifiedAt?: Date | null; student?: unknown; owner?: unknown }) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    emailVerified: Boolean(user.emailVerifiedAt),
    student: user.student,
    owner: user.owner,
  };
}