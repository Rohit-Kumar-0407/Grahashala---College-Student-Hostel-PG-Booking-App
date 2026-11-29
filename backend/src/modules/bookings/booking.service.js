import mongoose from 'mongoose';
import { customAlphabet } from 'nanoid';
import { env } from '../../config/env.js';
import { supportsTransactions } from '../../config/db.js';
import { AppError } from '../../middlewares/errorHandler.js';
import { BookingModel } from './booking.model.js';
import { PaymentModel } from '../payments/payment.model.js';
import { BedModel } from '../beds/bed.model.js';
import { RoomModel } from '../rooms/room.model.js';
import { PropertyModel } from '../properties/property.model.js';
import { UserModel } from '../users/user.model.js';
import { recomputeProperty } from '../properties/properties.realtime.js';
import { emitToUser } from '../../lib/realtime.js';
import { writeAuditLog } from '../audit/audit.service.js';
import { createNotification } from '../notifications/notifications.service.js';

const nano = customAlphabet('23456789ABCDEFGHJKLMNPQRSTUVWXYZ', 6);

function bookingCode() {
  const d = new Date();
  const y = String(d.getFullYear()).slice(-2);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `GRH-${y}${m}-${nano()}`;
}

function emitBooking(b) {
  if (!b) return;
  const payload = { bookingId: String(b._id || b.id), status: b.status, code: b.code };
  emitToUser(String(b.studentId), 'booking:updated', payload);
  emitToUser(String(b.ownerId), 'booking:updated', payload);
}

function assertStudentEligible(student, property) {
  const g = student?.student?.gender;
  const cat = property.category;
  const ok = (g === 'male' && (cat === 'boys' || cat === 'coliving')) || (g === 'female' && (cat === 'girls' || cat === 'coliving')) || (g === 'other' && cat === 'coliving');
  if (!ok) throw new AppError(403, 'CATEGORY_MISMATCH', 'This property category is not available for your profile');
  if (env.REQUIRE_STUDENT_VERIFICATION && student.student?.verificationStatus !== 'verified') {
    throw new AppError(403, 'NOT_VERIFIED', 'Student verification is required before booking');
  }
}

function resolvePayee(property) {
  if (env.PAYEE_MODE === 'platform') {
    if (!env.PLATFORM_UPI_VPA) return null;
    return { mode: 'platform', upiId: env.PLATFORM_UPI_VPA, payeeName: env.PLATFORM_PAYEE_NAME || 'Grahashala' };
  }
  const upiId = property.payee?.upiId || property.payeeUpiId;
  const payeeName = property.payee?.payeeName || property.payeeName || property.name || 'Owner';
  const qrPublicId = property.payee?.qrPublicId;
  if (!upiId && !qrPublicId) return null;
  return { mode: 'owner', upiId, payeeName, qrPublicId };
}

export function buildUpiLink({ upiId, payeeName, amount, code }) {
  const params = new URLSearchParams({ pa: upiId, pn: payeeName || 'Grahashala', am: String(amount), cu: 'INR', tn: code });
  return `upi://pay?${params.toString()}`;
}

export async function expireStaleBookings(now = new Date()) {
  const stale = await BookingModel.find({ status: { $in: ['pending_payment', 'payment_submitted', 'rejected'] }, holdExpiresAt: { $lt: now } }).limit(100).lean();
  for (const b of stale) {
    const res = await BookingModel.updateOne({ _id: b._id, status: b.status }, { $set: { status: 'expired' } });
    if (res.modifiedCount) {
      await BedModel.updateOne({ _id: b.bedId, bookingId: b._id }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1, bookingId: 1 } });
      await recomputeProperty(String(b.propertyId));
      emitBooking({ ...b, status: 'expired' });
      await createNotification({ userId: b.studentId, type: 'booking.expired', title: `Booking ${b.code} expired`, body: `Your booking hold for ${b.code} expired.`, data: { bookingId: String(b._id) } }).catch(() => {});
    }
  }
  return stale.length;
}

function isDuplicateKey(err) {
  return err?.code === 11000;
}

async function createBookingTransactional({ studentId, bedId, property, room, moveIn, durationMonths, payee, idempotencyKey }) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      const now = new Date();
      await BedModel.updateMany({ _id: bedId, status: 'held', holdExpiresAt: { $lt: now } }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1, bookingId: 1 } }, { session });
      const claimed = await BedModel.findOneAndUpdate(
        { _id: bedId, status: 'available' },
        { $set: { status: 'held', holdExpiresAt: new Date(Date.now() + env.BED_HOLD_MINUTES * 60 * 1000) } },
        { new: true, session }
      );
      if (!claimed) throw new AppError(409, 'BED_UNAVAILABLE', 'This bed is no longer available');
      const code = bookingCode();
      const bookingAmount = Number(property.bookingAmount || 0);
      const rent = Number(room.rentPerBed || 0);
      const deposit = Number(room.depositPerBed || 0);
      const booking = await BookingModel.create([{ 
        code, studentId, ownerId: property.ownerId, propertyId: property._id, roomId: room._id, bedId: claimed._id,
        status: 'pending_payment', moveInDate: moveIn, durationMonths,
        priceSnapshot: { rentPerBed: rent, depositPerBed: deposit, bookingAmount, balanceDue: Math.max(0, rent + deposit - bookingAmount) },
        holdExpiresAt: claimed.holdExpiresAt, idempotencyKey,
      }], { session });
      const b = booking[0];
      claimed.bookingId = b._id; await claimed.save({ session });
      await PaymentModel.create([{ bookingId: b._id, studentId, ownerId: property.ownerId, provider: 'manual_upi_qr', status: 'awaiting', amount: bookingAmount, payee }], { session });
      result = b.toObject();
    });
    return result;
  } finally {
    await session.endSession();
  }
}

