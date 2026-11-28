import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { nanoid } from 'nanoid';
import { env } from '../../config/env.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { UserModel } from '../users/user.model.js';
import { RefreshTokenModel } from './refreshToken.model.js';
import { addDays, randomToken, sha256 } from '../../lib/tokens.js';
import { sendEmail } from '../../lib/mailer.js';

export function signAccessToken(user) {
  return jwt.sign({ sub: String(user.id), role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL });
}
export function verifyAccessToken(token) { return jwt.verify(token, env.JWT_ACCESS_SECRET); }

function cookieOptions() {
  const secure = env.COOKIE_SECURE ?? env.NODE_ENV === 'production';
  return { httpOnly: true, secure, sameSite: 'lax', path: '/api/v1/auth' };
}
export function setRefreshCookie(res, token) {
  res.cookie('refreshToken', token, { ...cookieOptions(), maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000 });
}
export function clearRefreshCookie(res) { res.clearCookie('refreshToken', cookieOptions()); }

async function issueRefreshToken(userId, familyId, meta) {
  const token = randomToken(48);
  await RefreshTokenModel.create({ userId, familyId, tokenHash: sha256(token), expiresAt: addDays(new Date(), env.JWT_REFRESH_TTL_DAYS), createdByIp: meta.ip, userAgent: meta.ua });
  return token;
}

export function toPublicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email, role: user.role, emailVerified: Boolean(user.emailVerifiedAt), student: user.student ?? null, owner: user.owner ?? null };
}

export async function register(input, meta) {
  const existing = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (existing) throw new AppError(409, 'VALIDATION_ERROR', 'Email already registered');
  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);
  const emailToken = randomToken(24);
  const user = await UserModel.create({
    name: input.name, email: input.email.toLowerCase(), passwordHash, role: input.role,
    emailVerificationTokenHash: sha256(emailToken), emailVerificationExpiresAt: addDays(new Date(), 1),
    student: input.role === 'student' ? { verificationStatus: 'unverified' } : undefined,
    owner: input.role === 'owner' ? {} : undefined,
  });
  await sendEmail({ to: user.email, subject: 'Verify your Grahashala email', text: `Verify your email with token: ${emailToken}` });
  await writeAuditLog({ actorId: String(user._id), actorRole: user.role, action: 'auth.register', entityType: 'user', entityId: String(user._id), summary: 'User registered', requestId: meta.requestId });
  const familyId = nanoid();
  const refreshToken = await issueRefreshToken(String(user._id), familyId, meta);
  return { user, accessToken: signAccessToken({ id: String(user._id), role: user.role }), refreshToken };
}

export async function login(input, meta) {
  const user = await UserModel.findOne({ email: input.email.toLowerCase() });
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  const ok = await bcrypt.compare(input.password, user.passwordHash);
  if (!ok || user.status !== 'active') throw new AppError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  const familyId = nanoid();
  const refreshToken = await issueRefreshToken(String(user._id), familyId, meta);
  await writeAuditLog({ actorId: String(user._id), actorRole: user.role, action: 'auth.login', entityType: 'user', entityId: String(user._id), summary: 'User logged in', requestId: meta.requestId });
  return { user, accessToken: signAccessToken({ id: String(user._id), role: user.role }), refreshToken };
}

export async function refresh(refreshTokenRaw, meta) {
  if (!refreshTokenRaw) throw new AppError(401, 'UNAUTHENTICATED', 'Missing refresh token');
  const tokenHash = sha256(refreshTokenRaw);
  const record = await RefreshTokenModel.findOne({ tokenHash });
  if (!record) throw new AppError(401, 'UNAUTHENTICATED', 'Invalid refresh token');
  if (record.revokedAt || record.replacedByTokenHash) {
    await RefreshTokenModel.updateMany({ familyId: record.familyId, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
    await writeAuditLog({ actorId: String(record.userId), action: 'auth.refresh.reuse_detected', entityType: 'refresh_token_family', entityId: record.familyId, summary: 'Refresh token reuse detected; family revoked', requestId: meta.requestId });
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
  await RefreshTokenModel.create({ userId: user._id, familyId: record.familyId, tokenHash: newHash, expiresAt: addDays(new Date(), env.JWT_REFRESH_TTL_DAYS), createdByIp: meta.ip, userAgent: meta.ua });
  return { user, accessToken: signAccessToken({ id: String(user._id), role: user.role }), refreshToken: newToken };
}

export async function logout(refreshTokenRaw) {
  if (!refreshTokenRaw) return;
  await RefreshTokenModel.updateOne({ tokenHash: sha256(refreshTokenRaw), revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
}

export async function verifyEmail(token) {
  const user = await UserModel.findOne({ emailVerificationTokenHash: sha256(token), emailVerificationExpiresAt: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired verification token');
  user.emailVerifiedAt = new Date(); user.emailVerificationTokenHash = undefined; user.emailVerificationExpiresAt = undefined; await user.save();
}

export async function forgotPassword(email) {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user) return;
  const token = randomToken(24);
  user.passwordResetTokenHash = sha256(token); user.passwordResetExpiresAt = new Date(Date.now() + 60 * 60 * 1000); await user.save();
  await sendEmail({ to: user.email, subject: 'Reset your Grahashala password', text: `Reset token: ${token}` });
}

export async function resetPassword(token, password) {
  const user = await UserModel.findOne({ passwordResetTokenHash: sha256(token), passwordResetExpiresAt: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid or expired reset token');
  user.passwordHash = await bcrypt.hash(password, env.BCRYPT_ROUNDS); user.passwordResetTokenHash = undefined; user.passwordResetExpiresAt = undefined; await user.save();
  await RefreshTokenModel.updateMany({ userId: user._id, revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
}
