import { AuditLogModel } from './auditLog.model.js';

export async function writeAuditLog(input: {
  actorId?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  metadata?: unknown;
  requestId?: string;
}) {
  await AuditLogModel.create(input);
}