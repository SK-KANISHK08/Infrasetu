import { Request } from 'express';
import { db } from '../config/db';
import { auditLogs } from '../db/schema';
import { logger } from '../utils/logger.util';

export interface AuditEntryInput {
  req?: Request;
  userId?: string | null;
  userRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  projectId?: string | null;
  previousValue?: unknown;
  newValue?: unknown;
  reason?: string;
  sourceReference?: string;
}

export async function recordAuditLog(entry: AuditEntryInput): Promise<void> {
  try {
    const ipAddress =
      entry.req?.ip ||
      (entry.req?.headers['x-forwarded-for'] as string | undefined) ||
      null;

    await db.insert(auditLogs).values({
      userId: entry.userId ?? entry.req?.user?.id ?? null,
      userRole: entry.userRole,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      projectId: entry.projectId ?? null,
      previousValue: entry.previousValue ?? null,
      newValue: entry.newValue ?? null,
      reason: entry.reason ?? null,
      sourceReference: entry.sourceReference ?? null,
      ipAddress,
    });
  } catch (err) {
    // Log failure without crashing the primary transaction if non-critical, while alerting ops
    logger.error('Failed to write audit log entry', err);
  }
}
