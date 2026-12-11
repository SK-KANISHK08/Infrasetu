import { Request, Response, NextFunction } from 'express';
import { eq, asc } from 'drizzle-orm';
import { db } from '../config/db';
import {
  departments,
  projectCategories,
  departmentConfigurations,
  technicalStandards,
} from '../db/schema';
import { AppError } from '../middleware/error.middleware';
import { recordAuditLog } from '../middleware/audit.middleware';

export async function listDepartments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const includeInactive = req.query.includeInactive === 'true';

    const deptList = includeInactive
      ? await db.select().from(departments).orderBy(asc(departments.displayOrder))
      : await db
          .select()
          .from(departments)
          .where(eq(departments.isActive, true))
          .orderBy(asc(departments.displayOrder));

    const allCategories = await db
      .select()
      .from(projectCategories)
      .where(eq(projectCategories.isActive, true));

    const allConfigs = await db.select().from(departmentConfigurations);
    const configMap = new Map(allConfigs.map((c) => [c.departmentId, c]));

    const enriched = deptList.map((dept) => ({
      ...dept,
      categories: allCategories.filter((c) => c.departmentId === dept.id),
      configuration: configMap.get(dept.id) ?? null,
    }));

    res.json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (err) {
    next(err);
  }
}

export async function getDepartmentByCodeOrId(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const param = String(req.params.idOrCode);
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(param);

    const [dept] = await db
      .select()
      .from(departments)
      .where(isUuid ? eq(departments.id, param) : eq(departments.code, param.toUpperCase()))
      .limit(1);

    if (!dept) {
      throw new AppError('Department category not found.', 404);
    }

    const categories = await db
      .select()
      .from(projectCategories)
      .where(eq(projectCategories.departmentId, dept.id));

    const [configuration] = await db
      .select()
      .from(departmentConfigurations)
      .where(eq(departmentConfigurations.departmentId, dept.id))
      .limit(1);

    const standards = await db
      .select()
      .from(technicalStandards)
      .where(eq(technicalStandards.departmentId, dept.id));

    res.json({
      success: true,
      data: {
        ...dept,
        categories,
        configuration: configuration ?? null,
        technicalStandards: standards,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createConfigurableDepartment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      code,
      name,
      tamilName,
      shortName,
      overview,
      mainObjective,
      displayOrder,
      categories,
      technicalFieldsSchema,
      workflowStagesTemplate,
      milestonesTemplate,
      objectiveTemplate,
      enabledGisLayers,
      sidebarModules,
      reportTemplates,
    } = req.body;

    const [newDept] = await db
      .insert(departments)
      .values({
        code: code.toUpperCase().trim(),
        name,
        tamilName: tamilName ?? null,
        shortName,
        overview,
        mainObjective,
        displayOrder: displayOrder ?? 10,
        isActive: true,
      })
      .returning();

    if (Array.isArray(categories) && categories.length > 0) {
      await db.insert(projectCategories).values(
        categories.map((c: { code: string; name: string; defaultGeometryType: string; description?: string }) => ({
          departmentId: newDept.id,
          code: c.code.toUpperCase(),
          name: c.name,
          defaultGeometryType: c.defaultGeometryType || 'POLYGON',
          description: c.description ?? null,
        }))
      );
    }

    await db.insert(departmentConfigurations).values({
      departmentId: newDept.id,
      technicalFieldsSchema: technicalFieldsSchema ?? [],
      workflowStagesTemplate: workflowStagesTemplate ?? [
        { stageOrder: 1, stageName: 'Proposal & Technical Review', requiredRoleCode: 'ENGINEER' },
        { stageOrder: 2, stageName: 'Administrative Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
      ],
      milestonesTemplate: milestonesTemplate ?? ['Survey & Design', 'Approval', 'Execution', 'Completion'],
      objectiveTemplate: objectiveTemplate ?? {
        capacityHint: 'Specify proposed infrastructure capacity',
        beneficiaryHint: 'Specify target population or sector served',
        outcomeHint: 'Specify measurable service improvement',
      },
      enabledGisLayers: enabledGisLayers ?? ['CADASTRAL_PARCELS', 'ADMINISTRATIVE_BOUNDARIES'],
      sidebarModules: sidebarModules ?? ['Overview', 'Projects', 'GIS Map', 'Land Requirements', 'Reports'],
      reportTemplates: reportTemplates ?? ['Project Feasibility Report', 'Construction Progress Report'],
    });

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'DEPARTMENT_CREATED',
      entityType: 'DEPARTMENT',
      entityId: newDept.id,
      newValue: { code: newDept.code, name: newDept.name },
      reason: 'Administrator configured new department category',
    });

    res.status(201).json({
      success: true,
      data: newDept,
    });
  } catch (err) {
    next(err);
  }
}

export async function listTechnicalStandards(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const departmentId = req.query.departmentId as string | undefined;
    const rows = departmentId
      ? await db
          .select()
          .from(technicalStandards)
          .where(eq(technicalStandards.departmentId, departmentId))
      : await db.select().from(technicalStandards);

    res.json({
      success: true,
      data: rows,
    });
  } catch (err) {
    next(err);
  }
}

export async function upsertTechnicalStandard(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      departmentId,
      ruleName,
      issuingAuthority,
      sourceUrlOrReference,
      versionOrNotificationNo,
      effectiveDate,
      jurisdiction,
      ruleParameters,
      verificationStatus,
    } = req.body;

    const status = verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'UNVERIFIED';

    const [created] = await db
      .insert(technicalStandards)
      .values({
        departmentId: departmentId ?? null,
        ruleName,
        issuingAuthority,
        sourceUrlOrReference,
        versionOrNotificationNo: versionOrNotificationNo ?? null,
        effectiveDate: effectiveDate ?? null,
        jurisdiction: jurisdiction ?? 'Tamil Nadu / India',
        ruleParameters: ruleParameters ?? null,
        verificationStatus: status,
        verifiedDate: status === 'VERIFIED' ? new Date() : null,
      })
      .returning();

    await recordAuditLog({
      req,
      userRole: req.user!.roleCode,
      action: 'TECHNICAL_STANDARD_SAVED',
      entityType: 'TECHNICAL_STANDARD',
      entityId: created.id,
      newValue: created,
      sourceReference: sourceUrlOrReference,
    });

    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (err) {
    next(err);
  }
}
