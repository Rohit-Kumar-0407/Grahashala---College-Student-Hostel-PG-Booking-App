import mongoose, { type HydratedDocument, type InferSchemaType } from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    verificationStatus: {
      type: String,
      enum: ['unverified', 'pending', 'verified', 'rejected'],
      default: 'unverified',
    },
    verificationMethod: { type: String, enum: ['college_email', 'id_card'], required: false },
    collegeEmail: { type: String, required: false },
    collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College', required: false },
  },
  { _id: false },
);

const ownerSchema = new mongoose.Schema(
  {
    upiVpa: { type: String, required: false },
    payeeName: { type: String, required: false },
    upiQrPublicId: { type: String, required: false },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['student', 'owner', 'admin'], required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: false },
    passwordHash: { type: String, required: true },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    emailVerifiedAt: { type: Date, required: false },
    emailVerificationTokenHash: { type: String, required: false },
    emailVerificationExpiresAt: { type: Date, required: false },
    passwordResetTokenHash: { type: String, required: false },
    passwordResetExpiresAt: { type: Date, required: false },
    student: { type: studentSchema, required: false },
    owner: { type: ownerSchema, required: false },
  },
  { timestamps: true },
);

export type User = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<User>;

export const UserModel = mongoose.model('User', userSchema);