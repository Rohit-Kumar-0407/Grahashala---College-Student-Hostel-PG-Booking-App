import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { BookingModel } from '../bookings/booking.model.js';
import { PaymentModel } from '../payments/payment.model.js';
import { BedModel } from '../beds/bed.model.js';
import { recomputeProperty } from '../properties/properties.realtime.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { expireStaleBookings } from '../bookings/booking.service.js';
import { createNotification } from '../notifications/notifications.service.js';
import { emitToUser } from '../../lib/realtime.js';

export const ownerBookingsRouter = Router();

ownerBookingsRouter.get('/owner/bookings', requireAuth, requireRole('owner'), async (req, res) => {
  await expireStaleBookings();
  const items = await BookingModel.find({ ownerId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ data: items.map((b) => ({ ...b, id: String(b._id) })) });
});

ownerBookingsRouter.post('/owner/bookings/:id/payment/confirm', requireAuth, requireRole('owner'), async (req, res) => {
  await expireStaleBookings();
  const b = await BookingModel.findOne({ _id: req.params.id, ownerId: req.user.id });
  if (!b) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (b.status !== 'payment_submitted') throw new AppError(400, 'VALIDATION_ERROR', 'Booking is not awaiting confirmation');
  const payment = await PaymentModel.findOne({ bookingId: b._id });
  if (payment) { payment.status = 'confirmed'; payment.confirmedAt = new Date(); await payment.save(); }
  b.status = 'confirmed'; b.confirmedAt = new Date(); await b.save();
  await BedModel.updateOne({ _id: b.bedId, bookingId: b._id }, { $set: { status: 'booked' }, $unset: { holdExpiresAt: 1 } });
  await recomputeProperty(String(b.propertyId));
  await writeAuditLog({ actorId: req.user.id, actorRole: 'owner', action: 'payment.confirmed', entityType: 'booking', entityId: String(b._id), summary: `Payment confirmed for ${b.code}` }).catch(() => {});
  const payload = { bookingId: String(b._id), status: b.status, code: b.code };
  emitToUser(String(b.studentId), 'booking:updated', payload);
  emitToUser(String(b.ownerId), 'booking:updated', payload);
  await createNotification({ userId: b.studentId, type: 'payment.confirmed', title: `Booking ${b.code} confirmed`, body: `Your payment was confirmed by the owner.`, data: { bookingId: String(b._id) } }).catch(() => {});
  res.json({ data: { id: String(b._id), status: b.status } });
});

ownerBookingsRouter.post('/owner/bookings/:id/payment/reject', requireAuth, requireRole('owner'), validateBody(z.object({ reason: z.string().trim().min(1).max(500) })), async (req, res) => {
  await expireStaleBookings();
  const b = await BookingModel.findOne({ _id: req.params.id, ownerId: req.user.id });
  if (!b) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (b.status !== 'payment_submitted') throw new AppError(400, 'VALIDATION_ERROR', 'Booking is not awaiting confirmation');
  const payment = await PaymentModel.findOne({ bookingId: b._id });
  if (payment) { payment.status = 'rejected'; payment.rejectedAt = new Date(); payment.rejectionReason = req.body.reason; await payment.save(); }
  b.status = 'rejected'; b.rejectedAt = new Date(); b.rejectionReason = req.body.reason; await b.save();
  await writeAuditLog({ actorId: req.user.id, actorRole: 'owner', action: 'payment.rejected', entityType: 'booking', entityId: String(b._id), summary: `Payment rejected for ${b.code}` }).catch(() => {});
  const payload = { bookingId: String(b._id), status: b.status, code: b.code };
  emitToUser(String(b.studentId), 'booking:updated', payload);
  emitToUser(String(b.ownerId), 'booking:updated', payload);
  await createNotification({ userId: b.studentId, type: 'payment.rejected', title: `Payment rejected for ${b.code}`, body: req.body.reason, data: { bookingId: String(b._id) } }).catch(() => {});
  res.json({ data: { id: String(b._id), status: b.status } });
});
