import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  integer,
  boolean,
  timestamp,
  date,
  jsonb,
} from 'drizzle-orm/pg-core';
import { departments, projectCategories } from './departments.schema';
import { users } from './auth.schema';

export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectCode: varchar('project_code', { length: 50 }).notNull().unique(), // e.g., IS-HWY-2026-001
  title: varchar('title', { length: 250 }).notNull(),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id),
  categoryId: uuid('category_id')
    .notNull()
    .references(() => projectCategories.id),
  description: text('description').notNull(),

  // Administrative Hierarchy (India -> State -> District -> Taluk -> Village)
  state: varchar('state', { length: 100 }).default('Tamil Nadu').notNull(),
  district: varchar('district', { length: 100 }).notNull(),
  taluk: varchar('taluk', { length: 100 }).notNull(),
  villageOrLocalBody: varchar('village_or_local_body', { length: 150 }),
  locationSummary: text('location_summary'),
  startLat: numeric('start_lat', { precision: 10, scale: 7 }),
  startLng: numeric('start_lng', { precision: 10, scale: 7 }),
  endLat: numeric('end_lat', { precision: 10, scale: 7 }),
  endLng: numeric('end_lng', { precision: 10, scale: 7 }),

  // Financial & Authority Layer A
  estimatedCostInr: numeric('estimated_cost_inr', { precision: 18, scale: 2 }).notNull(),
  fundingSource: varchar('funding_source', { length: 150 }).notNull(),
  executingAuthority: varchar('executing_authority', { length: 150 }).notNull(),
  projectManagerId: uuid('project_manager_id').references(() => users.id),

  // Schedule & Status
  startDate: date('start_date'),
  plannedCompletionDate: date('planned_completion_date'),
  actualCompletionDate: date('actual_completion_date'),
  status: varchar('status', { length: 40 }).default('DRAFT').notNull(), // DRAFT, UNDER_REVIEW, APPROVED, IN_PROGRESS, ON_HOLD, COMPLETED
  priority: varchar('priority', { length: 20 }).default('MEDIUM').notNull(), // LOW, MEDIUM, HIGH, CRITICAL

  // Layer B — Validated Department-Specific Technical Information
  technicalDetails: jsonb('technical_details').default({}).notNull(),

  // Transparency & Positioning Safeguards (Section 2)
  dataRecordType: varchar('data_record_type', { length: 30 }).default('DEMO_DATA').notNull(), // DEMO_DATA, USER_UPLOADED, AUTHORIZED_IMPORT
  createdBy: uuid('created_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Section 7: 10-Point Project Objective & Requirement Engine
export const projectObjectives = pgTable('project_objectives', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .unique()
    .references(() => projects.id, { onDelete: 'cascade' }),
  problemSolved: text('problem_solved').notNull(),
  whyRequired: text('why_required').notNull(),
  beneficiaries: text('beneficiaries').notNull(),
  infrastructureDeveloped: text('infrastructure_developed').notNull(),
  geographicalAreaCovered: text('geographical_area_covered').notNull(),
  expectedOutcome: text('expected_outcome').notNull(),
  proposedCapacity: text('proposed_capacity').notNull(),
  estimatedBudgetSummary: text('estimated_budget_summary').notNull(),
  requiredApprovals: text('required_approvals').notNull(),
  completionMeasurementCriteria: text('completion_measurement_criteria').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Section 14: Cross-Department Coordination
export const projectCollaboratingDepartments = pgTable('project_collaborating_departments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id),
  assignedResponsibility: text('assigned_responsibility').notNull(),
  clearanceStatus: varchar('clearance_status', { length: 40 }).default('PENDING').notNull(), // PENDING, IN_REVIEW, CLEARED, BLOCKED
  leadOfficerId: uuid('lead_officer_id').references(() => users.id),
  remarks: text('remarks'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectWorkflowStages = pgTable('project_workflow_stages', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  stageOrder: integer('stage_order').notNull(),
  stageName: varchar('stage_name', { length: 120 }).notNull(),
  requiredRoleCode: varchar('required_role_code', { length: 50 }).notNull(),
  assignedOfficerId: uuid('assigned_officer_id').references(() => users.id),
  status: varchar('status', { length: 30 }).default('PENDING').notNull(), // PENDING, IN_PROGRESS, APPROVED, REJECTED, REVISION_REQUIRED
  submissionDate: timestamp('submission_date'),
  reviewDate: timestamp('review_date'),
  remarks: text('remarks'),
  approvalReference: varchar('approval_reference', { length: 120 }),
});

export const projectMilestones = pgTable('project_milestones', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  sequenceOrder: integer('sequence_order').notNull(),
  title: varchar('title', { length: 150 }).notNull(),
  responsibleOfficerId: uuid('responsible_officer_id').references(() => users.id),
  plannedDate: date('planned_date'),
  actualDate: date('actual_date'),
  progressPercent: integer('progress_percent').default(0).notNull(),
  status: varchar('status', { length: 30 }).default('NOT_STARTED').notNull(), // NOT_STARTED, IN_PROGRESS, DELAYED, COMPLETED
  dependenciesText: text('dependencies_text'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projectTasks = pgTable('project_tasks', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id').references(() => departments.id),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  assignedToId: uuid('assigned_to_id').references(() => users.id),
  dueDate: date('due_date'),
  priority: varchar('priority', { length: 20 }).default('MEDIUM').notNull(),
  status: varchar('status', { length: 30 }).default('OPEN').notNull(), // OPEN, IN_PROGRESS, BLOCKED, DONE
  createdAt: timestamp('created_at').defaultNow().notNull(),
});