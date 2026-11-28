import { AuditLogModel } from './auditLog.model.js';

export async function writeAuditLog(input) {
  await AuditLogModel.create(input);
}
