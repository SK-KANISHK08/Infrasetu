import { Router } from 'express';
import { z } from 'zod';
import {
  getProjectFinancialSummary,
  createBudgetAllocation,
  recordParcelCompensation,
  recordContractorPayment,
} from '../controllers/finance.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';

const router = Router();

router.use(authenticate);

router.get('/projects/:projectId', getProjectFinancialSummary);

router.post(
  '/projects/:projectId/budgets',
  requirePermission('finance:manage'),
  validateBody(
    z.object({
      departmentId: z.string().uuid(),
      financialYear: z.string().min(4),
      budgetHead: z.string().min(2),
      fundingSource: z.string().min(2),
      approvedBudgetInr: z.number().positive(),
      fundsReleasedInr: z.number().min(0).optional(),
      expenditureIncurredInr: z.number().min(0).optional(),
      sanctionReference: z.string().optional(),
      sanctionDate: z.string().optional(),
      isDemoRecord: z.boolean().optional(),
    })
  ),
  createBudgetAllocation
);

router.post(
  '/projects/:projectId/compensation',
  requirePermission('finance:manage'),
  validateBody(
    z.object({
      parcelId: z.string().uuid(),
      claimantOwnerId: z.string().uuid().optional().nullable(),
      valuationRuleReference: z.string().min(3),
      valuationRuleEffectiveDate: z.string().optional(),
      sanctionedAmountInr: z.number().min(0),
      disbursedAmountInr: z.number().min(0).optional(),
      disbursementStatus: z
        .enum(['PENDING_VALUATION', 'SANCTIONED', 'PARTIALLY_DISBURSED', 'DISBURSED', 'HELD_DISPUTE'])
        .optional(),
      paymentReference: z.string().optional(),
      disbursedDate: z.string().optional(),
      isDemoRecord: z.boolean().optional(),
    })
  ),
  recordParcelCompensation
);

router.post(
  '/projects/:projectId/contractor-payments',
  requirePermission('finance:manage'),
  validateBody(
    z.object({
      contractorName: z.string().min(2),
      milestoneDescription: z.string().min(3),
      billAmountInr: z.number().positive(),
      paidAmountInr: z.number().min(0).optional(),
      paymentStatus: z.enum(['PENDING', 'VERIFIED', 'PAID', 'ON_HOLD']).optional(),
      paymentReference: z.string().optional(),
      paymentDate: z.string().optional(),
    })
  ),
  recordContractorPayment
);

export default router;
