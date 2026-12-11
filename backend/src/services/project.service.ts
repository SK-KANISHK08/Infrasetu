import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '../config/db';
import {
  projects,
  departments,
  projectCategories,
  departmentConfigurations,
  projectObjectives,
  projectWorkflowStages,
  projectMilestones,
  projectCollaboratingDepartments,
  projectTasks,
  users,
} from '../db/schema';
import { AppError } from '../middleware/error.middleware';
import { validateDepartmentTechnicalFields } from '../validators/project.validator';
import { TechFieldDefinition } from '../config/departments.config';

export async function createInfrastructureProject(
  payload: Record<string, any>,
  createdByUserId: string
) {
  // 1. Verify department & category match
  const [dept] = await db
    .select()
    .from(departments)
    .where(eq(departments.id, payload.departmentId))
    .limit(1);

  if (!dept || !dept.isActive) {
    throw new AppError('Selected department does not exist or is inactive.', 404);
  }

  const [category] = await db
    .select()
    .from(projectCategories)
    .where(
      and(
        eq(projectCategories.id, payload.categoryId),
        eq(projectCategories.departmentId, dept.id)
      )
    )
    .limit(1);

  if (!category) {
    throw new AppError(
      `Selected project category does not belong to ${dept.name}.`,
      400
    );
  }

  // 2. Load department configuration & validate Layer B technical fields
  const [config] = await db
    .select()
    .from(departmentConfigurations)
    .where(eq(departmentConfigurations.departmentId, dept.id))
    .limit(1);

  if (config && Array.isArray(config.technicalFieldsSchema)) {
    validateDepartmentTechnicalFields(
      config.technicalFieldsSchema as TechFieldDefinition[],
      payload.technicalDetails || {}
    );
  }

  // 3. Generate structured unique project code: IS-<DEPT_SHORT>-2026-XXXX
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(projects);

  const sequence = String((count ?? 0) + 1).padStart(4, '0');
  const year = new Date().getFullYear();
  const projectCode = `IS-${dept.code.slice(0, 6)}-${year}-${sequence}`;

  // 4. Insert Layer A + Layer B Project
  const [createdProject] = await db
    .insert(projects)
    .values({
      projectCode,
      title: payload.title,
      departmentId: dept.id,
      categoryId: category.id,
      description: payload.description,
      state: payload.state || 'Tamil Nadu',
      district: payload.district,
      taluk: payload.taluk,
      villageOrLocalBody: payload.villageOrLocalBody ?? null,
      locationSummary: payload.locationSummary ?? null,
      startLat: payload.startLat !== undefined ? String(payload.startLat) : null,
      startLng: payload.startLng !== undefined ? String(payload.startLng) : null,
      endLat: payload.endLat !== undefined ? String(payload.endLat) : null,
      endLng: payload.endLng !== undefined ? String(payload.endLng) : null,
      estimatedCostInr: String(payload.estimatedCostInr),
      fundingSource: payload.fundingSource,
      executingAuthority: payload.executingAuthority,
      projectManagerId: payload.projectManagerId ?? createdByUserId,
      startDate: payload.startDate ?? null,
      plannedCompletionDate: payload.plannedCompletionDate ?? null,
      status: 'UNDER_REVIEW',
      priority: payload.priority || 'MEDIUM',
      technicalDetails: payload.technicalDetails || {},
      dataRecordType: payload.dataRecordType || 'DEMO_DATA',
      createdBy: createdByUserId,
    })
    .returning();

  // 5. Insert 10-Point Project Objective Engine record
  await db.insert(projectObjectives).values({
    projectId: createdProject.id,
    ...payload.objectives,
    updatedBy: createdByUserId,
  });

  // 6. Instantiate Department-Specific Workflow Stages
  const workflowTemplate = (config?.workflowStagesTemplate as {
    stageOrder: number;
    stageName: string;
    requiredRoleCode: string;
  }[]) || [
    { stageOrder: 1, stageName: 'Initial Technical Review', requiredRoleCode: 'ENGINEER' },
    { stageOrder: 2, stageName: 'Administrative Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
  ];

  await db.insert(projectWorkflowStages).values(
    workflowTemplate.map((st, idx) => ({
      projectId: createdProject.id,
      stageOrder: st.stageOrder,
      stageName: st.stageName,
      requiredRoleCode: st.requiredRoleCode,
      status: idx === 0 ? 'IN_PROGRESS' : 'PENDING',
      submissionDate: idx === 0 ? new Date() : null,
    }))
  );

  // 7. Instantiate Department-Specific Milestones
  const milestonesList = (config?.milestonesTemplate as string[]) || [
    'Survey & Assessment',
    'Approval',
    'Execution',
    'Completion',
  ];

  await db.insert(projectMilestones).values(
    milestonesList.map((title, idx) => ({
      projectId: createdProject.id,
      sequenceOrder: idx + 1,
      title,
      progressPercent: 0,
      status: 'NOT_STARTED',
    }))
  );

  // 8. Link Supporting / Coordinating Departments (Section 14)
  if (Array.isArray(payload.supportingDepartments) && payload.supportingDepartments.length > 0) {
    await db.insert(projectCollaboratingDepartments).values(
      payload.supportingDepartments.map((sup: { departmentId: string; assignedResponsibility: string }) => ({
        projectId: createdProject.id,
        departmentId: sup.departmentId,
        assignedResponsibility: sup.assignedResponsibility,
        clearanceStatus: 'PENDING',
      }))
    );
  }

  return getProjectFullDetails(createdProject.id);
}

export async function listProjectsFiltered(filters: {
  departmentId?: string;
  district?: string;
  status?: string;
}) {
  const conditions = [];
  if (filters.departmentId) conditions.push(eq(projects.departmentId, filters.departmentId));
  if (filters.district) conditions.push(eq(projects.district, filters.district));
  if (filters.status) conditions.push(eq(projects.status, filters.status));

  const rows = await db
    .select({
      project: projects,
      departmentName: departments.name,
      departmentCode: departments.code,
      categoryName: projectCategories.name,
      defaultGeometryType: projectCategories.defaultGeometryType,
    })
    .from(projects)
    .innerJoin(departments, eq(projects.departmentId, departments.id))
    .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(projects.createdAt));

  return rows.map((r) => ({
    ...r.project,
    departmentName: r.departmentName,
    departmentCode: r.departmentCode,
    categoryName: r.categoryName,
    defaultGeometryType: r.defaultGeometryType,
  }));
}

