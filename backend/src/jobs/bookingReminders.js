import { env } from '../../config/env.js';
import { BookingModel } from '../bookings/booking.model.js';
import { UserModel } from '../users/user.model.js';
import { createNotification } from '../notifications/notifications.service.js';
import { logger } from '../../lib/logger.js';

export async function runBookingReminderJobs(now = new Date()) {
  const inFive = new Date(now.getTime() + 5 * 60 * 1000);
  const holdExpiring = await BookingModel.find({
    status: 'pending_payment',
    holdExpiresAt: { $gt: now, $lte: inFive },
    'reminders.holdExpiringSentAt': { $exists: false },
  }).limit(100).lean();
  for (const b of holdExpiring) {
    await BookingModel.updateOne({ _id: b._id, 'reminders.holdExpiringSentAt': { $exists: false } }, { $set: { 'reminders.holdExpiringSentAt': now } });
    await createNotification({ userId: b.studentId, type: 'booking.hold_expiring', title: `Booking ${b.code} hold expiring`, body: 'Your booking hold expires in about 5 minutes. Complete payment to keep it.', data: { bookingId: String(b._id) } }).catch(() => {});
  }

  const ownerDue = new Date(now.getTime() - env.OWNER_REMINDER_HOURS * 60 * 60 * 1000);
  const ownerPending = await BookingModel.find({
    status: 'payment_submitted',
    paymentSubmittedAt: { $lte: ownerDue },
    'reminders.ownerReminderSentAt': { $exists: false },
  }).limit(100).lean();
  for (const b of ownerPending) {
    await BookingModel.updateOne({ _id: b._id, 'reminders.ownerReminderSentAt': { $exists: false } }, { $set: { 'reminders.ownerReminderSentAt': now } });
    await createNotification({ userId: b.ownerId, type: 'payment.reminder', title: `Payment review pending: ${b.code}`, body: 'A submitted payment is waiting for your review.', data: { bookingId: String(b._id) } }).catch(() => {});
  }

  const adminDue = new Date(now.getTime() - env.ADMIN_ALERT_HOURS * 60 * 60 * 1000);
  const adminPending = await BookingModel.find({
    status: 'payment_submitted',
    paymentSubmittedAt: { $lte: adminDue },
    'reminders.adminAlertSentAt': { $exists: false },
  }).limit(100).lean();
  if (adminPending.length) {
    const admins = await UserModel.find({ role: 'admin', status: 'active' }).select('_id').lean();
    for (const b of adminPending) {
      await BookingModel.updateOne({ _id: b._id, 'reminders.adminAlertSentAt': { $exists: false } }, { $set: { 'reminders.adminAlertSentAt': now } });
      for (const a of admins) {
        await createNotification({ userId: a._id, type: 'payment.admin_attention', title: `Payment needs attention: ${b.code}`, body: 'Payment submission has been waiting more than the alert window.', data: { bookingId: String(b._id) }, email: false }).catch(() => {});
      }
    }
  }

  logger.debug({ holdExpiring: holdExpiring.length, ownerPending: ownerPending.length, adminPending: adminPending.length }, 'Booking reminder jobs ran');
}
