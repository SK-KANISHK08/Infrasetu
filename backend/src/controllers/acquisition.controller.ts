import { Request, Response, NextFunction } from 'express';
import { eq, and } from 'drizzle-orm';
import { db } from '../config/db';
import {
  landAcquisitionRecords,
  affectedParcels,
  parcels,
  legalCases,
  legalFlags,
} from '../db/schema';
import { AppError } from '../middleware/error.middleware';
import { recordAuditLog } from '../middleware/audit.middleware';

export const LAND_ACQUISITION_16_STAGES: Record<number, string> = {
  1: 'Land requirement initiated',
  2: 'Cadastral parcel identified',
  3: 'Joint survey requested',
  4: 'Joint survey completed',
  5: 'Ownership verification',
  6: 'Encumbrance check',
  7: 'Legal review',
  8: 'Preliminary acquisition notice',
  9: 'Public notice / claims & objections',
  10: 'Objection hearing & resolution',
  11: 'Land valuation assessment',
  12: 'Compensation approval',
  13: 'Compensation disbursement',
  14: 'Land possession transfer',
  15: 'Land record mutation',
  16: 'Land handed over for project execution',
};

export async function initializeAcquisitionForProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const { requestingDepartmentId, statutoryActReference } = req.body;

    const affected = await db
      .select()
      .from(affectedParcels)
      .where(eq(affectedParcels.projectId, projectId));

    if (affected.length === 0) {
      throw new AppError(
        'No affected parcels found for this project. Save an alignment and run parcel intersection first.',
        400
      );
    }

    const existingRecords = await db
      .select()
      .from(landAcquisitionRecords)
      .where(eq(landAcquisitionRecords.projectId, projectId));

    const existingParcelIds = new Set(existingRecords.map((r) => r.parcelId));
    const newlyCreated = [];

    for (const ap of affected) {
      if (existingParcelIds.has(ap.parcelId)) continue;

      const [created] = await db
        .insert(landAcquisitionRecords)
        .values({
          projectId,
          parcelId: ap.parcelId,
          requestingDepartmentId,
          currentStageNumber: 2,
          currentStageName: LAND_ACQUISITION_16_STAGES[2],
          ownershipVerificationStatus: 'PENDING',
          encumbranceStatus: 'PENDING_CHECK',
          litigationStatus: 'NONE',
          statutoryActReference: statutoryActReference || 'RFCTLARR Act, 2013 / State Highways Act',
          assignedLaOfficerId: req.user!.id,
        })
        .returning();

      newlyCreated.push(created);
    }

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'LAND_ACQUISITION_INITIATED',
      entityType: 'LAND_ACQUISITION',
      projectId,
      newValue: { initiatedCount: newlyCreated.length, statutoryActReference },
    });

    res.status(201).json({
      success: true,
      initiatedCount: newlyCreated.length,
      data: newlyCreated,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectLandAcquisition(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);

    const records = await db
      .select({
        record: landAcquisitionRecords,
        parcelCode: parcels.parcelCode,
        revenueVillage: parcels.revenueVillage,
        surveyNumber: parcels.surveyNumber,
        subdivisionNumber: parcels.subdivisionNumber,
        pattaNumber: parcels.pattaNumber,
        landClassification: parcels.landClassification,
        dataRecordType: parcels.dataRecordType,
      })
      .from(landAcquisitionRecords)
      .innerJoin(parcels, eq(landAcquisitionRecords.parcelId, parcels.id))
      .where(eq(landAcquisitionRecords.projectId, projectId));

    const cases = await db
      .select()
      .from(legalCases)
      .where(eq(legalCases.projectId, projectId));

    const flags = await db
      .select()
      .from(legalFlags)
      .where(eq(legalFlags.projectId, projectId));

    res.json({
      success: true,
      stagesReference: LAND_ACQUISITION_16_STAGES,
      data: {
        records: records.map((r) => ({
          ...r.record,
          parcelCode: r.parcelCode,
          revenueVillage: r.revenueVillage,
          surveyNumber: r.surveyNumber,
          subdivisionNumber: r.subdivisionNumber,
          pattaNumber: r.pattaNumber,
          landClassification: r.landClassification,
          dataRecordType: r.dataRecordType,
        })),
        legalCases: cases,
        legalFlags: flags,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function advanceAcquisitionStage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const recordId = String(req.params.recordId);
    const {
      targetStageNumber,
      ownershipVerificationStatus,
      encumbranceStatus,
      notificationReference,
      notificationDate,
      awardReference,
      possessionStatus,
      remarks,
    } = req.body;

    const [existing] = await db
      .select()
      .from(landAcquisitionRecords)
      .where(eq(landAcquisitionRecords.id, recordId))
      .limit(1);

    if (!existing) {
      throw new AppError('Land acquisition record not found.', 404);
    }

    // Check if an active court stay order blocks possession transfer (Stage >= 14)
    if (targetStageNumber >= 14) {
      const activeStay = await db
        .select()
        .from(legalCases)
        .where(
          and(
            eq(legalCases.parcelId, existing.parcelId),
            eq(legalCases.hasStayOrder, true),
            eq(legalCases.status, 'STAY_GRANTED')
          )
        );

      if (activeStay.length > 0) {
        throw new AppError(
          `Blocked by active Court Stay Order (${activeStay[0].caseNumber}). Resolve legal restriction before possession transfer.`,
          409
        );
      }
    }

    const stageNum = Number(targetStageNumber ?? existing.currentStageNumber);
    const stageName = LAND_ACQUISITION_16_STAGES[stageNum] ?? existing.currentStageName;

    const [updated] = await db
      .update(landAcquisitionRecords)
      .set({
        currentStageNumber: stageNum,
        currentStageName: stageName,
        ownershipVerificationStatus:
          ownershipVerificationStatus ?? existing.ownershipVerificationStatus,
        encumbranceStatus: encumbranceStatus ?? existing.encumbranceStatus,
        notificationReference: notificationReference ?? existing.notificationReference,
        notificationDate: notificationDate ?? existing.notificationDate,
        awardReference: awardReference ?? existing.awardReference,
        possessionStatus:
          possessionStatus ?? (stageNum >= 14 ? 'POSSESSION_TAKEN' : existing.possessionStatus),
        remarks: remarks ?? existing.remarks,
        updatedAt: new Date(),
      })
      .where(eq(landAcquisitionRecords.id, recordId))
      .returning();

    // Update affected_parcels map color when acquired/handed over (GREEN) or under notice (AMBER)
    const newColor = stageNum >= 14 ? 'GREEN' : stageNum >= 8 ? 'AMBER' : 'RED';
    const newAcqStatus =
      stageNum === 16 ? 'HANDED_OVER' : stageNum >= 13 ? 'ACQUIRED' : 'UNDER_ACQUISITION';

    await db
      .update(affectedParcels)
      .set({
        visualStatusColor: newColor,
        acquisitionStatus: newAcqStatus,
      })
      .where(
        and(
          eq(affectedParcels.projectId, existing.projectId),
          eq(affectedParcels.parcelId, existing.parcelId)
        )
      );

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'LAND_ACQUISITION_STAGE_UPDATED',
      entityType: 'LAND_ACQUISITION',
      entityId: recordId,
      projectId: existing.projectId,
      previousValue: { stage: existing.currentStageNumber, name: existing.currentStageName },
      newValue: { stage: stageNum, name: stageName, notificationReference, awardReference },
      reason: remarks,
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function createLegalCaseOrFlag(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const {
      parcelId,
      caseNumber,
      courtOrForum,
      issueCategory,
      hasStayOrder,
      nextHearingDate,
      legalRemarks,
    } = req.body;

    const [createdCase] = await db
      .insert(legalCases)
      .values({
        projectId,
        parcelId: parcelId ?? null,
        caseNumber,
        courtOrForum,
        issueCategory,
        hasStayOrder: Boolean(hasStayOrder),
        nextHearingDate: nextHearingDate ?? null,
        status: hasStayOrder ? 'STAY_GRANTED' : 'OPEN',
        legalRemarks: legalRemarks ?? null,
        assignedLegalOfficerId: req.user!.id,
      })
      .returning();

    if (parcelId) {
      await db.insert(legalFlags).values({
        projectId,
        parcelId,
        flagType: hasStayOrder ? 'COURT_STAY_ORDER' : 'LITIGATION_DISPUTE',
        description: `${caseNumber} (${courtOrForum}): ${issueCategory}`,
        severity: hasStayOrder ? 'CRITICAL' : 'HIGH',
        isResolved: false,
      });

      // Turn affected parcel PURPLE on GIS map to indicate legal restriction
      await db
        .update(affectedParcels)
        .set({ visualStatusColor: 'PURPLE' })
        .where(
          and(
            eq(affectedParcels.projectId, projectId),
            eq(affectedParcels.parcelId, parcelId)
          )
        );
    }

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'LEGAL_CASE_LOGGED',
      entityType: 'LEGAL_CASE',
      entityId: createdCase.id,
      projectId,
      newValue: createdCase,
      reason: legalRemarks,
    });

    res.status(201).json({
      success: true,
      data: createdCase,
    });
  } catch (err) {
    next(err);
  }
}
