import { Router } from 'express';
import { z } from 'zod';
import {
  generateProjectAiAdvisory,
  listProjectAiAdvisories,
  reviewAiAdvisory,
  uploadProjectDocument,
  listProjectDocuments,
} from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { uploadDocumentMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(authenticate);

router.get('/projects/:projectId/advisories', listProjectAiAdvisories);
router.post(
  '/projects/:projectId/advisories',
  validateBody(
    z.object({
      analysisType: z.enum([
        'ALIGNMENT_RISK',
        'DELAY_AND_COST_RISK',
        'LAND_ACQUISITION_BOTTLENECK',
      ]),
    })
  ),
  generateProjectAiAdvisory
);

router.patch(
  '/advisories/:logId/review',
  validateBody(
    z.object({
      humanReviewStatus: z.enum([
        'ACCEPTED_BY_OFFICER',
        'MODIFIED_BY_OFFICER',
        'REJECTED_BY_OFFICER',
      ]),
    })
  ),
  reviewAiAdvisory
);

router.get('/projects/:projectId/documents', listProjectDocuments);
router.post(
  '/projects/:projectId/documents',
  uploadDocumentMiddleware.single('documentFile'),
  uploadProjectDocument
);

export default router;
