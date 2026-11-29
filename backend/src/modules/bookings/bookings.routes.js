import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../../middlewares/auth.js';
import { validateBody } from '../../middlewares/validate.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { BookingModel } from './booking.model.js';
import { PaymentModel } from '../payments/payment.model.js';
import { BedModel } from '../beds/bed.model.js';
import { createBooking, buildUpiLink, expireStaleBookings } from './booking.service.js';
import { env } from '../../config/env.js';
import { recomputeProperty } from '../properties/properties.realtime.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { createNotification } from '../notifications/notifications.service.js';
import { emitToUser } from '../../lib/realtime.js';

export const bookingsRouter = Router();
const createSchema = z.object({ bedId: z.string().min(1), moveInDate: z.string().min(1), durationMonths: z.coerce.number().int().min(1).max(24).optional() });
const utrSchema = z.object({ utr: z.string().regex(/^\d{12}$/, 'UTR must be 12 digits'), screenshotPublicId: z.string().optional() });

bookingsRouter.post('/bookings', requireAuth, requireRole('student'), validateBody(createSchema), async (req, res) => {
  const booking = await createBooking({ studentId: req.user.id, bedId: req.body.bedId, moveInDate: req.body.moveInDate, durationMonths: req.body.durationMonths || 1, idempotencyKey: req.header('idempotency-key') || undefined });
  res.status(201).json({ data: { id: String(booking._id), code: booking.code, status: booking.status, holdExpiresAt: booking.holdExpiresAt } });
});

bookingsRouter.get('/bookings/my', requireAuth, requireRole('student'), async (req, res) => {
  await expireStaleBookings();
  const items = await BookingModel.find({ studentId: req.user.id }).sort({ createdAt: -1 }).lean();
  res.json({ data: items.map((b) => ({ ...b, id: String(b._id) })) });
});

bookingsRouter.get('/bookings/:id', requireAuth, async (req, res) => {
  await expireStaleBookings();
  const b = await BookingModel.findById(req.params.id).lean();
  if (!b) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (req.user.role !== 'admin' && String(b.studentId) !== req.user.id && String(b.ownerId) !== req.user.id) throw new AppError(403, 'FORBIDDEN', 'Access denied');
  const payment = await PaymentModel.findOne({ bookingId: b._id }).lean();
  res.json({ data: { ...b, id: String(b._id), payment: payment ? { ...payment, id: String(payment._id) } : null } });
});

bookingsRouter.get('/bookings/:id/payment', requireAuth, async (req, res) => {
  await expireStaleBookings();
  const b = await BookingModel.findById(req.params.id);
  if (!b) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (req.user.role !== 'admin' && String(b.studentId) !== req.user.id && String(b.ownerId) !== req.user.id) throw new AppError(403, 'FORBIDDEN', 'Access denied');
  const payment = await PaymentModel.findOne({ bookingId: b._id });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment record not found');
  const upiLink = payment.payee?.upiId ? buildUpiLink({ upiId: payment.payee.upiId, payeeName: payment.payee.payeeName, amount: payment.amount, code: b.code }) : null;
  res.json({ data: { bookingCode: b.code, amount: payment.amount, status: payment.status, payee: payment.payee, upiLink, holdExpiresAt: b.holdExpiresAt, reviewExpiresAt: b.reviewExpiresAt } });
});

bookingsRouter.post('/bookings/:id/payment', requireAuth, requireRole('student'), validateBody(utrSchema), async (req, res) => {
  await expireStaleBookings();
  const b = await BookingModel.findById(req.params.id);
  if (!b || String(b.studentId) !== req.user.id) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  if (!['pending_payment','rejected','payment_submitted'].includes(b.status)) throw new AppError(400, 'VALIDATION_ERROR', 'Booking is not awaiting payment submission');
  if (b.holdExpiresAt && b.holdExpiresAt.getTime() < Date.now()) throw new AppError(400, 'HOLD_EXPIRED', 'Booking hold has expired');
  const payment = await PaymentModel.findOne({ bookingId: b._id });
  if (!payment) throw new AppError(404, 'NOT_FOUND', 'Payment record not found');
  const existingUtr = await PaymentModel.findOne({ utr: req.body.utr, bookingId: { $ne: b._id } }).lean();
  if (existingUtr) throw new AppError(409, 'DUPLICATE_UTR', 'This UTR was already used');
  payment.utr = req.body.utr;
  payment.screenshotPublicId = req.body.screenshotPublicId;
  payment.status = 'submitted';
  payment.submittedAt = new Date();
  await payment.save();
  b.status = 'payment_submitted';
  b.paymentSubmittedAt = new Date();
  b.reviewExpiresAt = new Date(Date.now() + env.PAYMENT_REVIEW_WINDOW_HOURS * 60 * 60 * 1000);
  b.holdExpiresAt = b.reviewExpiresAt;
  await b.save();
  await writeAuditLog({ actorId: req.user.id, actorRole: 'student', action: 'payment.submitted', entityType: 'booking', entityId: String(b._id), summary: `UTR submitted for ${b.code}` }).catch(() => {});
  const payload = { bookingId: String(b._id), status: b.status, code: b.code };
  emitToUser(String(b.studentId), 'booking:updated', payload);
  emitToUser(String(b.ownerId), 'booking:updated', payload);
  await createNotification({ userId: b.ownerId, type: 'payment.submitted', title: `Payment submitted for ${b.code}`, body: `Review and confirm/reject the UTR.`, data: { bookingId: String(b._id) } }).catch(() => {});
  res.json({ data: { id: String(b._id), status: b.status } });
});

bookingsRouter.post('/bookings/:id/cancel', requireAuth, async (req, res) => {
  const b = await BookingModel.findById(req.params.id);
  if (!b) throw new AppError(404, 'NOT_FOUND', 'Booking not found');
  const isStudent = String(b.studentId) === req.user.id;
  const isOwner = String(b.ownerId) === req.user.id;
  const isAdmin = req.user.role === 'admin';
  if (!isStudent && !isOwner && !isAdmin) throw new AppError(403, 'FORBIDDEN', 'Access denied');
  if (['expired','cancelled','completed'].includes(b.status)) return res.json({ data: { id: String(b._id), status: b.status } });
  b.status = 'cancelled'; b.cancelledAt = new Date(); await b.save();
  await BedModel.updateOne({ _id: b.bedId, bookingId: b._id }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1, bookingId: 1 } });
  await recomputeProperty(String(b.propertyId));
  const payload = { bookingId: String(b._id), status: b.status, code: b.code };
  emitToUser(String(b.studentId), 'booking:updated', payload);
  emitToUser(String(b.ownerId), 'booking:updated', payload);
  await createNotification({ userId: b.studentId, type: 'booking.cancelled', title: `Booking ${b.code} cancelled`, body: `Booking was cancelled.`, data: { bookingId: String(b._id) } }).catch(() => {});
  await createNotification({ userId: b.ownerId, type: 'booking.cancelled', title: `Booking ${b.code} cancelled`, body: `Booking was cancelled.`, data: { bookingId: String(b._id) } }).catch(() => {});
  res.json({ data: { id: String(b._id), status: b.status } });
});
