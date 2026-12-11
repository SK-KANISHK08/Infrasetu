import { Router } from 'express';
import { z } from 'zod';
import {
  previewRoute,
  createAlignmentWithImpact,
  getProjectAlignments,
} from '../controllers/alignment.controller';
import {
  getParcelsGeoJson,
  getParcelDetailsAndOwners,
  getProjectAffectedParcels,
} from '../controllers/parcel.controller';
import {
  uploadCadastralDataset,
  listDatasets,
  getProjectEnvironmentalAlerts,
} from '../controllers/gis.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requirePermission } from '../middleware/rbac.middleware';
import { validateBody } from '../middleware/validate.middleware';
import { uploadGisMiddleware } from '../middleware/upload.middleware';

const router = Router();

router.use(authenticate);

// Route calculation (OSRM for Roads / Engineer-Defined for Rail, Metro, Canal, Power)
router.post(
  '/route/preview',
  validateBody(
    z.object({
      geometryKind: z.string(),
      waypoints: z.array(z.object({ lat: z.number(), lng: z.number() })).min(2),
      useRoadNetworkRouter: z.boolean().optional(),
    })
  ),
  previewRoute
);

// Alignments & PostGIS Parcel Intersection Engine
router.get('/projects/:projectId/alignments', getProjectAlignments);
router.post(
  '/projects/:projectId/alignments',
  requirePermission('alignment:edit'),
  validateBody(
    z.object({
      name: z.string().min(2),
      geometryKind: z.string(),
      routingSource: z.string().optional(),
      rowWidthMeters: z.number().min(0).max(500).default(0),
      geometry: z.any(),
      designParameters: z.record(z.any()).optional(),
    })
  ),
  createAlignmentWithImpact
);

// Cadastral Parcels & Affected Parcels
router.get('/parcels', getParcelsGeoJson);
router.get('/parcels/:parcelId', getParcelDetailsAndOwners);
router.get('/projects/:projectId/affected-parcels', getProjectAffectedParcels);

// GIS Dataset Imports & Environmental Screening
router.get('/datasets', listDatasets);
router.post(
  '/datasets/import',
  requirePermission('gis:import'),
  uploadGisMiddleware.single('gisFile'),
  uploadCadastralDataset
);
router.get('/projects/:projectId/environmental-screening', getProjectEnvironmentalAlerts);

export default router;
