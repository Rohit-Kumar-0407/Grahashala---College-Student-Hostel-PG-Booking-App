import mongoose from 'mongoose';

const bedSchema = new mongoose.Schema({
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
  label: { type: String, required: true, trim: true },
  status: { type: String, enum: ['available', 'held', 'booked', 'blocked'], default: 'available', index: true },
  holdExpiresAt: Date,
  bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
}, { timestamps: true });

bedSchema.index({ roomId: 1, label: 1 });
bedSchema.index({ propertyId: 1, status: 1 });
export const BedModel = mongoose.model('Bed', bedSchema);
