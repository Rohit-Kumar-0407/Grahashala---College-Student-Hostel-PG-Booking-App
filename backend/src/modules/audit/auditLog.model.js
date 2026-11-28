import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorRole: String,
  action: { type: String, required: true, index: true },
  entityType: { type: String, required: true, index: true },
  entityId: { type: String, index: true },
  summary: { type: String, required: true },
  metadata: mongoose.Schema.Types.Mixed,
  requestId: String,
}, { timestamps: true });

export const AuditLogModel = mongoose.model('AuditLog', auditLogSchema);
