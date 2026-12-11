import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { importCadastralGeoDataset } from '../services/gisImport.service';
import { db } from '../config/db';
import { datasets, environmentalAssessments } from '../db/schema';
import { AppError } from '../middleware/error.middleware';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function uploadCadastralDataset(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.file) {
      throw new AppError('Please upload a .geojson, .json, or Shapefile .zip file.', 400);
    }

    const { datasetName, sourceReference, sourceType, defaultDistrict, defaultTaluk, defaultVillage } =
      req.body;

    const result = await importCadastralGeoDataset({
      filePath: req.file.path,
      originalName: req.file.originalname,
      datasetName: datasetName || req.file.originalname,
      sourceReference: sourceReference || 'Officer Uploaded GIS Dataset',
      sourceType: sourceType || 'USER_UPLOADED',
      defaultDistrict: defaultDistrict || 'Thiruvallur',
      defaultTaluk: defaultTaluk || 'Gummidipoondi',
      defaultVillage: defaultVillage || 'Kavaraipettai',
      userId: req.user!.id,
    });

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'GIS_DATASET_IMPORTED',
      entityType: 'DATASET',
      entityId: result.dataset.id,
      newValue: {
        datasetName: result.dataset.name,
        importedParcelsCount: result.importedParcelsCount,
        sourceType: result.dataset.sourceType,
      },
      sourceReference: result.dataset.sourceReference,
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function listDatasets(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rows = await db.select().from(datasets);
    res.json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectEnvironmentalAlerts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const alerts = await db
      .select()
      .from(environmentalAssessments)
      .where(eq(environmentalAssessments.projectId, projectId));

    res.json({
      success: true,
      disclaimer:
        'Preliminary GIS constraint screening only. Does not constitute statutory environmental or forest clearance.',
      data: alerts,
    });
  } catch (err) {
    next(err);
  }
}