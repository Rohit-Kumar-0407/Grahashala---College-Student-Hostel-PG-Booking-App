import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
  bedId: { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true },
  status: { type: String, enum: ['pending_payment','payment_submitted','confirmed','rejected','expired','cancelled','completed'], default: 'pending_payment', index: true },
  moveInDate: { type: Date, required: true },
  durationMonths: { type: Number, required: true, min: 1 },
  priceSnapshot: {
    rentPerBed: Number,
    depositPerBed: Number,
    bookingAmount: Number,
    balanceDue: Number,
  },
  holdExpiresAt: { type: Date, index: true },
  reviewExpiresAt: Date,
  paymentSubmittedAt: Date,
  confirmedAt: Date,
  rejectedAt: Date,
  rejectionReason: String,
  cancelledAt: Date,
  idempotencyKey: String,
  reminders: {
    holdExpiringSentAt: Date,
    ownerReminderSentAt: Date,
    adminAlertSentAt: Date,
  },
}, { timestamps: true });

bookingSchema.index({ studentId: 1, status: 1 });
bookingSchema.index({ ownerId: 1, status: 1, createdAt: -1 });
bookingSchema.index({ studentId: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['pending_payment', 'payment_submitted'] } } });
bookingSchema.index({ studentId: 1, idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } });
export const BookingModel = mongoose.model('Booking', bookingSchema);
