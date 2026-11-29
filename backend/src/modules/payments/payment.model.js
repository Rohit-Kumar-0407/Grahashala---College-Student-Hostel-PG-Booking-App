import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema({
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  provider: { type: String, default: 'manual_upi_qr' },
  status: { type: String, enum: ['awaiting','submitted','confirmed','rejected'], default: 'awaiting', index: true },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, default: 'INR' },
  payee: { upiId: String, payeeName: String, qrPublicId: String, mode: String },
  utr: String,
  screenshotPublicId: String,
  submittedAt: Date,
  confirmedAt: Date,
  rejectedAt: Date,
  rejectionReason: String,
}, { timestamps: true });

paymentSchema.index({ utr: 1 }, { unique: true, partialFilterExpression: { utr: { $type: 'string' } } });
export const PaymentModel = mongoose.model('Payment', paymentSchema);
