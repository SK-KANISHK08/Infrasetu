import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import {
  createInfrastructureProject,
  listProjectsFiltered,
  getProjectFullDetails,
} from '../services/project.service';
import { db } from '../config/db';
import {
  projectObjectives,
  projectCollaboratingDepartments,
  projectTasks,
} from '../db/schema';
import { recordAuditLog } from '../middleware/audit.middleware';
import { AppError } from '../middleware/error.middleware';

export async function createProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const project = await createInfrastructureProject(req.body, req.user!.id);

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'PROJECT_CREATED',
      entityType: 'PROJECT',
      entityId: project.id,
      projectId: project.id,
      newValue: {
        projectCode: project.projectCode,
        title: project.title,
        department: project.department.code,
        dataRecordType: project.dataRecordType,
      },
      reason: 'Registered multi-layer project with department-specific technical schema',
    });

    res.status(201).json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listProjectsFiltered({
      departmentId: req.query.departmentId as string | undefined,
      district: req.query.district as string | undefined,
      status: req.query.status as string | undefined,
    });

    res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const project = await getProjectFullDetails(String(req.params.id));
    res.json({
      success: true,
      data: project,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProjectObjectives(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const [existing] = await db
      .select()
      .from(projectObjectives)
      .where(eq(projectObjectives.projectId, projectId))
      .limit(1);

    if (!existing) {
      throw new AppError('Project objectives record not found.', 404);
    }

    const [updated] = await db
      .update(projectObjectives)
      .set({
        ...req.body,
        updatedBy: req.user!.id,
        updatedAt: new Date(),
      })
      .where(eq(projectObjectives.projectId, projectId))
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'PROJECT_OBJECTIVES_UPDATED',
      entityType: 'PROJECT_OBJECTIVES',
      entityId: updated.id,
      projectId,
      previousValue: existing,
      newValue: updated,
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function addCollaboratingDepartment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const { departmentId, assignedResponsibility, leadOfficerId } = req.body;

    const [created] = await db
      .insert(projectCollaboratingDepartments)
      .values({
        projectId,
        departmentId,
        assignedResponsibility,
        leadOfficerId: leadOfficerId ?? null,
        clearanceStatus: 'PENDING',
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'SUPPORTING_DEPARTMENT_ASSIGNED',
      entityType: 'PROJECT_COLLABORATION',
      entityId: created.id,
      projectId,
      newValue: created,
    });

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function createProjectTask(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const { departmentId, title, description, assignedToId, dueDate, priority } = req.body;

    const [task] = await db
      .insert(projectTasks)
      .values({
        projectId,
        departmentId: departmentId ?? null,
        title,
        description: description ?? null,
        assignedToId: assignedToId ?? null,
        dueDate: dueDate ?? null,
        priority: priority || 'MEDIUM',
        status: 'OPEN',
      })
      .returning();

    res.status(201).json({
      success: true,
      data: task,
    });
  } catch (err) {
    next(err);
  }
}
