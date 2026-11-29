import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  data: { type: mongoose.Schema.Types.Mixed },
  readAt: Date,
  emailSentAt: Date,
}, { timestamps: true });

notificationSchema.index({ userId: 1, createdAt: -1 });
export const NotificationModel = mongoose.model('Notification', notificationSchema);
