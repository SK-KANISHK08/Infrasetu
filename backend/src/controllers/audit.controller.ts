import { Request, Response, NextFunction } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db } from '../config/db';
import { auditLogs, users } from '../db/schema';

export async function getAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = req.query.projectId as string | undefined;

    const rows = await db
      .select({
        log: auditLogs,
        actorName: users.fullName,
        actorEmployeeCode: users.employeeCode,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .where(projectId ? eq(auditLogs.projectId, projectId) : undefined)
      .orderBy(desc(auditLogs.createdAt))
      .limit(200);

    res.json({
      success: true,
      count: rows.length,
      data: rows.map((r) => ({
        ...r.log,
        actorName: r.actorName ?? 'System',
        actorEmployeeCode: r.actorEmployeeCode ?? 'SYS',
      })),
    });
  } catch (err) {
    next(err);
  }
}
