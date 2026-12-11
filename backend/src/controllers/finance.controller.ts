import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { db } from '../config/db';
import {
  financialRecords,
  compensationRecords,
  contractorPayments,
  parcels,
} from '../db/schema';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function getProjectFinancialSummary(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);

    const budgets = await db
      .select()
      .from(financialRecords)
      .where(eq(financialRecords.projectId, projectId));

    const compensations = await db
      .select({
        compensation: compensationRecords,
        parcelCode: parcels.parcelCode,
        surveyNumber: parcels.surveyNumber,
        revenueVillage: parcels.revenueVillage,
      })
      .from(compensationRecords)
      .innerJoin(parcels, eq(compensationRecords.parcelId, parcels.id))
      .where(eq(compensationRecords.projectId, projectId));

    const payments = await db
      .select()
      .from(contractorPayments)
      .where(eq(contractorPayments.projectId, projectId));

    const totals = {
      approvedBudgetInr: budgets.reduce((sum, b) => sum + Number(b.approvedBudgetInr), 0),
      fundsReleasedInr: budgets.reduce((sum, b) => sum + Number(b.fundsReleasedInr), 0),
      expenditureIncurredInr: budgets.reduce((sum, b) => sum + Number(b.expenditureIncurredInr), 0),
      compensationSanctionedInr: compensations.reduce(
        (sum, c) => sum + Number(c.compensation.sanctionedAmountInr),
        0
      ),
      compensationDisbursedInr: compensations.reduce(
        (sum, c) => sum + Number(c.compensation.disbursedAmountInr),
        0
      ),
      contractorBilledInr: payments.reduce((sum, p) => sum + Number(p.billAmountInr), 0),
      contractorPaidInr: payments.reduce((sum, p) => sum + Number(p.paidAmountInr), 0),
    };

    res.json({
      success: true,
      disclaimer:
        'Financial tracking workspace only. Does not execute live government treasury or bank transfers.',
      totals,
      data: {
        budgets,
        compensations: compensations.map((c) => ({
          ...c.compensation,
          parcelCode: c.parcelCode,
          surveyNumber: c.surveyNumber,
          revenueVillage: c.revenueVillage,
        })),
        contractorPayments: payments,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createBudgetAllocation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const {
      departmentId,
      financialYear,
      budgetHead,
      fundingSource,
      approvedBudgetInr,
      fundsReleasedInr,
      expenditureIncurredInr,
      sanctionReference,
      sanctionDate,
      isDemoRecord,
    } = req.body;

    const [created] = await db
      .insert(financialRecords)
      .values({
        projectId,
        departmentId,
        financialYear,
        budgetHead,
        fundingSource,
        approvedBudgetInr: String(approvedBudgetInr),
        fundsReleasedInr: String(fundsReleasedInr ?? 0),
        expenditureIncurredInr: String(expenditureIncurredInr ?? 0),
        sanctionReference: sanctionReference ?? null,
        sanctionDate: sanctionDate ?? null,
        approvalStatus: 'SANCTIONED',
        approvedByFinanceOfficerId: req.user!.id,
        isDemoRecord: isDemoRecord !== undefined ? Boolean(isDemoRecord) : true,
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'BUDGET_ALLOCATION_RECORDED',
      entityType: 'FINANCIAL_RECORD',
      entityId: created.id,
      projectId,
      newValue: created,
      sourceReference: sanctionReference,
    });

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function recordParcelCompensation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const {
      parcelId,
      claimantOwnerId,
      valuationRuleReference,
      valuationRuleEffectiveDate,
      sanctionedAmountInr,
      disbursedAmountInr,
      disbursementStatus,
      paymentReference,
      disbursedDate,
      isDemoRecord,
    } = req.body;

    const [created] = await db
      .insert(compensationRecords)
      .values({
        projectId,
        parcelId,
        claimantOwnerId: claimantOwnerId ?? null,
        valuationRuleReference,
        valuationRuleEffectiveDate: valuationRuleEffectiveDate ?? null,
        sanctionedAmountInr: String(sanctionedAmountInr),
        disbursedAmountInr: String(disbursedAmountInr ?? 0),
        disbursementStatus: disbursementStatus || 'SANCTIONED',
        paymentReference: paymentReference ?? null,
        disbursedDate: disbursedDate ?? null,
        approvedById: req.user!.id,
        isDemoRecord: isDemoRecord !== undefined ? Boolean(isDemoRecord) : true,
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'COMPENSATION_RECORD_SAVED',
      entityType: 'COMPENSATION_RECORD',
      entityId: created.id,
      projectId,
      newValue: created,
      sourceReference: valuationRuleReference,
    });

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function recordContractorPayment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const {
      contractorName,
      milestoneDescription,
      billAmountInr,
      paidAmountInr,
      paymentStatus,
      paymentReference,
      paymentDate,
    } = req.body;

    const [created] = await db
      .insert(contractorPayments)
      .values({
        projectId,
        contractorName,
        milestoneDescription,
        billAmountInr: String(billAmountInr),
        paidAmountInr: String(paidAmountInr ?? 0),
        paymentStatus: paymentStatus || 'VERIFIED',
        paymentReference: paymentReference ?? null,
        paymentDate: paymentDate ?? null,
        verifiedById: req.user!.id,
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'CONTRACTOR_PAYMENT_RECORDED',
      entityType: 'CONTRACTOR_PAYMENT',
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