async function createBookingFallback({ studentId, bedId, property, room, moveIn, durationMonths, payee, idempotencyKey }) {
  const now = new Date();
  await BedModel.updateMany({ _id: bedId, status: 'held', holdExpiresAt: { $lt: now } }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1, bookingId: 1 } });
  const claimed = await BedModel.findOneAndUpdate(
    { _id: bedId, status: 'available' },
    { $set: { status: 'held', holdExpiresAt: new Date(Date.now() + env.BED_HOLD_MINUTES * 60 * 1000) } },
    { new: true }
  );
  if (!claimed) throw new AppError(409, 'BED_UNAVAILABLE', 'This bed is no longer available');
  const code = bookingCode();
  const bookingAmount = Number(property.bookingAmount || 0);
  const rent = Number(room.rentPerBed || 0);
  const deposit = Number(room.depositPerBed || 0);
  let booking;
  try {
    booking = await BookingModel.create({
      code, studentId, ownerId: property.ownerId, propertyId: property._id, roomId: room._id, bedId: claimed._id,
      status: 'pending_payment', moveInDate: moveIn, durationMonths,
      priceSnapshot: { rentPerBed: rent, depositPerBed: deposit, bookingAmount, balanceDue: Math.max(0, rent + deposit - bookingAmount) },
      holdExpiresAt: claimed.holdExpiresAt, idempotencyKey,
    });
  } catch (err) {
    await BedModel.updateOne({ _id: claimed._id, bookingId: { $exists: false } }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1 } });
    throw err;
  }
  try {
    claimed.bookingId = booking._id;
    await claimed.save();
    await PaymentModel.create({ bookingId: booking._id, studentId, ownerId: property.ownerId, provider: 'manual_upi_qr', status: 'awaiting', amount: bookingAmount, payee });
  } catch (err) {
    await BookingModel.deleteOne({ _id: booking._id }).catch(() => {});
    await BedModel.updateOne({ _id: claimed._id }, { $set: { status: 'available' }, $unset: { holdExpiresAt: 1, bookingId: 1 } }).catch(() => {});
    throw err;
  }
  return booking.toObject();
}

export async function createBooking({ studentId, bedId, moveInDate, durationMonths = 1, idempotencyKey }) {
  const student = await UserModel.findById(studentId);
  if (!student || student.role !== 'student') throw new AppError(403, 'FORBIDDEN', 'Student account required');
  const bed = await BedModel.findById(bedId);
  if (!bed) throw new AppError(404, 'NOT_FOUND', 'Bed not found');
  const [room, property] = await Promise.all([RoomModel.findById(bed.roomId), PropertyModel.findById(bed.propertyId)]);
  if (!room || !property || property.status !== 'published') throw new AppError(404, 'NOT_FOUND', 'Listing not available');
  assertStudentEligible(student, property);
  if (property.minStayMonths && durationMonths < property.minStayMonths) throw new AppError(400, 'VALIDATION_ERROR', `Minimum stay is ${property.minStayMonths} month(s)`);
  const moveIn = new Date(moveInDate);
  const today = new Date(); today.setHours(0,0,0,0);
  if (Number.isNaN(moveIn.getTime()) || moveIn < today) throw new AppError(400, 'VALIDATION_ERROR', 'Invalid move-in date');
  if (property.availableFrom && moveIn < new Date(new Date(property.availableFrom).toDateString())) throw new AppError(400, 'VALIDATION_ERROR', 'Move-in date is before property availability');
  const payee = resolvePayee(property);
  if (!payee) throw new AppError(503, 'FEATURE_DISABLED', 'Payment details not set up for this property');

  if (idempotencyKey) {
    const existing = await BookingModel.findOne({ studentId, idempotencyKey }).lean();
    if (existing) return existing;
  }
  await expireStaleBookings();
  const existingActive = await BookingModel.findOne({ studentId, status: { $in: ['pending_payment', 'payment_submitted'] } }).lean();
  if (existingActive) throw new AppError(409, 'ACTIVE_BOOKING_EXISTS', 'You already have an active booking');

  try {
    const result = supportsTransactions()
      ? await createBookingTransactional({ studentId, bedId, property, room, moveIn, durationMonths, payee, idempotencyKey })
      : await createBookingFallback({ studentId, bedId, property, room, moveIn, durationMonths, payee, idempotencyKey });
    await recomputeProperty(String(property._id));
    await writeAuditLog({ actorId: studentId, actorRole: 'student', action: 'booking.created', entityType: 'booking', entityId: String(result._id), summary: `Booking ${result.code} created` }).catch(() => {});
    emitBooking(result);
    await createNotification({ userId: result.studentId, type: 'booking.created', title: `Booking ${result.code} created`, body: `Complete payment before hold expires.`, data: { bookingId: String(result._id) } }).catch(() => {});
    await createNotification({ userId: result.ownerId, type: 'booking.created.owner', title: `New booking ${result.code}`, body: `A student started a booking for your property.`, data: { bookingId: String(result._id) } }).catch(() => {});
    return result;
  } catch (err) {
    if (isDuplicateKey(err)) {
      if (idempotencyKey) {
        const existing = await BookingModel.findOne({ studentId, idempotencyKey }).lean();
        if (existing) return existing;
      }
      const active = await BookingModel.findOne({ studentId, status: { $in: ['pending_payment', 'payment_submitted'] } }).lean();
      if (active) throw new AppError(409, 'ACTIVE_BOOKING_EXISTS', 'You already have an active booking');
    }
    throw err;
  }
}
