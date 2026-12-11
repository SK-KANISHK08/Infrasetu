import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { env } from '../config/env';
import { db } from '../config/db';
import { users, roles, rolePermissions, permissions } from '../db/schema';
import { AppError } from './error.middleware';

export interface AuthenticatedUser {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  roleCode: string;
  roleName: string;
  departmentId: string | null;
  assignedDistrict: string | null;
  isDemoAccount: boolean;
  permissions: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authentication required. Missing Bearer token.', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };

    const [userRow] = await db
      .select({
        id: users.id,
        employeeCode: users.employeeCode,
        fullName: users.fullName,
        email: users.email,
        isActive: users.isActive,
        isDemoAccount: users.isDemoAccount,
        departmentId: users.departmentId,
        assignedDistrict: users.assignedDistrict,
        roleId: roles.id,
        roleCode: roles.code,
        roleName: roles.name,
      })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.id, decoded.userId))
      .limit(1);

    if (!userRow || !userRow.isActive) {
      throw new AppError('Invalid or deactivated officer account.', 401);
    }

    const permRows = await db
      .select({ code: permissions.code })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, userRow.roleId));

    req.user = {
      id: userRow.id,
      employeeCode: userRow.employeeCode,
      fullName: userRow.fullName,
      email: userRow.email,
      roleCode: userRow.roleCode,
      roleName: userRow.roleName,
      departmentId: userRow.departmentId,
      assignedDistrict: userRow.assignedDistrict,
      isDemoAccount: userRow.isDemoAccount,
      permissions: permRows.map((p) => p.code),
    };

    next();
  } catch (err) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError('Invalid or expired session token.', 401));
      return;
    }
    next(err);
  }
}