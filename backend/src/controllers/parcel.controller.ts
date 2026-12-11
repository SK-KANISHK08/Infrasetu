import { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { pool, db } from '../config/db';
import { parcelOwners, parcels } from '../db/schema';
import { AppError } from '../middleware/error.middleware';

export async function getParcelsGeoJson(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const district = req.query.district as string | undefined;
    const surveyNumber = req.query.surveyNumber as string | undefined;

    const conditions: string[] = [];
    const values: any[] = [];

    if (district) {
      values.push(district);
      conditions.push(`district ILIKE $${values.length}`);
    }
    if (surveyNumber) {
      values.push(`%${surveyNumber}%`);
      conditions.push(`survey_number ILIKE $${values.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const query = `
      SELECT
        id,
        parcel_code AS "parcelCode",
        district,
        taluk,
        revenue_village AS "revenueVillage",
        survey_number AS "surveyNumber",
        subdivision_number AS "subdivisionNumber",
        patta_number AS "pattaNumber",
        land_classification AS "landClassification",
        recorded_area_sqm AS "recordedAreaSqm",
        surveyed_area_sqm AS "surveyedAreaSqm",
        record_source AS "recordSource",
        record_date AS "recordDate",
        verification_status AS "verificationStatus",
        data_record_type AS "dataRecordType",
        ST_AsGeoJSON(geom)::json AS geometry
      FROM parcels
      ${whereClause}
      LIMIT 500;
    `;

    const result = await client.query(query, values);

    const featureCollection = {
      type: 'FeatureCollection',
      features: result.rows.map((row) => ({
        type: 'Feature',
        id: row.id,
        properties: {
          id: row.id,
          parcelCode: row.parcelCode,
          district: row.district,
          taluk: row.taluk,
          revenueVillage: row.revenueVillage,
          surveyNumber: row.surveyNumber,
          subdivisionNumber: row.subdivisionNumber,
          pattaNumber: row.pattaNumber,
          landClassification: row.landClassification,
          recordedAreaSqm: row.recordedAreaSqm,
          surveyedAreaSqm: row.surveyedAreaSqm,
          recordSource: row.recordSource,
          recordDate: row.recordDate,
          verificationStatus: row.verificationStatus,
          dataRecordType: row.dataRecordType,
        },
        geometry: row.geometry,
      })),
    };

    res.json({
      success: true,
      count: featureCollection.features.length,
      data: featureCollection,
    });
  } catch (err) {
    next(err);
  } finally {
    client.release();
  }
}

export async function getParcelDetailsAndOwners(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parcelId = String(req.params.parcelId);
    const [parcel] = await db
      .select()
      .from(parcels)
      .where(eq(parcels.id, parcelId))
      .limit(1);

    if (!parcel) {
      throw new AppError('Cadastral parcel not found.', 404);
    }

    const owners = await db
      .select()
      .from(parcelOwners)
      .where(eq(parcelOwners.parcelId, parcelId));

    res.json({
      success: true,
      data: {
        parcel,
        ownershipStatusMessage:
          owners.length > 0
            ? 'Authorized / Demonstration Landowner Records Linked'
            : 'Ownership information unavailable — authorized record verification required.',
        owners,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProjectAffectedParcels(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const client = await pool.connect();
  try {
    const projectId = String(req.params.projectId);

    const query = `
      SELECT
        ap.id,
        ap.project_id AS "projectId",
        ap.alignment_id AS "alignmentId",
        ap.parcel_id AS "parcelId",
        p.parcel_code AS "parcelCode",
        p.district,
        p.taluk,
        p.revenue_village AS "revenueVillage",
        p.survey_number AS "surveyNumber",
        p.subdivision_number AS "subdivisionNumber",
        p.patta_number AS "pattaNumber",
        p.land_classification AS "landClassification",
        p.data_record_type AS "dataRecordType",
        ap.original_area_sqm AS "originalAreaSqm",
        ap.affected_area_sqm AS "affectedAreaSqm",
        ap.remaining_area_sqm AS "remainingAreaSqm",
        ap.affected_percentage AS "affectedPercentage",
        ap.calculation_method AS "calculationMethod",
        ap.visual_status_color AS "visualStatusColor",
        ap.acquisition_status AS "acquisitionStatus",
        ap.technical_review_status AS "technicalReviewStatus",
        ST_AsGeoJSON(ap.intersected_geom)::json AS "intersectedGeoJson",
        ST_AsGeoJSON(ap.remaining_geom)::json AS "remainingGeoJson"
      FROM affected_parcels ap
      INNER JOIN parcels p ON ap.parcel_id = p.id
      WHERE ap.project_id = $1
      ORDER BY p.survey_number ASC;
    `;

    const resRows = await client.query(query, [projectId]);

    res.json({
      success: true,
      count: resRows.rows.length,
      data: resRows.rows,
    });
  } catch (err) {
    next(err);
  } finally {
    client.release();
  }
}
