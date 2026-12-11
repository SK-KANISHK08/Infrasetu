import { eq, sql, and } from 'drizzle-orm';
import { db, pool } from '../config/db';
import {
  alignments,
  alignmentVersions,
  affectedParcels,
  environmentalAssessments,
} from '../db/schema';
import { computeAlignmentFootprint } from '../utils/crs.util';
import { AppError } from '../middleware/error.middleware';

export async function saveAlignmentAndComputeImpact(params: {
  projectId: string;
  name: string;
  geometryKind: string;
  routingSource: string;
  rowWidthMeters: number;
  geometry: any;
  designParameters?: Record<string, unknown>;
  userId: string;
}) {
  const {
    projectId,
    name,
    geometryKind,
    routingSource,
    rowWidthMeters,
    geometry,
    designParameters,
    userId,
  } = params;

  const { lengthMeters, footprintPolygon, footprintAreaSqm } = computeAlignmentFootprint(
    geometry,
    rowWidthMeters
  );

  const centerlineJson = JSON.stringify(geometry);
  const footprintJson = JSON.stringify(footprintPolygon);

  // 1. Store alignment in PostGIS
  const [createdAlignment] = await db
    .insert(alignments)
    .values({
      projectId,
      name,
      geometryKind,
      routingSource,
      rowWidthMeters: String(rowWidthMeters),
      calculatedLengthMeters: String(lengthMeters),
      calculatedFootprintSqm: String(footprintAreaSqm),
      calculationMethod: 'WGS84_GEODESIC_TURF_POSTGIS_GEOGRAPHY',
      centerlineGeom: sql`ST_SetSRID(ST_GeomFromGeoJSON(${centerlineJson}), 4326)`,
      footprintGeom: sql`ST_SetSRID(ST_GeomFromGeoJSON(${footprintJson}), 4326)`,
      designParameters: designParameters ?? {},
      isSelectedAlternative: true,
      approvalStatus: 'DRAFT',
      versionNumber: 1,
      createdBy: userId,
    })
    .returning();

  // 2. Save immutable version snapshot
  await db.insert(alignmentVersions).values({
    alignmentId: createdAlignment.id,
    versionNumber: 1,
    geojsonSnapshot: { centerline: geometry, footprint: footprintPolygon },
    rowWidthMeters: String(rowWidthMeters),
    changeReason: 'Initial alignment creation',
    changedBy: userId,
  });

  // 3. Run PostGIS Parcel Intersection Engine
  const impactResults = await runPostgisParcelIntersection(
    projectId,
    createdAlignment.id,
    footprintJson
  );

  // 4. Run Preliminary Environmental & Infrastructure Asset Screening
  const envAlerts = await runPreliminaryConstraintScreening(projectId, footprintJson);

  return {
    alignment: {
      ...createdAlignment,
      centerlineGeoJson: geometry,
      footprintGeoJson: footprintPolygon,
    },
    parcelImpactSummary: {
      totalAffectedParcels: impactResults.length,
      totalAffectedAreaSqm: Number(
        impactResults.reduce((acc, r) => acc + Number(r.affectedAreaSqm), 0).toFixed(2)
      ),
      parcels: impactResults,
    },
    preliminaryEnvironmentalScreening: envAlerts,
  };
}

