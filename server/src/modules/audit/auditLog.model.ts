import mongoose, { type InferSchemaType } from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    actorRole: { type: String, required: false },
    action: { type: String, required: true, index: true },
    entityType: { type: String, required: true, index: true },
    entityId: { type: String, required: false, index: true },
    summary: { type: String, required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, required: false },
    requestId: { type: String, required: false },
  },
  { timestamps: true },
);

export type AuditLog = InferSchemaType<typeof auditLogSchema>;
export const AuditLogModel = mongoose.model('AuditLog', auditLogSchema);