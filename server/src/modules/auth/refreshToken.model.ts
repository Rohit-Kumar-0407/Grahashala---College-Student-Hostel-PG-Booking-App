import mongoose, { type HydratedDocument, type InferSchemaType } from 'mongoose';

const refreshTokenSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    familyId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    revokedAt: { type: Date, required: false },
    replacedByTokenHash: { type: String, required: false },
    createdByIp: { type: String, required: false },
    userAgent: { type: String, required: false },
  },
  { timestamps: true },
);

export type RefreshToken = InferSchemaType<typeof refreshTokenSchema>;
export type RefreshTokenDocument = HydratedDocument<RefreshToken>;

export const RefreshTokenModel = mongoose.model('RefreshToken', refreshTokenSchema);