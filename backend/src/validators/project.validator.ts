import { z } from 'zod';
import { TechFieldDefinition } from '../config/departments.config';
import { AppError } from '../middleware/error.middleware';

export const projectObjectiveSchema = z.object({
  problemSolved: z.string().min(5, '1. Problem solved is required'),
  whyRequired: z.string().min(5, '2. Why this project is required is mandatory'),
  beneficiaries: z.string().min(3, '3. Beneficiaries description is required'),
  infrastructureDeveloped: z.string().min(5, '4. Infrastructure developed/improved is required'),
  geographicalAreaCovered: z.string().min(3, '5. Geographical area covered is required'),
  expectedOutcome: z.string().min(5, '6. Expected outcome is required'),
  proposedCapacity: z.string().min(2, '7. Proposed project capacity is required'),
  estimatedBudgetSummary: z.string().min(2, '8. Estimated budget summary is required'),
  requiredApprovals: z.string().min(2, '9. Required approvals summary is required'),
  completionMeasurementCriteria: z.string().min(5, '10. Completion measurement criteria is required'),
});

export const createProjectSchema = z.object({
  // Layer A — Common Project Information
  title: z.string().min(5, 'Project title must be at least 5 characters').max(250),
  departmentId: z.string().uuid('Valid departmentId is required'),
  categoryId: z.string().uuid('Valid categoryId is required'),
  description: z.string().min(10, 'Project description is required'),
  state: z.string().default('Tamil Nadu'),
  district: z.string().min(2, 'District is required'),
  taluk: z.string().min(2, 'Taluk / Block is required'),
  villageOrLocalBody: z.string().optional(),
  locationSummary: z.string().optional(),
  startLat: z.number().min(-90).max(90).optional(),
  startLng: z.number().min(-180).max(180).optional(),
  endLat: z.number().min(-90).max(90).optional(),
  endLng: z.number().min(-180).max(180).optional(),
  estimatedCostInr: z.number().positive('Estimated project cost must be greater than 0'),
  fundingSource: z.string().min(2, 'Funding source is required'),
  executingAuthority: z.string().min(2, 'Executing authority is required'),
  projectManagerId: z.string().uuid().optional().nullable(),
  startDate: z.string().optional().nullable(),
  plannedCompletionDate: z.string().optional().nullable(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  dataRecordType: z.enum(['DEMO_DATA', 'USER_UPLOADED', 'AUTHORIZED_IMPORT']).default('DEMO_DATA'),

  // Layer B — Department-Specific Technical Information
  technicalDetails: z.record(z.any()).default({}),

  // Section 7 — 10-Point Project Objective & Requirement Engine
  objectives: projectObjectiveSchema,

  // Section 14 — Optional Supporting Departments at Registration
  supportingDepartments: z
    .array(
      z.object({
        departmentId: z.string().uuid(),
        assignedResponsibility: z.string().min(3),
      })
    )
    .optional(),
});

export function validateDepartmentTechnicalFields(
  schemaFields: TechFieldDefinition[],
  technicalDetails: Record<string, unknown>
): void {
  const missingFields: string[] = [];

  for (const field of schemaFields) {
    if (!field.required) continue;
    const val = technicalDetails[field.key];
    if (val === undefined || val === null || val === '') {
      missingFields.push(`${field.label} (${field.key})`);
    }
  }

  if (missingFields.length > 0) {
    throw new AppError(
      `Missing required department-specific technical fields: ${missingFields.join(', ')}`,
      400
    );
  }
}