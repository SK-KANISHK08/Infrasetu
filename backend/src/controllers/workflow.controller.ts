import { Request, Response, NextFunction } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../config/db';
import {
  projectWorkflowStages,
  projectMilestones,
  projects,
  projectCollaboratingDepartments,
} from '../db/schema';
import { AppError } from '../middleware/error.middleware';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function reviewWorkflowStage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const stageId = String(req.params.stageId);
    const { decision, remarks, approvalReference } = req.body;

    const [stage] = await db
      .select()
      .from(projectWorkflowStages)
      .where(
        and(
          eq(projectWorkflowStages.id, stageId),
          eq(projectWorkflowStages.projectId, projectId)
        )
      )
      .limit(1);

    if (!stage) {
      throw new AppError('Workflow stage not found for this project.', 404);
    }

    // Enforce that only the designated role or Super Admin can approve this stage
    if (
      req.user!.roleCode !== 'SUPER_ADMIN' &&
      req.user!.roleCode !== stage.requiredRoleCode
    ) {
      throw new AppError(
        `Stage "${stage.stageName}" requires role ${stage.requiredRoleCode}. Your role is ${req.user!.roleCode}.`,
        403
      );
    }

    const [updatedStage] = await db
      .update(projectWorkflowStages)
      .set({
        status: decision,
        assignedOfficerId: req.user!.id,
        reviewDate: new Date(),
        remarks: remarks ?? null,
        approvalReference: approvalReference ?? null,
      })
      .where(eq(projectWorkflowStages.id, stageId))
      .returning();

    // If APPROVED, automatically unlock the next stage or mark project APPROVED
    if (decision === 'APPROVED') {
      const nextStages = await db
        .select()
        .from(projectWorkflowStages)
        .where(
          and(
            eq(projectWorkflowStages.projectId, projectId),
            eq(projectWorkflowStages.stageOrder, stage.stageOrder + 1)
          )
        );

      if (nextStages.length > 0) {
        await db
          .update(projectWorkflowStages)
          .set({ status: 'IN_PROGRESS', submissionDate: new Date() })
          .where(eq(projectWorkflowStages.id, nextStages[0].id));
      } else {
        await db
          .update(projects)
          .set({ status: 'APPROVED', updatedAt: new Date() })
          .where(eq(projects.id, projectId));
      }
    }

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: `WORKFLOW_STAGE_${decision}`,
      entityType: 'WORKFLOW_STAGE',
      entityId: stage.id,
      projectId,
      previousValue: { status: stage.status },
      newValue: { status: decision, approvalReference, remarks },
      reason: remarks,
      sourceReference: approvalReference,
    });

    res.json({
      success: true,
      data: updatedStage,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateMilestoneProgress(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const milestoneId = String(req.params.milestoneId);
    const { progressPercent, status, actualDate, dependenciesText } = req.body;

    const [existing] = await db
      .select()
      .from(projectMilestones)
      .where(
        and(
          eq(projectMilestones.id, milestoneId),
          eq(projectMilestones.projectId, projectId)
        )
      )
      .limit(1);

    if (!existing) {
      throw new AppError('Milestone not found.', 404);
    }

    const computedStatus =
      status ??
      (progressPercent === 100
        ? 'COMPLETED'
        : progressPercent > 0
        ? 'IN_PROGRESS'
        : existing.status);

    const [updated] = await db
      .update(projectMilestones)
      .set({
        progressPercent: progressPercent ?? existing.progressPercent,
        status: computedStatus,
        actualDate: actualDate ?? existing.actualDate,
        dependenciesText: dependenciesText ?? existing.dependenciesText,
        responsibleOfficerId: req.user!.id,
        updatedAt: new Date(),
      })
      .where(eq(projectMilestones.id, milestoneId))
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'MILESTONE_UPDATED',
      entityType: 'PROJECT_MILESTONE',
      entityId: milestoneId,
      projectId,
      previousValue: { progressPercent: existing.progressPercent, status: existing.status },
      newValue: { progressPercent: updated.progressPercent, status: updated.status },
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateCollaborationClearance(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.id);
    const collabId = String(req.params.collabId);
    const { clearanceStatus, remarks } = req.body;

    const [updated] = await db
      .update(projectCollaboratingDepartments)
      .set({
        clearanceStatus,
        remarks: remarks ?? null,
        leadOfficerId: req.user!.id,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(projectCollaboratingDepartments.id, collabId),
          eq(projectCollaboratingDepartments.projectId, projectId)
        )
      )
      .returning();

    if (!updated) {
      throw new AppError('Department collaboration record not found.', 404);
    }

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'INTERDEPARTMENT_CLEARANCE_UPDATED',
      entityType: 'PROJECT_COLLABORATION',
      entityId: collabId,
      projectId,
      newValue: { clearanceStatus, remarks },
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
