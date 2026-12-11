import { Router } from 'express';
import { z } from 'zod';
import {
  initializeAcquisitionForProject,
  getProjectLandAcquisition,
  advanceAcquisitionStage,
  createLegalCaseOrFlag,
} from '../controllers/acquisition.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

router.use(authenticate);

router.get('/projects/:projectId', getProjectLandAcquisition);

router.post(
  '/projects/:projectId/initiate',
  requirePermission('acquisition:manage'),
  validateBody(
    z.object({
      requestingDepartmentId: z.string().uuid(),
      statutoryActReference: z.string().optional(),
    })
  ),
  initializeAcquisitionForProject
);

router.patch(
  '/records/:recordId/stage',
  requirePermission('acquisition:manage'),
  validateBody(
    z.object({
      targetStageNumber: z.number().int().min(1).max(16),
      ownershipVerificationStatus: z.enum(['PENDING', 'VERIFIED', 'DISPUTED']).optional(),
      encumbranceStatus: z.enum(['PENDING_CHECK', 'CLEAR', 'ENCUMBERED']).optional(),
      notificationReference: z.string().optional(),
      notificationDate: z.string().optional(),
      awardReference: z.string().optional(),
      possessionStatus: z.enum(['NOT_TAKEN', 'POSSESSION_TAKEN', 'HANDED_OVER']).optional(),
      remarks: z.string().optional(),
    })
  ),
  advanceAcquisitionStage
);

router.post(
  '/projects/:projectId/legal-cases',
  requirePermission('legal:review'),
  validateBody(
    z.object({
      parcelId: z.string().uuid().optional().nullable(),
      caseNumber: z.string().min(3),
      courtOrForum: z.string().min(3),
      issueCategory: z.string().min(3),
      hasStayOrder: z.boolean().default(false),
      nextHearingDate: z.string().optional().nullable(),
      legalRemarks: z.string().optional(),
    })
  ),
  createLegalCaseOrFlag
);

export default router;
