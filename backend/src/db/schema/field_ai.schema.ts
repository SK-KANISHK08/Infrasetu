import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';
import { projects } from './projects.schema';
import { parcels } from './gis.schema';
import { users } from './auth.schema';

// Section 13: Centralized Document Management & Gemini OCR Verification
export const projectDocuments = pgTable('project_documents', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id').references(() => parcels.id),
  documentCategory: varchar('document_category', { length: 60 }).notNull(), // GOVT_ORDER, FMB_SKETCH, PATTA, DPR, LEGAL_NOTICE, INSPECTION_PHOTO
  title: varchar('title', { length: 200 }).notNull(),
  fileName: varchar('file_name', { length: 255 }).notNull(),
  filePath: text('file_path').notNull(),
  mimeType: varchar('mime_type', { length: 100 }).notNull(),
  fileSizeBytes: numeric('file_size_bytes', { precision: 14, scale: 0 }),
  languageDetected: varchar('language_detected', { length: 30 }).default('ENGLISH').notNull(), // ENGLISH, TAMIL, BILINGUAL
  // AI Extraction fields (Never auto-verified as official government record)
  aiExtractedText: text('ai_extracted_text'),
  aiStructuredFields: jsonb('ai_structured_fields'),
  aiConfidenceScore: numeric('ai_confidence_score', { precision: 4, scale: 2 }),
  verificationStatus: varchar('verification_status', { length: 30 }).default('UNVERIFIED').notNull(), // UNVERIFIED, OFFICER_VERIFIED, REJECTED
  verifiedByOfficerId: uuid('verified_by_officer_id').references(() => users.id),
  officerRemarks: text('officer_remarks'),
  uploadedBy: uuid('uploaded_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 20: AI-Assisted Project Analysis Logs
export const aiAnalysisLogs = pgTable('ai_analysis_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  analysisType: varchar('analysis_type', { length: 60 }).notNull(), // RISK_DELAY_ANALYSIS, DOCUMENT_DISCREPANCY, ALTERNATIVE_COMPARISON, REPORT_DRAFT
  inputDataSummary: text('input_data_summary').notNull(),
  sourceReferences: jsonb('source_references').notNull(),
  assumptions: text('assumptions').notNull(),
  confidenceNote: varchar('confidence_note', { length: 100 }).notNull(),
  recommendation: text('recommendation').notNull(),
  requiredHumanReviewerRole: varchar('required_human_reviewer_role', { length: 80 }).notNull(),
  humanReviewStatus: varchar('human_review_status', { length: 30 }).default('PENDING_HUMAN_REVIEW').notNull(),
  requestedBy: uuid('requested_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Section 17: Mobile Field Survey & Inspection Management
export const fieldSurveys = pgTable('field_surveys', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id').references(() => parcels.id),
  surveyorId: uuid('surveyor_id')
    .notNull()
    .references(() => users.id),
  gpsLatitude: numeric('gps_latitude', { precision: 10, scale: 7 }).notNull(),
  gpsLongitude: numeric('gps_longitude', { precision: 10, scale: 7 }).notNull(),
  gpsAccuracyMeters: numeric('gps_accuracy_meters', { precision: 6, scale: 2 }).notNull(),
  capturedAt: timestamp('captured_at').notNull(),
  syncedAt: timestamp('synced_at').defaultNow().notNull(),
  syncOrigin: varchar('sync_origin', { length: 30 }).default('MOBILE_APP').notNull(), // MOBILE_APP, OFFLINE_QUEUE, WEB
  inspectionChecklist: jsonb('inspection_checklist').default({}).notNull(),
  fieldRemarks: text('field_remarks'),
  photoPaths: jsonb('photo_paths').default([]).notNull(),
  disclaimerNote: text('disclaimer_note')
    .default('Field GPS reading for inspection reference only; not an official cadastral boundary survey.')
    .notNull(),
  reviewStatus: varchar('review_status', { length: 30 }).default('SUBMITTED').notNull(),
});

export const notifications = pgTable('notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 200 }).notNull(),
  message: text('message').notNull(),
  isRead: boolean('is_read').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});