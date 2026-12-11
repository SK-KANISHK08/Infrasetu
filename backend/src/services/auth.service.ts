import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { eq } from 'drizzle-orm';
import { db } from '../config/db';
import { users, roles, departments, rolePermissions, permissions } from '../db/schema';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

export async function loginOfficer(email: string, password: string) {
  const [userRow] = await db
    .select({
      id: users.id,
      employeeCode: users.employeeCode,
      fullName: users.fullName,
      email: users.email,
      passwordHash: users.passwordHash,
      designation: users.designation,
      departmentId: users.departmentId,
      assignedDistrict: users.assignedDistrict,
      isDemoAccount: users.isDemoAccount,
      isActive: users.isActive,
      roleId: roles.id,
      roleCode: roles.code,
      roleName: roles.name,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.email, email.toLowerCase().trim()))
    .limit(1);

  if (!userRow) {
    throw new AppError('Invalid email or password.', 401);
  }

  if (!userRow.isActive) {
    throw new AppError('This officer account is deactivated. Contact Platform Administrator.', 403);
  }

  const isPasswordValid = await bcrypt.compare(password, userRow.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password.', 401);
  }

  await db
    .update(users)
    .set({ lastLoginAt: new Date() })
    .where(eq(users.id, userRow.id));

  const permRows = await db
    .select({ code: permissions.code })
    .from(rolePermissions)
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(rolePermissions.roleId, userRow.roleId));

  let department = null;
  if (userRow.departmentId) {
    const [dept] = await db
      .select({
        id: departments.id,
        code: departments.code,
        name: departments.name,
        shortName: departments.shortName,
      })
      .from(departments)
      .where(eq(departments.id, userRow.departmentId))
      .limit(1);
    department = dept ?? null;
  }

  const token = jwt.sign(
    { userId: userRow.id, roleCode: userRow.roleCode },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
  );

  return {
    token,
    user: {
      id: userRow.id,
      employeeCode: userRow.employeeCode,
      fullName: userRow.fullName,
      email: userRow.email,
      designation: userRow.designation,
      roleCode: userRow.roleCode,
      roleName: userRow.roleName,
      departmentId: userRow.departmentId,
      department,
      assignedDistrict: userRow.assignedDistrict,
      isDemoAccount: userRow.isDemoAccount,
      permissions: permRows.map((p) => p.code),
    },
  };
}
