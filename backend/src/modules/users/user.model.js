import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  verificationStatus: { type: String, enum: ['unverified', 'pending', 'verified', 'rejected'], default: 'unverified' },
  verificationMethod: { type: String, enum: ['college_email', 'id_card'] },
  collegeEmail: String,
  collegeId: { type: mongoose.Schema.Types.ObjectId, ref: 'College' },
  year: String,
  gender: { type: String, enum: ['male', 'female', 'other'] },
  budgetMin: Number,
  budgetMax: Number,
  moveInDate: Date,
  onboardingComplete: { type: Boolean, default: false },
}, { _id: false });

const ownerSchema = new mongoose.Schema({
  upiVpa: String,
  payeeName: String,
  upiQrPublicId: String,
}, { _id: false });

const userSchema = new mongoose.Schema({
  role: { type: String, enum: ['student', 'owner', 'admin'], required: true, index: true },
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: String,
  passwordHash: { type: String, required: true },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  emailVerifiedAt: Date,
  emailVerificationTokenHash: String,
  emailVerificationExpiresAt: Date,
  passwordResetTokenHash: String,
  passwordResetExpiresAt: Date,
  student: studentSchema,
  owner: ownerSchema,
}, { timestamps: true });

export const UserModel = mongoose.model('User', userSchema);
