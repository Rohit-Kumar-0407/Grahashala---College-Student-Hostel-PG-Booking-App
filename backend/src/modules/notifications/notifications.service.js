import { NotificationModel } from './notification.model.js';
import { UserModel } from '../users/user.model.js';
import { sendMail } from '../../lib/mail.js';
import { logger } from '../../lib/logger.js';
import { emitToUser } from '../../lib/realtime.js';

export async function createNotification({ userId, type, title, body, data, email = true }) {
  const notif = await NotificationModel.create({ userId, type, title, body, data });
  emitToUser(String(userId), 'notification:new', { id: String(notif._id), type, title, body, data, createdAt: notif.createdAt });
  if (email) {
    try {
      const user = await UserModel.findById(userId).lean();
      if (user?.email) {
        const res = await sendMail({ to: user.email, subject: title, text: body });
        if (res.sent) { notif.emailSentAt = new Date(); await notif.save(); }
      }
    } catch (err) {
      logger.warn({ err, userId, type }, 'Notification email failed');
    }
  }
  return notif;
}
