import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  boolean,
  timestamp,
  date,
} from 'drizzle-orm/pg-core';
import { projects } from './projects.schema';
import { departments } from './departments.schema';
import { parcels } from './gis.schema';
import { parcelOwners } from './land_legal.schema';
import { users } from './auth.schema';

export const financialRecords = pgTable('financial_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  departmentId: uuid('department_id')
    .notNull()
    .references(() => departments.id),
  financialYear: varchar('financial_year', { length: 20 }).notNull(), // e.g., 2026-2027
  budgetHead: varchar('budget_head', { length: 120 }).notNull(),
  fundingSource: varchar('funding_source', { length: 150 }).notNull(),
  approvedBudgetInr: numeric('approved_budget_inr', { precision: 18, scale: 2 }).notNull(),
  revisedBudgetInr: numeric('revised_budget_inr', { precision: 18, scale: 2 }),
  fundsReleasedInr: numeric('funds_released_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  expenditureIncurredInr: numeric('expenditure_incurred_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  committedExpenditureInr: numeric('committed_expenditure_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  sanctionReference: varchar('sanction_reference', { length: 120 }),
  sanctionDate: date('sanction_date'),
  approvalStatus: varchar('approval_status', { length: 30 }).default('DRAFT').notNull(), // DRAFT, PENDING_FINANCE_REVIEW, SANCTIONED
  approvedByFinanceOfficerId: uuid('approved_by_finance_officer_id').references(() => users.id),
  isDemoRecord: boolean('is_demo_record').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contractorPayments = pgTable('contractor_payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  contractorName: varchar('contractor_name', { length: 200 }).notNull(),
  milestoneDescription: varchar('milestone_description', { length: 200 }).notNull(),
  billAmountInr: numeric('bill_amount_inr', { precision: 18, scale: 2 }).notNull(),
  paidAmountInr: numeric('paid_amount_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  paymentStatus: varchar('payment_status', { length: 30 }).default('PENDING').notNull(), // PENDING, VERIFIED, RELEASED
  paymentReference: varchar('payment_reference', { length: 120 }),
  paymentDate: date('payment_date'),
  verifiedById: uuid('verified_by_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const compensationRecords = pgTable('compensation_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .notNull()
    .references(() => projects.id, { onDelete: 'cascade' }),
  parcelId: uuid('parcel_id')
    .notNull()
    .references(() => parcels.id),
  claimantOwnerId: uuid('claimant_owner_id').references(() => parcelOwners.id),
  valuationRuleReference: text('valuation_rule_reference').notNull(),
  valuationRuleEffectiveDate: varchar('valuation_rule_effective_date', { length: 50 }),
  sanctionedAmountInr: numeric('sanctioned_amount_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  disbursedAmountInr: numeric('disbursed_amount_inr', { precision: 18, scale: 2 }).default('0').notNull(),
  disbursementStatus: varchar('disbursement_status', { length: 30 }).default('PENDING_VALUATION').notNull(), // PENDING_VALUATION, SANCTIONED, DISBURSED, HELD_LITIGATION
  paymentReference: varchar('payment_reference', { length: 120 }),
  disbursedDate: date('disbursed_date'),
  approvedById: uuid('approved_by_id').references(() => users.id),
  isDemoRecord: boolean('is_demo_record').default(true).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});