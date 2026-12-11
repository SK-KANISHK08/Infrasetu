import { Request, Response, NextFunction } from 'express';
import { generateInfrastructureRoute } from '../services/routing.service';
import {
  saveAlignmentAndComputeImpact,
  getProjectAlignmentsWithGeoJson,
} from '../services/spatial.service';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function previewRoute(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { geometryKind, waypoints, useRoadNetworkRouter } = req.body;
    const result = await generateInfrastructureRoute({
      geometryKind,
      waypoints,
      useRoadNetworkRouter,
    });

    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createAlignmentWithImpact(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const { name, geometryKind, routingSource, rowWidthMeters, geometry, designParameters } =
      req.body;

    const result = await saveAlignmentAndComputeImpact({
      projectId,
      name,
      geometryKind,
      routingSource: routingSource || 'ENGINEER_DEFINED',
      rowWidthMeters: Number(rowWidthMeters ?? 0),
      geometry,
      designParameters,
      userId: req.user!.id,
    });

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'ALIGNMENT_CREATED_AND_INTERSECTED',
      entityType: 'ALIGNMENT',
      entityId: result.alignment.id,
      projectId,
      newValue: {
        name,
        geometryKind,
        rowWidthMeters,
        lengthMeters: result.alignment.calculatedLengthMeters,
        affectedParcelsCount: result.parcelImpactSummary.totalAffectedParcels,
      },
      reason: 'Saved alignment geometry and ran PostGIS parcel intersection',
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectAlignments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const projectId = String(req.params.projectId);
    const data = await getProjectAlignmentsWithGeoJson(projectId);

    res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (err) {
    next(err);
  }
}