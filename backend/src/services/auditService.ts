import { Tables } from "../repositories/tables";
import { AuditLogRecord } from "../types/domain";
import { generateId } from "../utils/crypto";

interface AuditInput {
  adminId: string;
  role: string;
  action: string;
  entityType: string;
  entityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  metadata?: Record<string, unknown>;
}

export async function recordAudit(input: AuditInput): Promise<AuditLogRecord> {
  const record: AuditLogRecord = {
    auditId: generateId("audit"),
    adminId: input.adminId,
    role: input.role,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    previousValue: input.previousValue !== undefined ? JSON.stringify(input.previousValue) : "",
    newValue: input.newValue !== undefined ? JSON.stringify(input.newValue) : "",
    metadata: input.metadata ? JSON.stringify(input.metadata) : "",
    createdAt: new Date().toISOString(),
  };
  return Tables.auditLogs.insert(record);
}

export async function listAuditLogs(limit = 200): Promise<AuditLogRecord[]> {
  const rows = await Tables.auditLogs.list();
  return rows
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .slice(0, limit);
}
