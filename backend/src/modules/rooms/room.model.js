import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  propertyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true, index: true },
  name: { type: String, required: true, trim: true },
  sharingType: { type: String, enum: ['single', 'double', 'triple', 'quad', 'dorm'], required: true },
  rentPerBed: { type: Number, required: true, min: 0 },
  depositPerBed: { type: Number, required: true, min: 0 },
  attachedBathroom: { type: Boolean, default: false },
  balcony: { type: Boolean, default: false },
}, { timestamps: true });

roomSchema.index({ propertyId: 1, name: 1 });
export const RoomModel = mongoose.model('Room', roomSchema);
