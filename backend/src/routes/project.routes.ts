import { Router } from 'express';
import { z } from 'zod';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProjectObjectives,
  addCollaboratingDepartment,
  createProjectTask,
} from '../controllers/project.controller';
import {
  reviewWorkflowStage,
  updateMilestoneProgress,
  updateCollaborationClearance,
} from '../controllers/workflow.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { createProjectSchema, projectObjectiveSchema } from '../validators/project.validator';

const router = Router();

const stageDecisionSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED', 'REVISION_REQUIRED']),
  remarks: z.string().min(3, 'Review remarks are required'),
  approvalReference: z.string().optional(),
});

const milestoneUpdateSchema = z.object({
  progressPercent: z.number().int().min(0).max(100).optional(),
  status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'DELAYED', 'COMPLETED']).optional(),
  actualDate: z.string().optional().nullable(),
  dependenciesText: z.string().optional(),
});

const collaborationSchema = z.object({
  departmentId: z.string().uuid(),
  assignedResponsibility: z.string().min(3),
  leadOfficerId: z.string().uuid().optional().nullable(),
});

router.use(authenticate);

router.get('/', getProjects);
router.post('/', requirePermission('project:create'), validateBody(createProjectSchema), createProject);
router.get('/:id', getProjectById);

router.put(
  '/:id/objectives',
  requirePermission('project:edit'),
  validateBody(projectObjectiveSchema),
  updateProjectObjectives
);

router.post(
  '/:id/collaborations',
  requirePermission('project:edit'),
  validateBody(collaborationSchema),
  addCollaboratingDepartment
);

router.patch(
  '/:id/collaborations/:collabId',
  validateBody(
    z.object({
      clearanceStatus: z.enum(['PENDING', 'IN_REVIEW', 'CLEARED', 'BLOCKED']),
      remarks: z.string().optional(),
    })
  ),
  updateCollaborationClearance
);

router.post(
  '/:id/tasks',
  requirePermission('project:edit'),
  validateBody(
    z.object({
      departmentId: z.string().uuid().optional().nullable(),
      title: z.string().min(3),
      description: z.string().optional(),
      assignedToId: z.string().uuid().optional().nullable(),
      dueDate: z.string().optional().nullable(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
    })
  ),
  createProjectTask
);

router.post(
  '/:id/workflow/:stageId/review',
  validateBody(stageDecisionSchema),
  reviewWorkflowStage
);

router.patch(
  '/:id/milestones/:milestoneId',
  requirePermission('project:edit'),
  validateBody(milestoneUpdateSchema),
  updateMilestoneProgress
);

export default router;