export async function runPostgisParcelIntersection(
  projectId: string,
  alignmentId: string,
  footprintGeoJsonString: string
) {
  // Clear previous calculations for this alignment if re-run
  await db.delete(affectedParcels).where(eq(affectedParcels.alignmentId, alignmentId));

  const client = await pool.connect();
  try {
    const query = `
      WITH footprint AS (
        SELECT ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)) AS geom
      ),
      intersections AS (
        SELECT
          p.id AS parcel_id,
          p.parcel_code,
          p.district,
          p.taluk,
          p.revenue_village,
          p.survey_number,
          p.subdivision_number,
          p.patta_number,
          p.land_classification,
          p.verification_status,
          p.data_record_type,
          ROUND(ST_Area(p.geom::geography)::numeric, 2) AS geodesic_original_sqm,
          ST_Intersection(p.geom, f.geom) AS inter_geom,
          ST_Difference(p.geom, f.geom) AS rem_geom
        FROM parcels p
        CROSS JOIN footprint f
        WHERE ST_Intersects(p.geom, f.geom)
          AND NOT ST_IsEmpty(ST_Intersection(p.geom, f.geom))
      )
      SELECT
        parcel_id,
        parcel_code,
        district,
        taluk,
        revenue_village,
        survey_number,
        subdivision_number,
        patta_number,
        land_classification,
        verification_status,
        data_record_type,
        geodesic_original_sqm,
        ROUND(ST_Area(inter_geom::geography)::numeric, 2) AS affected_sqm,
        ROUND(GREATEST(geodesic_original_sqm - ST_Area(inter_geom::geography), 0)::numeric, 2) AS remaining_sqm,
        ST_AsGeoJSON(inter_geom)::json AS intersected_geojson,
        ST_AsGeoJSON(rem_geom)::json AS remaining_geojson
      FROM intersections
      WHERE ST_Area(inter_geom::geography) > 0.5;
    `;

    const res = await client.query(query, [footprintGeoJsonString]);
    const savedRows = [];

    for (const row of res.rows) {
      const origArea = Number(row.geodesic_original_sqm);
      const affArea = Number(row.affected_sqm);
      const remArea = Number(row.remaining_sqm);
      const pct = origArea > 0 ? Number(((affArea / origArea) * 100).toFixed(2)) : 0;

      // Check if parcel has active legal stay/flag
      const activeFlags = await client.query(
        `SELECT id FROM legal_flags WHERE parcel_id = $1 AND is_resolved = false LIMIT 1`,
        [row.parcel_id]
      );

      let visualStatusColor = 'RED'; // Proposed land requirement
      if (activeFlags.rows.length > 0) {
        visualStatusColor = 'PURPLE'; // Legal restriction
      } else if (row.verification_status === 'UNVERIFIED' && row.data_record_type !== 'DEMO_DATA') {
        visualStatusColor = 'GREY'; // Unverified data
      }

      const [inserted] = await db
        .insert(affectedParcels)
        .values({
          projectId,
          alignmentId,
          parcelId: row.parcel_id,
          originalAreaSqm: String(origArea),
          affectedAreaSqm: String(affArea),
          remainingAreaSqm: String(remArea),
          affectedPercentage: String(pct),
          intersectedGeom: sql`ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(row.intersected_geojson)}), 4326)`,
          remainingGeom: sql`ST_SetSRID(ST_GeomFromGeoJSON(${JSON.stringify(row.remaining_geojson)}), 4326)`,
          calculationMethod: 'POSTGIS_ST_INTERSECTION_GEOGRAPHY_SPHEROID',
          visualStatusColor,
          acquisitionStatus: 'PROPOSED',
          technicalReviewStatus: 'PENDING_REVIEW',
        })
        .returning();

      savedRows.push({
        ...inserted,
        parcelCode: row.parcel_code,
        district: row.district,
        taluk: row.taluk,
        revenueVillage: row.revenue_village,
        surveyNumber: row.survey_number,
        subdivisionNumber: row.subdivision_number,
        pattaNumber: row.patta_number,
        landClassification: row.land_classification,
        dataRecordType: row.data_record_type,
        intersectedGeoJson: row.intersected_geojson,
        remainingGeoJson: row.remaining_geojson,
      });
    }

    return savedRows;
  } finally {
    client.release();
  }
}

async function runPreliminaryConstraintScreening(
  projectId: string,
  footprintGeoJsonString: string
) {
  const client = await pool.connect();
  try {
    const query = `
      WITH footprint AS (
        SELECT ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)) AS geom
      )
      SELECT
        ia.id,
        ia.asset_type,
        ia.name,
        ia.source_reference,
        ROUND(ST_Area(ST_Intersection(ia.geom, f.geom)::geography)::numeric, 2) AS overlap_sqm
      FROM infrastructure_assets ia
      CROSS JOIN footprint f
      WHERE ST_Intersects(ia.geom, f.geom);
    `;

    const res = await client.query(query, [footprintGeoJsonString]);
    const alerts = [];

    for (const row of res.rows) {
      const [created] = await db
        .insert(environmentalAssessments)
        .values({
          projectId,
          constraintType: row.asset_type,
          locationDescription: `Detected intersection with ${row.name} (${row.asset_type})`,
          affectedAreaSqm: String(row.overlap_sqm || 0),
          sourceDataset: row.source_reference,
          potentialImpact: 'Preliminary spatial overlap detected; requires statutory authority inspection.',
          requiredClearanceAuthority:
            row.asset_type === 'FOREST_BOUNDARY'
              ? 'Forest Department / MoEFCC'
              : 'Competent Statutory & Environmental Authority',
          verificationStatus: 'PRELIMINARY_SCREENING_ONLY',
        })
        .returning();
      alerts.push(created);
    }

    return alerts;
  } finally {
    client.release();
  }
}

export async function getProjectAlignmentsWithGeoJson(projectId: string) {
  const client = await pool.connect();
  try {
    const res = await client.query(
      `
      SELECT
        id,
        project_id AS "projectId",
        name,
        geometry_kind AS "geometryKind",
        routing_source AS "routingSource",
        row_width_meters AS "rowWidthMeters",
        calculated_length_meters AS "calculatedLengthMeters",
        calculated_footprint_sqm AS "calculatedFootprintSqm",
        calculation_method AS "calculationMethod",
        is_selected_alternative AS "isSelectedAlternative",
        approval_status AS "approvalStatus",
        version_number AS "versionNumber",
        ST_AsGeoJSON(centerline_geom)::json AS "centerlineGeoJson",
        ST_AsGeoJSON(footprint_geom)::json AS "footprintGeoJson",
        created_at AS "createdAt"
      FROM alignments
      WHERE project_id = $1
      ORDER BY created_at DESC;
      `,
      [projectId]
    );
    return res.rows;
  } finally {
    client.release();
  }
}
