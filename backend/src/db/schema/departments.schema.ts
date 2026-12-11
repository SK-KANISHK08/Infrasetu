import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core';

export const departments = pgTable('departments', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: varchar('code', { length: 50 }).notNull().unique(), // e.g., HIGHWAYS, NATIONAL_HIGHWAYS, RAILWAYS
  name: varchar('name', { length: 150 }).notNull(),
  tamilName: varchar('tamil_name', { length: 200 }),
  shortName: varchar('short_name', { length: 50 }).notNull(),
  overview: text('overview').notNull(),
  mainObjective: text('main_objective').notNull(),
  displayOrder: integer('display_order').default(1).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectCategories = pgTable('project_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 60 }).notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  defaultGeometryType: varchar('default_geometry_type', { length: 50 }).notNull(), // ROAD_ALIGNMENT, RAILWAY_ALIGNMENT, POLYGON, POINT
  description: text('description'),
  isActive: boolean('is_active').default(true).notNull(),
});

export const departmentConfigurations = pgTable('department_configurations', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id')
    .notNull()
    .unique()
    .references(() => departments.id, { onDelete: 'cascade' }),
  // Dynamic Layer B technical fields JSON definition
  technicalFieldsSchema: jsonb('technical_fields_schema').notNull(),
  // Configurable workflow stages JSON array
  workflowStagesTemplate: jsonb('workflow_stages_template').notNull(),
  // Configurable milestone template JSON array
  milestonesTemplate: jsonb('milestones_template').notNull(),
  // 10-point objective engine prompt hints
  objectiveTemplate: jsonb('objective_template').notNull(),
  // Relevant GIS layers for this department
  enabledGisLayers: jsonb('enabled_gis_layers').notNull(),
  // Sidebar navigation modules for this department
  sidebarModules: jsonb('sidebar_modules').notNull(),
  // Required report types
  reportTemplates: jsonb('report_templates').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const technicalStandards = pgTable('technical_standards', {
  id: uuid('id').defaultRandom().primaryKey(),
  departmentId: uuid('department_id').references(() => departments.id, { onDelete: 'set null' }),
  ruleName: varchar('rule_name', { length: 200 }).notNull(),
  issuingAuthority: varchar('issuing_authority', { length: 200 }).notNull(),
  sourceUrlOrReference: text('source_url_or_reference').notNull(),
  versionOrNotificationNo: varchar('version_or_notification_no', { length: 120 }),
  effectiveDate: varchar('effective_date', { length: 50 }),
  jurisdiction: varchar('jurisdiction', { length: 100 }).default('Tamil Nadu / India').notNull(),
  ruleParameters: jsonb('rule_parameters'),
  verificationStatus: varchar('verification_status', { length: 30 }).default('UNVERIFIED').notNull(), // VERIFIED, UNVERIFIED, NEEDS_REVIEW
  verifiedDate: timestamp('verified_date'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});