import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { loginOfficer } from '../services/auth.service';
import { recordAuditLog } from '../middleware/audit.middleware';
import { db } from '../config/db';
import { users, roles, departments } from '../db/schema';

export async function handleLogin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { email, password } = req.body;
    const result = await loginOfficer(email, password);

    await recordAuditLog({
      req,
      userId: result.user.id,
      userRole: result.user.roleCode,
      action: 'USER_LOGIN',
      entityType: 'USER',
      entityId: result.user.id,
      reason: 'Authenticated via InfraSetu portal',
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentUser(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.json({
      success: true,
      data: req.user,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDemoAccountsList(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const demoAccounts = await db
      .select({
        email: users.email,
        fullName: users.fullName,
        designation: users.designation,
        roleCode: roles.code,
        roleName: roles.name,
        departmentName: departments.shortName,
        assignedDistrict: users.assignedDistrict,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .leftJoin(departments, eq(users.departmentId, departments.id))
      .where(eq(users.isDemoAccount, true));

    res.json({
      success: true,
      label: 'DEMO_DATA — Authorized Evaluation Accounts (Password: Demo@1234)',
      data: demoAccounts,
    });
  } catch (err) {
    next(err);
  }
}