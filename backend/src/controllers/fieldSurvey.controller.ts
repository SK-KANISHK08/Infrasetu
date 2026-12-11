import { Request, Response, NextFunction } from 'express';
import { eq, desc } from 'drizzle-orm';
import { db } from '../config/db';
import { fieldSurveys, users } from '../db/schema';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function submitFieldInspection(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const {
      parcelId,
      gpsLatitude,
      gpsLongitude,
      gpsAccuracyMeters,
      capturedAt,
      syncOrigin,
      inspectionChecklist,
      fieldRemarks,
      photoPaths,
    } = req.body;

    const [created] = await db
      .insert(fieldSurveys)
      .values({
        projectId,
        parcelId: parcelId ?? null,
        surveyorId: req.user!.id,
        gpsLatitude: String(gpsLatitude),
        gpsLongitude: String(gpsLongitude),
        gpsAccuracyMeters: String(gpsAccuracyMeters ?? 5.0),
        capturedAt: capturedAt ? new Date(capturedAt) : new Date(),
        syncOrigin: syncOrigin || 'MOBILE_WEB_APP',
        inspectionChecklist: inspectionChecklist ?? {},
        fieldRemarks: fieldRemarks ?? null,
        photoPaths: Array.isArray(photoPaths) ? photoPaths : [],
        disclaimerNote:
          'Field GPS reading for inspection reference only; not an official cadastral boundary survey.',
        reviewStatus: 'SUBMITTED',
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'FIELD_SURVEY_SUBMITTED',
      entityType: 'FIELD_SURVEY',
      entityId: created.id,
      projectId,
      newValue: {
        gpsLatitude,
        gpsLongitude,
        gpsAccuracyMeters,
        syncOrigin: created.syncOrigin,
      },
    });

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectFieldInspections(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);

    const rows = await db
      .select({
        survey: fieldSurveys,
        surveyorName: users.fullName,
        surveyorDesignation: users.designation,
      })
      .from(fieldSurveys)
      .innerJoin(users, eq(fieldSurveys.surveyorId, users.id))
      .where(eq(fieldSurveys.projectId, projectId))
      .orderBy(desc(fieldSurveys.capturedAt));

    res.json({
      success: true,
      count: rows.length,
      data: rows.map((r) => ({
        ...r.survey,
        surveyorName: r.surveyorName,
        surveyorDesignation: r.surveyorDesignation,
      })),
    });
  } catch (err) {
    next(err);
  }
}