export async function getProjectFullDetails(projectId: string) {
  const [row] = await db
    .select({
      project: projects,
      department: departments,
      category: projectCategories,
    })
    .from(projects)
    .innerJoin(departments, eq(projects.departmentId, departments.id))
    .innerJoin(projectCategories, eq(projects.categoryId, projectCategories.id))
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!row) {
    throw new AppError('Project not found.', 404);
  }

  const [objectives] = await db
    .select()
    .from(projectObjectives)
    .where(eq(projectObjectives.projectId, projectId))
    .limit(1);

  const workflowStages = await db
    .select()
    .from(projectWorkflowStages)
    .where(eq(projectWorkflowStages.projectId, projectId))
    .orderBy(projectWorkflowStages.stageOrder);

  const milestones = await db
    .select()
    .from(projectMilestones)
    .where(eq(projectMilestones.projectId, projectId))
    .orderBy(projectMilestones.sequenceOrder);

  const collaborations = await db
    .select({
      id: projectCollaboratingDepartments.id,
      departmentId: projectCollaboratingDepartments.departmentId,
      departmentName: departments.name,
      departmentCode: departments.code,
      assignedResponsibility: projectCollaboratingDepartments.assignedResponsibility,
      clearanceStatus: projectCollaboratingDepartments.clearanceStatus,
      remarks: projectCollaboratingDepartments.remarks,
      updatedAt: projectCollaboratingDepartments.updatedAt,
    })
    .from(projectCollaboratingDepartments)
    .innerJoin(departments, eq(projectCollaboratingDepartments.departmentId, departments.id))
    .where(eq(projectCollaboratingDepartments.projectId, projectId));

  const tasks = await db
    .select()
    .from(projectTasks)
    .where(eq(projectTasks.projectId, projectId));

  return {
    ...row.project,
    department: row.department,
    category: row.category,
    objectives: objectives ?? null,
    workflowStages,
    milestones,
    collaborations,
    tasks,
  };
}
