import { Router } from 'express';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { BookingModel } from '../bookings/booking.model.js';
import { env } from '../../config/env.js';

export const adminRouter = Router();

adminRouter.get('/admin/bookings/attention', requireAuth, requireRole('admin'), async (_req, res) => {
  const now = Date.now();
  const adminDue = new Date(now - env.ADMIN_ALERT_HOURS * 60 * 60 * 1000);
  const items = await BookingModel.find({
    $or: [
      { status: 'payment_submitted', paymentSubmittedAt: { $lte: adminDue } },
      { status: 'rejected', holdExpiresAt: { $gt: new Date(now) } },
      { status: 'expired', updatedAt: { $gte: new Date(now - 7 * 24 * 60 * 60 * 1000) } },
    ],
  }).sort({ updatedAt: -1 }).limit(100).lean();
  res.json({ data: items.map((b) => ({ ...b, id: String(b._id) })) });
});
