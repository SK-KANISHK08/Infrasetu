import { Router } from 'express';
import { z } from 'zod';
import {
  submitFieldInspection,
  getProjectFieldInspections,
} from '../controllers/fieldSurvey.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

router.use(authenticate);

router.get('/projects/:projectId', getProjectFieldInspections);

router.post(
  '/projects/:projectId',
  requirePermission('field:submit'),
  validateBody(
    z.object({
      parcelId: z.string().uuid().optional().nullable(),
      gpsLatitude: z.number().min(-90).max(90),
      gpsLongitude: z.number().min(-180).max(180),
      gpsAccuracyMeters: z.number().positive().default(5),
      capturedAt: z.string().optional(),
      syncOrigin: z.enum(['MOBILE_WEB_APP', 'OFFLINE_SYNC']).optional(),
      inspectionChecklist: z.record(z.any()).optional(),
      fieldRemarks: z.string().optional(),
      photoPaths: z.array(z.string()).optional(),
    })
  ),
  submitFieldInspection
);

export default router;
