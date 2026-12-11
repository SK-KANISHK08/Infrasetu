import { Router } from 'express';
import { z } from 'zod';
import {
  listDepartments,
  getDepartmentByCodeOrId,
  createConfigurableDepartment,
  listTechnicalStandards,
  upsertTechnicalStandard,
} from '../controllers/department.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

const createDepartmentSchema = z.object({
  code: z.string().min(2).max(50),
  name: z.string().min(3).max(150),
  tamilName: z.string().optional(),
  shortName: z.string().min(2).max(50),
  overview: z.string().min(10),
  mainObjective: z.string().min(10),
  displayOrder: z.number().int().optional(),
  categories: z
    .array(
      z.object({
        code: z.string().min(2),
        name: z.string().min(3),
        defaultGeometryType: z.string().default('POLYGON'),
        description: z.string().optional(),
      })
    )
    .optional(),
  technicalFieldsSchema: z.array(z.any()).optional(),
  workflowStagesTemplate: z.array(z.any()).optional(),
  milestonesTemplate: z.array(z.string()).optional(),
  objectiveTemplate: z.record(z.string()).optional(),
  enabledGisLayers: z.array(z.string()).optional(),
  sidebarModules: z.array(z.string()).optional(),
  reportTemplates: z.array(z.string()).optional(),
});

const standardSchema = z.object({
  departmentId: z.string().uuid().optional().nullable(),
  ruleName: z.string().min(3),
  issuingAuthority: z.string().min(3),
  sourceUrlOrReference: z.string().min(3),
  versionOrNotificationNo: z.string().optional(),
  effectiveDate: z.string().optional(),
  jurisdiction: z.string().optional(),
  ruleParameters: z.record(z.any()).optional(),
  verificationStatus: z.enum(['VERIFIED', 'UNVERIFIED', 'NEEDS_REVIEW']).optional(),
});

router.use(authenticate);

router.get('/', listDepartments);
router.get('/standards', listTechnicalStandards);
router.post('/standards', requirePermission('admin:configure'), validateBody(standardSchema), upsertTechnicalStandard);
router.get('/:idOrCode', getDepartmentByCodeOrId);
router.post('/', requirePermission('admin:configure'), validateBody(createDepartmentSchema), createConfigurableDepartment);

export default router;
