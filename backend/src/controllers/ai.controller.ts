import { Request, Response, NextFunction } from 'express';
import { eq, desc } from 'drizzle-orm';
import { runResponsibleProjectAdvisory } from '../services/ai.service';
import { db } from '../config/db';
import { aiAnalysisLogs, projectDocuments } from '../db/schema';
import { recordAuditLog } from '../middleware/audit.middleware';
import { AppError } from '../middleware/error.middleware';

export async function generateProjectAiAdvisory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const { analysisType } = req.body;

    const advisory = await runResponsibleProjectAdvisory({
      projectId,
      analysisType: analysisType || 'ALIGNMENT_RISK',
      requestedByUserId: req.user!.id,
    });

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'AI_ADVISORY_GENERATED',
      entityType: 'AI_ANALYSIS_LOG',
      entityId: advisory.id,
      projectId,
      newValue: {
        analysisType: advisory.analysisType,
        humanReviewStatus: advisory.humanReviewStatus,
      },
    });

    res.status(201).json({
      success: true,
      data: advisory,
    });
  } catch (err) {
    next(err);
  }
}

export async function listProjectAiAdvisories(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const logs = await db
      .select()
      .from(aiAnalysisLogs)
      .where(eq(aiAnalysisLogs.projectId, projectId))
      .orderBy(desc(aiAnalysisLogs.createdAt));

    res.json({
      success: true,
      data: logs,
    });
  } catch (err) {
    next(err);
  }
}

export async function reviewAiAdvisory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const logId = String(req.params.logId);
    const { humanReviewStatus } = req.body;

    const [updated] = await db
      .update(aiAnalysisLogs)
      .set({ humanReviewStatus })
      .where(eq(aiAnalysisLogs.id, logId))
      .returning();

    if (!updated) {
      throw new AppError('AI advisory log not found.', 404);
    }

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'AI_ADVISORY_HUMAN_REVIEWED',
      entityType: 'AI_ANALYSIS_LOG',
      entityId: logId,
      projectId: updated.projectId,
      newValue: { humanReviewStatus },
    });

    res.json({
      success: true,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}

export async function uploadProjectDocument(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError('Please attach a PDF or image document.', 400);
    }

    const projectId = String(req.params.projectId);
    const { documentCategory, title, parcelId, languageDetected } = req.body;

    const [doc] = await db
      .insert(projectDocuments)
      .values({
        projectId,
        parcelId: parcelId || null,
        documentCategory: documentCategory || 'GENERAL_RECORD',
        title: title || req.file.originalname,
        fileName: req.file.originalname,
        filePath: req.file.path,
        mimeType: req.file.mimetype,
        fileSizeBytes: String(req.file.size),
        languageDetected: languageDetected || 'ENGLISH_TAMIL',
        aiExtractedText:
          'OCR extraction queued / awaiting officer verification against uploaded source document.',
        aiStructuredFields: {
          verificationNotice: 'AI-extracted fields must be confirmed by an authorized Revenue/Project Officer.',
        },
        verificationStatus: 'UNVERIFIED',
        uploadedBy: req.user!.id,
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'PROJECT_DOCUMENT_UPLOADED',
      entityType: 'PROJECT_DOCUMENT',
      entityId: doc.id,
      projectId,
      newValue: { title: doc.title, category: doc.documentCategory },
    });

    res.status(201).json({
      success: true,
      data: doc,
    });
  } catch (err) {
    next(err);
  }
}

export async function listProjectDocuments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const docs = await db
      .select()
      .from(projectDocuments)
      .where(eq(projectDocuments.projectId, projectId))
      .orderBy(desc(projectDocuments.createdAt));

    res.json({
      success: true,
      data: docs,
    });
  } catch (err) {
    next(err);
  }
}
