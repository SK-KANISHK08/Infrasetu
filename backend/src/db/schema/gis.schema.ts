import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  jsonb,
  customType,
} from 'drizzle-orm/pg-core';
import { projects } from './projects.schema';
import { departments } from './departments.schema';
import { users } from './auth.schema';

// Custom PostGIS geometry column type supporting MultiPolygon, Polygon, LineString & Point
const postgisGeometry = (sqlGeometryType = 'Geometry') =>
  customType<{ data: unknown; driverData: string }>({
    dataType() {
      return `geometry(${sqlGeometryType}, 4326)`;
    },
    toDriver(value: unknown): string {
      return typeof value === 'string' ? value : JSON.stringify(value);
    },
    fromDriver(value: string): unknown {
      return value;
    },
  });

export const datasets = pgTable('datasets', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 200 }).notNull(),
  layerCategory: varchar('layer_category', { length: 60 }).notNull(), // CADASTRAL, ROAD_NETWORK, RAILWAY, WATER_BODY, FOREST, HEALTH_FACILITY
  sourceType: varchar('source_type', { length: 40 }).default('DEMO_DATA').notNull(), // DEMO_DATA, USER_UPLOADED, AUTHORIZED_IMPORT
  sourceReference: text('source_reference').notNull(),
  datasetDate: varchar('dataset_date', { length: 50 }),
  crsEpsg: integer('crs_epsg').default(4326).notNull(),
  recordCount: integer('record_count').default(0).notNull(),
  verificationStatus: varchar('verification_status', { length: 30 }).default('UNVERIFIED').notNull(),
  uploadedBy: uuid('uploaded_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 11 & 12: Cadastral Parcels (Single shared truth across all departments)
export const parcels = pgTable('parcels', {
  id: uuid('id').defaultRandom().primaryKey(),
  parcelCode: varchar('parcel_code', { length: 80 }).notNull().unique(), // e.g., TN-TVL-GMD-KVP-104/2A
  district: varchar('district', { length: 100 }).notNull(),
  taluk: varchar('taluk', { length: 100 }).notNull(),
  revenueVillage: varchar('revenue_village', { length: 150 }).notNull(),
  surveyNumber: varchar('survey_number', { length: 50 }).notNull(),
  subdivisionNumber: varchar('subdivision_number', { length: 50 }),
  pattaNumber: varchar('patta_number', { length: 60 }),
  landClassification: varchar('land_classification', { length: 80 }).notNull(), // Dry, Wet, Natham, Government Poramboke, Forest
  recordedAreaSqm: numeric('recorded_area_sqm', { precision: 16, scale: 2 }).notNull(),
  surveyedAreaSqm: numeric('surveyed_area_sqm', { precision: 16, scale: 2 }),
  geom: postgisGeometry('MultiPolygon')('geom').notNull(),
  datasetId: uuid('dataset_id').references(() => datasets.id),
  recordSource: text('record_source').notNull(),
  recordDate: varchar('record_date', { length: 50 }),
  verificationStatus: varchar('verification_status', { length: 30 }).default('UNVERIFIED').notNull(), // VERIFIED, UNVERIFIED, MISMATCH_FLAGGED
  dataRecordType: varchar('data_record_type', { length: 30 }).default('DEMO_DATA').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Section 10: Shared Infrastructure Alignment Engine (Supports Lines, Polygons, Routes)
export const alignments = pgTable('alignments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 150 }).notNull(), // e.g., Option A - Northern Bypass
  geometryKind: varchar('geometry_kind', { length: 50 }).notNull(), // ROAD_ALIGNMENT, RAILWAY_ALIGNMENT, METRO_ALIGNMENT, CANAL_ALIGNMENT, TRANSMISSION_CORRIDOR, BUILDING_FOOTPRINT, RESERVOIR_POLYGON
  routingSource: varchar('routing_source', { length: 60 }).default('ENGINEER_DEFINED').notNull(), // OSRM, ENGINEER_DEFINED, IMPORTED_GEOJSON
  rowWidthMeters: numeric('row_width_meters', { precision: 8, scale: 2 }).default('0').notNull(), // Right-of-Way width
  calculatedLengthMeters: numeric('calculated_length_meters', { precision: 14, scale: 2 }),
  calculatedFootprintSqm: numeric('calculated_footprint_sqm', { precision: 16, scale: 2 }),
  calculationMethod: varchar('calculation_method', { length: 100 }).default('WGS84_GEODESIC_TURF_POSTGIS').notNull(),
  centerlineGeom: postgisGeometry('Geometry')('centerline_geom'),
  footprintGeom: postgisGeometry('Geometry')('footprint_geom'),
  designParameters: jsonb('design_parameters').default({}).notNull(),
  isSelectedAlternative: boolean('is_selected_alternative').default(true).notNull(),
  approvalStatus: varchar('approval_status', { length: 30 }).default('DRAFT').notNull(), // DRAFT, SUBMITTED, APPROVED, REJECTED
  versionNumber: integer('version_number').default(1).notNull(),
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const alignmentVersions = pgTable('alignment_versions', {
  id: uuid('id').defaultRandom().primaryKey(),
  alignmentId: uuid('alignment_id')
    .notNull()
    .references(() => alignments.id, { onDelete: 'cascade' }),
  versionNumber: integer('version_number').notNull(),
  geojsonSnapshot: jsonb('geojson_snapshot').notNull(),
  rowWidthMeters: numeric('row_width_meters', { precision: 8, scale: 2 }).notNull(),
  changeReason: text('change_reason'),
  changedBy: uuid('changed_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 11: Precise Parcel Intersection Results (Red/Blue/Green/Amber/Purple/Grey)
export const affectedParcels = pgTable('affected_parcels', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  alignmentId: uuid('alignment_id')
    .notNull()
    .references(() => alignments.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id')
    .notNull()
    .references(() => parcels.id, { onDelete: 'cascade' }),
  originalAreaSqm: numeric('original_area_sqm', { precision: 16, scale: 2 }).notNull(),
  affectedAreaSqm: numeric('affected_area_sqm', { precision: 16, scale: 2 }).notNull(),
  remainingAreaSqm: numeric('remaining_area_sqm', { precision: 16, scale: 2 }).notNull(),
  affectedPercentage: numeric('affected_percentage', { precision: 6, scale: 2 }).notNull(),
  intersectedGeom: postgisGeometry('Geometry')('intersected_geom'),
  remainingGeom: postgisGeometry('Geometry')('remaining_geom'),
  calculationMethod: varchar('calculation_method', { length: 100 }).notNull(),
  // Visual map color rule: RED (Proposed), GREEN (Approved/Acquired), AMBER (Pending Verification), PURPLE (Legal Restriction), GREY (Unverified)
  visualStatusColor: varchar('visual_status_color', { length: 20 }).default('RED').notNull(),
  acquisitionStatus: varchar('acquisition_status', { length: 40 }).default('PROPOSED').notNull(),
  technicalReviewStatus: varchar('technical_review_status', { length: 30 }).default('PENDING_REVIEW').notNull(),
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
});

// Shared GIS Reference Layers (Bridges, Stations, Hospitals, Towers, Water Bodies)
export const infrastructureAssets = pgTable('infrastructure_assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').references(() => departments.id),
  assetType: varchar('asset_type', { length: 60 }).notNull(), // BRIDGE, RAILWAY_STATION, SUBSTATION, HOSPITAL, WATER_BODY, FOREST_BOUNDARY
  name: varchar('name', { length: 200 }).notNull(),
  district: varchar('district', { length: 100 }),
  attributes: jsonb('attributes').default({}).notNull(),
  geom: postgisGeometry('Geometry')('geom').notNull(),
  sourceReference: text('source_reference').notNull(),
  dataRecordType: varchar('data_record_type', { length: 30 }).default('DEMO_DATA').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 15: Preliminary Environmental & Social Screening
export const environmentalAssessments = pgTable('environmental_assessments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  constraintType: varchar('constraint_type', { length: 60 }).notNull(), // FOREST_AREA, WATER_BODY, RIVER_CROSSING, WETLAND, SETTLEMENT, FLOOD_ZONE
  locationDescription: text('location_description').notNull(),
  affectedAreaSqm: numeric('affected_area_sqm', { precision: 16, scale: 2 }),
  sourceDataset: varchar('source_dataset', { length: 150 }).notNull(),
  datasetDate: varchar('dataset_date', { length: 50 }),
  potentialImpact: text('potential_impact').notNull(),
  requiredClearanceAuthority: varchar('required_clearance_authority', { length: 150 }).notNull(),
  verificationStatus: varchar('verification_status', { length: 40 }).default('PRELIMINARY_SCREENING_ONLY').notNull(),
  reviewedBy: uuid('reviewed_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});