import fs from 'fs/promises';
import path from 'path';
import { sql } from 'drizzle-orm';
import { db } from '../config/db';
import { datasets, parcels } from '../db/schema';
import { validateWgs84GeoJson } from '../utils/crs.util';
import { AppError } from '../middleware/error.middleware';

// Polyfill browser `self` global required by shpjs when loaded in Node.js
if (typeof (globalThis as any).self === 'undefined') {
  (globalThis as any).self = globalThis;
}
// eslint-disable-next-line @typescript-eslint/no-var-requires
const shp = require('shpjs');

export async function importCadastralGeoDataset(params: {
  filePath: string;
  originalName: string;
  datasetName: string;
  sourceReference: string;
  sourceType: 'DEMO_DATA' | 'USER_UPLOADED' | 'AUTHORIZED_IMPORT';
  defaultDistrict: string;
  defaultTaluk: string;
  defaultVillage: string;
  userId: string;
}) {
  const ext = path.extname(params.originalName).toLowerCase();
  const fileBuffer = await fs.readFile(params.filePath);

  let featureCollection: any;

  if (ext === '.zip') {
    const parsed = await shp(fileBuffer);
    featureCollection = Array.isArray(parsed) ? parsed[0] : parsed;
  } else {
    featureCollection = JSON.parse(fileBuffer.toString('utf-8'));
  }

  if (
    !featureCollection ||
    featureCollection.type !== 'FeatureCollection' ||
    !Array.isArray(featureCollection.features)
  ) {
    throw new AppError('Uploaded GIS file must contain a valid GeoJSON FeatureCollection.', 400);
  }

  const [dataset] = await db
    .insert(datasets)
    .values({
      name: params.datasetName,
      layerCategory: 'CADASTRAL',
      sourceType: params.sourceType,
      sourceReference: params.sourceReference,
      datasetDate: new Date().toISOString().slice(0, 10),
      crsEpsg: 4326,
      recordCount: featureCollection.features.length,
      verificationStatus: params.sourceType === 'AUTHORIZED_IMPORT' ? 'VERIFIED' : 'UNVERIFIED',
      uploadedBy: params.userId,
    })
    .returning();

  let importedCount = 0;

  for (let i = 0; i < featureCollection.features.length; i++) {
    const feat = featureCollection.features[i];
    if (!feat.geometry) continue;

    validateWgs84GeoJson(feat.geometry);
    if (feat.geometry.type !== 'Polygon' && feat.geometry.type !== 'MultiPolygon') {
      continue;
    }

    const props = feat.properties || {};
    const surveyNo = String(
      props.survey_number || props.surveyNo || props.SURVEY_NO || `IMP-${i + 1}`
    );
    const subNo = props.subdivision_number || props.subNo || props.SUB_NO || null;
    const district = String(props.district || params.defaultDistrict);
    const taluk = String(props.taluk || params.defaultTaluk);
    const village = String(props.revenue_village || props.village || params.defaultVillage);
    const parcelCode = String(
      props.parcel_code ||
        `${params.sourceType.slice(0, 4)}-${district.slice(0, 3).toUpperCase()}-${surveyNo}${
          subNo ? '/' + subNo : ''
        }-${Date.now().toString().slice(-4)}-${i + 1}`
    );

    const geomJson = JSON.stringify(feat.geometry);

    await db
      .insert(parcels)
      .values({
        parcelCode,
        district,
        taluk,
        revenueVillage: village,
        surveyNumber: surveyNo,
        subdivisionNumber: subNo ? String(subNo) : null,
        pattaNumber: props.patta_number ? String(props.patta_number) : null,
        landClassification: String(
          props.land_classification || props.classification || 'Unclassified'
        ),
        recordedAreaSqm: props.recorded_area_sqm
          ? String(props.recorded_area_sqm)
          : sql`ROUND(ST_Area(ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326))::geography)::numeric, 2)`,
        surveyedAreaSqm: sql`ROUND(ST_Area(ST_Multi(ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326))::geography)::numeric, 2)`,
        geom: sql`ST_Multi(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${geomJson}), 4326)))`,
        datasetId: dataset.id,
        recordSource: params.sourceReference,
        recordDate: new Date().toISOString().slice(0, 10),
        verificationStatus: params.sourceType === 'AUTHORIZED_IMPORT' ? 'VERIFIED' : 'UNVERIFIED',
        dataRecordType: params.sourceType,
      })
      .onConflictDoNothing();

    importedCount++;
  }

  return {
    dataset,
    importedParcelsCount: importedCount,
  };
}