import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  date,
} from 'drizzle-orm/pg-core';
import { parcels } from './gis.schema';
import { projects } from './projects.schema';
import { departments } from './departments.schema';
import { users } from './auth.schema';

// Section 12: Authorized Landowner Records (Never derived from satellite imagery)
export const parcelOwners = pgTable('parcel_owners', {
  id: uuid('id').defaultRandom().primaryKey(),
  parcelId: uuid('parcel_id')
    .notNull()
    .references(() => parcels.id, { onDelete: 'cascade' }),
  ownerName: varchar('owner_name', { length: 200 }).notNull(),
  guardianOrRelationName: varchar('guardian_or_relation_name', { length: 200 }),
  ownershipSharePercent: varchar('ownership_share_percent', { length: 20 }).default('100%').notNull(),
  pattaReference: varchar('patta_reference', { length: 80 }),
  chittaAdangalRef: varchar('chitta_adangal_ref', { length: 80 }),
  recordSource: text('record_source').notNull(), // e.g., "Authorized Revenue Register Import - Demo Record"
  recordDate: varchar('record_date', { length: 50 }).notNull(),
  verificationStatus: varchar('verification_status', { length: 30 }).default('UNVERIFIED').notNull(), // VERIFIED, UNVERIFIED, DISPUTED
  verifiedByOfficerId: uuid('verified_by_officer_id').references(() => users.id),
  dataRecordType: varchar('data_record_type', { length: 30 }).default('DEMO_DATA').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 5 (Dept 14): 16-Stage Land Acquisition Workflow
export const landAcquisitionRecords = pgTable('land_acquisition_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id')
    .notNull()
    .references(() => parcels.id),
  requestingDepartmentId: uuid('requesting_department_id')
    .notNull()
    .references(() => departments.id),
  // Stages 1 to 16 as defined in Department 14 specification
  currentStageNumber: integer('current_stage_number').default(1).notNull(),
  currentStageName: varchar('current_stage_name', { length: 100 }).default('Land requirement initiated').notNull(),
  ownershipVerificationStatus: varchar('ownership_verification_status', { length: 30 }).default('PENDING').notNull(),
  encumbranceStatus: varchar('encumbrance_status', { length: 30 }).default('PENDING_CHECK').notNull(), // CLEAR, ENCUMBERED, PENDING_CHECK
  litigationStatus: varchar('litigation_status', { length: 30 }).default('NONE').notNull(), // NONE, ACTIVE_DISPUTE, STAY_ORDER
  statutoryActReference: varchar('statutory_act_reference', { length: 200 }),
  notificationReference: varchar('notification_reference', { length: 120 }),
  notificationDate: date('notification_date'),
  awardReference: varchar('award_reference', { length: 120 }),
  possessionStatus: varchar('possession_status', { length: 40 }).default('NOT_TAKEN').notNull(), // NOT_TAKEN, HANDOVER_IN_PROGRESS, HANDED_OVER
  assignedLaOfficerId: uuid('assigned_la_officer_id').references(() => users.id),
  remarks: text('remarks'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const legalCases = pgTable('legal_cases', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id').references(() => parcels.id),
  caseNumber: varchar('case_number', { length: 100 }).notNull(),
  courtOrForum: varchar('court_or_forum', { length: 150 }).notNull(),
  issueCategory: varchar('issue_category', { length: 80 }).notNull(), // OWNERSHIP_DISPUTE, COMPENSATION_ENHANCEMENT, BOUNDARY_DISPUTE, STAY_ORDER
  hasStayOrder: boolean('has_stay_order').default(false).notNull(),
  nextHearingDate: date('next_hearing_date'),
  status: varchar('status', { length: 40 }).default('OPEN').notNull(), // OPEN, STAYED, RESOLVED, DISMISSED
  legalRemarks: text('legal_remarks'),
  assignedLegalOfficerId: uuid('assigned_legal_officer_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const legalFlags = pgTable('legal_flags', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id').references(() => parcels.id),
  flagType: varchar('flag_type', { length: 60 }).notNull(), // SURVEY_MISMATCH, MISSING_PATTA, MULTIPLE_CLAIMANTS, ENCUMBRANCE_ALERT
  description: text('description').notNull(),
  severity: varchar('severity', { length: 20 }).default('HIGH').notNull(),
  isResolved: boolean('is_resolved').default(false).notNull(),
  resolvedById: uuid('resolved_by_id').references(() => users.id),
  resolutionNotes: text('resolution_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});