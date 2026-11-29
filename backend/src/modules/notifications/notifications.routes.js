import { Router } from 'express';
import { requireAuth } from '../../middlewares/auth.js';
import { NotificationModel } from './notification.model.js';

export const notificationsRouter = Router();

notificationsRouter.get('/notifications', requireAuth, async (req, res) => {
  const items = await NotificationModel.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50).lean();
  res.json({ data: items.map((n) => ({ ...n, id: String(n._id) })) });
});

notificationsRouter.post('/notifications/:id/read', requireAuth, async (req, res) => {
  await NotificationModel.updateOne({ _id: req.params.id, userId: req.user.id }, { $set: { readAt: new Date() } });
  res.json({ data: { ok: true } });
});
