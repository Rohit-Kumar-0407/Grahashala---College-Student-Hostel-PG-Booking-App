import mongoose from 'mongoose';

const refreshTokenSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  familyId: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  revokedAt: Date,
  replacedByTokenHash: String,
  createdByIp: String,
  userAgent: String,
}, { timestamps: true });

export const RefreshTokenModel = mongoose.model('RefreshToken', refreshTokenSchema);
