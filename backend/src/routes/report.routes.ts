import { Router } from 'express';
import {
  downloadProjectPdfReport,
  downloadAffectedParcelsCsv,
} from '../controllers/report.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';

const router = Router();

router.use(authenticate);

router.get('/projects/:projectId/pdf', requirePermission('report:export'), downloadProjectPdfReport);
router.get('/projects/:projectId/parcels-csv', requirePermission('report:export'), downloadAffectedParcelsCsv);

export default router;
