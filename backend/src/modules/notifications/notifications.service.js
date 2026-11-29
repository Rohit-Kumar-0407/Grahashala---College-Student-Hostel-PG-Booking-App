import { NotificationModel } from './notification.model.js';
import { UserModel } from '../users/user.model.js';
import { sendMail } from '../../lib/mail.js';
import { logger } from '../../lib/logger.js';

export async function createNotification({ userId, type, title, body, data, email = true }) {
  const notif = await NotificationModel.create({ userId, type, title, body, data });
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
