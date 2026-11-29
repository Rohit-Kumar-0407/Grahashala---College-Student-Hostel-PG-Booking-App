import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { UserModel } from './user.model.js';

export const usersRouter = Router();

usersRouter.get('/me', requireAuth, async (req, res) => {
  const user = await UserModel.findById(req.user.id).lean();
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  res.json({ data: { id: String(user._id), name: user.name, email: user.email, role: user.role, emailVerified: Boolean(user.emailVerifiedAt), student: user.student ?? null, owner: user.owner ?? null } });
});

const prefsSchema = z.object({
  collegeId: z.string().optional(),
  year: z.string().optional(),
  gender: z.enum(['male','female','other']).optional(),
  budgetMin: z.coerce.number().int().min(0).optional(),
  budgetMax: z.coerce.number().int().min(0).optional(),
  moveInDate: z.string().optional(),
  onboardingComplete: z.boolean().optional(),
});
usersRouter.put('/me/preferences', requireAuth, requireRole('student'), validateBody(prefsSchema), async (req, res) => {
  const user = await UserModel.findById(req.user.id);
  if (!user || user.role !== 'student') throw new AppError(404, 'NOT_FOUND', 'Student not found');
  user.student = { ...(user.student ?? {}), ...req.body, ...(req.body.moveInDate ? { moveInDate: new Date(req.body.moveInDate) } : {}) };
  await user.save();
  res.json({ data: { student: user.student } });
});

const studentVerificationSchema = z.object({ method: z.enum(['college_email', 'id_card']), collegeEmail: z.string().email().optional(), idCardUrl: z.string().url().optional() });
usersRouter.post('/me/student-verification', requireAuth, requireRole('student'), validateBody(studentVerificationSchema), async (req, res) => {
  const { method, collegeEmail, idCardUrl } = req.body;
  if (method === 'college_email' && !collegeEmail) throw new AppError(400, 'VALIDATION_ERROR', 'collegeEmail is required');
  if (method === 'id_card') {
    const cloudinaryConfigured = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
    if (!cloudinaryConfigured) throw new AppError(503, 'FEATURE_DISABLED', 'ID upload is not set up');
    if (!idCardUrl) throw new AppError(400, 'VALIDATION_ERROR', 'idCardUrl is required');
  }
  const user = await UserModel.findById(req.user.id);
  if (!user || user.role !== 'student') throw new AppError(404, 'NOT_FOUND', 'Student not found');
  user.student = { ...(user.student ?? {}), verificationStatus: 'pending', verificationMethod: method, ...(collegeEmail ? { collegeEmail } : {}) };
  await user.save();
  res.json({ data: { status: 'pending' } });
});
