import bcrypt from 'bcryptjs';
import { sql } from 'drizzle-orm';
import { db, pool } from '../config/db';
import {
  roles,
  permissions,
  rolePermissions,
  users,
  departments,
  projectCategories,
  departmentConfigurations,
  technicalStandards,
  datasets,
  parcels,
  parcelOwners,
} from './schema';
import { MASTER_DEPARTMENTS } from '../config/departments.config';

const SYSTEM_ROLES = [
  { code: 'SUPER_ADMIN', name: 'Super Administrator', description: 'Full platform configuration and governance' },
  { code: 'PLATFORM_ADMIN', name: 'Platform Administrator', description: 'System settings, departments, and user management' },
  { code: 'DEPT_ADMIN', name: 'Department Administrator', description: 'Configures workflows and templates for a department' },
  { code: 'DEPARTMENT_HEAD', name: 'Department Head', description: 'Final departmental administrative approval authority' },
  { code: 'DISTRICT_OFFICER', name: 'District-Level Officer', description: 'District Collector / DRO level oversight and approvals' },
  { code: 'PROJECT_DIRECTOR', name: 'Project Director', description: 'Technical oversight across major infrastructure packages' },
  { code: 'PROJECT_MANAGER', name: 'Project Manager', description: 'Day-to-day execution, milestones, and coordination' },
  { code: 'ENGINEER', name: 'Engineer', description: 'Prepares technical designs, alignments, and engineering assessments' },
  { code: 'SURVEY_OFFICER', name: 'Survey Officer', description: 'Imports and validates cadastral datasets and field surveys' },
  { code: 'REVENUE_OFFICER', name: 'Revenue Officer', description: 'Verifies Patta, Chitta, Adangal, and ownership records' },
  { code: 'LA_OFFICER', name: 'Land Acquisition Officer', description: 'Manages 16-stage acquisition workflow and awards' },
  { code: 'LEGAL_OFFICER', name: 'Legal Officer', description: 'Reviews encumbrances, stay orders, and court litigation' },
  { code: 'FINANCE_OFFICER', name: 'Finance Officer', description: 'Manages budgets, expenditure tracking, and disbursements' },
  { code: 'ENV_REVIEWER', name: 'Environmental Reviewer', description: 'Reviews forest, waterbody, and environmental constraints' },
  { code: 'FIELD_INSPECTOR', name: 'Field Inspector', description: 'Captures GPS inspections and site verification evidence' },
  { code: 'AUDITOR', name: 'Auditor', description: 'Read-only access to all records and immutable audit trails' },
  { code: 'READ_ONLY_REVIEWER', name: 'Read-only Reviewer', description: 'View-only access to authorized project dashboards' },
];

const SYSTEM_PERMISSIONS = [
  { code: 'admin:configure', module: 'ADMIN', description: 'Manage departments, roles, and standards' },
  { code: 'project:create', module: 'PROJECTS', description: 'Register new infrastructure projects' },
  { code: 'project:edit', module: 'PROJECTS', description: 'Modify project details and objectives' },
  { code: 'project:approve', module: 'PROJECTS', description: 'Approve project workflow stages' },
  { code: 'alignment:edit', module: 'GIS', description: 'Create and edit infrastructure alignments' },
  { code: 'gis:import', module: 'GIS', description: 'Import GeoJSON/KML/Shapefile datasets' },
  { code: 'parcel:verify', module: 'REVENUE', description: 'Verify cadastral parcels and ownership records' },
  { code: 'acquisition:manage', module: 'LAND_ACQ', description: 'Advance land acquisition stages' },
  { code: 'legal:review', module: 'LEGAL', description: 'Log legal cases, stay orders, and clearances' },
  { code: 'finance:manage', module: 'FINANCE', description: 'Update budgets, contractor bills, and compensation' },
  { code: 'document:verify', module: 'DOCUMENTS', description: 'Verify AI OCR extractions against source documents' },
  { code: 'field:submit', module: 'FIELD', description: 'Submit mobile GPS field surveys' },
  { code: 'audit:view', module: 'AUDIT', description: 'Inspect immutable system audit logs' },
  { code: 'report:export', module: 'REPORTS', description: 'Export PDF and CSV official reports' },
];

async function seed() {
  console.log('🌱 Starting InfraSetu database seed...');

  // 1. Seed Roles
  const insertedRoles = await db
    .insert(roles)
    .values(SYSTEM_ROLES)
    .onConflictDoNothing()
    .returning();

  const allRoles = insertedRoles.length > 0 ? insertedRoles : await db.select().from(roles);
  const roleMap = new Map(allRoles.map((r) => [r.code, r.id]));

  // 2. Seed Permissions
  const insertedPerms = await db
    .insert(permissions)
    .values(SYSTEM_PERMISSIONS)
    .onConflictDoNothing()
    .returning();

  const allPerms = insertedPerms.length > 0 ? insertedPerms : await db.select().from(permissions);
  const permMap = new Map(allPerms.map((p) => [p.code, p.id]));

  // Grant all permissions to SUPER_ADMIN & PLATFORM_ADMIN
  for (const adminCode of ['SUPER_ADMIN', 'PLATFORM_ADMIN']) {
    const rId = roleMap.get(adminCode);
    if (rId) {
      for (const p of allPerms) {
        await db
          .insert(rolePermissions)
          .values({ roleId: rId, permissionId: p.id })
          .onConflictDoNothing();
      }
    }
  }

  // Grant role-specific permissions
  const roleGrants: Record<string, string[]> = {
    DEPARTMENT_HEAD: ['project:approve', 'report:export', 'audit:view'],
    DISTRICT_OFFICER: ['project:approve', 'acquisition:manage', 'report:export'],
    PROJECT_DIRECTOR: ['project:create', 'project:edit', 'project:approve', 'alignment:edit', 'report:export'],
    PROJECT_MANAGER: ['project:create', 'project:edit', 'document:verify', 'report:export'],
    ENGINEER: ['project:create', 'project:edit', 'alignment:edit', 'report:export'],
    SURVEY_OFFICER: ['gis:import', 'parcel:verify', 'field:submit', 'report:export'],
    REVENUE_OFFICER: ['parcel:verify', 'document:verify', 'report:export'],
    LA_OFFICER: ['acquisition:manage', 'document:verify', 'report:export'],
    LEGAL_OFFICER: ['legal:review', 'document:verify', 'report:export'],
    FINANCE_OFFICER: ['finance:manage', 'report:export'],
    ENV_REVIEWER: ['project:edit', 'report:export'],
    FIELD_INSPECTOR: ['field:submit'],
    AUDITOR: ['audit:view', 'report:export'],
    READ_ONLY_REVIEWER: ['report:export'],
  };

  for (const [rCode, pCodes] of Object.entries(roleGrants)) {
    const rId = roleMap.get(rCode);
    if (!rId) continue;
    for (const pCode of pCodes) {
      const pId = permMap.get(pCode);
      if (pId) {
        await db
          .insert(rolePermissions)
          .values({ roleId: rId, permissionId: pId })
          .onConflictDoNothing();
      }
    }
  }

  // 3. Seed 9 Departments & Configurations
  const deptMap = new Map<string, string>();

  for (const dept of MASTER_DEPARTMENTS) {
    const [createdDept] = await db
      .insert(departments)
      .values({
        code: dept.code,
        name: dept.name,
        tamilName: dept.tamilName,
        shortName: dept.shortName,
        overview: dept.overview,
        mainObjective: dept.mainObjective,
        displayOrder: dept.displayOrder,
        isActive: true,
      })
      .onConflictDoNothing()
      .returning();

    const deptRecord =
      createdDept ??
      (await db.query.departments.findFirst({ where: (d, { eq }) => eq(d.code, dept.code) }));

    if (!deptRecord) continue;
    deptMap.set(dept.code, deptRecord.id);

    // Seed Department Categories
    const existingCats = await db.query.projectCategories.findMany({
      where: (c, { eq }) => eq(c.departmentId, deptRecord.id),
    });

    if (existingCats.length === 0) {
      await db.insert(projectCategories).values(
        dept.categories.map((cat) => ({
          departmentId: deptRecord.id,
          code: cat.code,
          name: cat.name,
          defaultGeometryType: cat.defaultGeometryType,
          description: cat.description,
          isActive: true,
        }))
      );
    }

    // Seed Dynamic Department Configuration
    await db
      .insert(departmentConfigurations)
      .values({
        departmentId: deptRecord.id,
        technicalFieldsSchema: dept.technicalFieldsSchema,
        workflowStagesTemplate: dept.workflowStagesTemplate,
        milestonesTemplate: dept.milestonesTemplate,
        objectiveTemplate: dept.objectiveTemplate,
        enabledGisLayers: dept.enabledGisLayers,
        sidebarModules: dept.sidebarModules,
        reportTemplates: dept.reportTemplates,
      })
      .onConflictDoNothing();
  }

  // 4. Seed Verifiable Configurable Technical Standards (Section 24)
  await db
    .insert(technicalStandards)
    .values([
      {
        departmentId: deptMap.get('HIGHWAYS'),
        ruleName: 'IRC:SP:84-2019 — Manual of Specifications & Standards for Four Laning of Highways',
        issuingAuthority: 'Indian Roads Congress (IRC) / MoRTH',
        sourceUrlOrReference: 'https://morth.nic.in / IRC:SP:84-2019 (Configurable Reference)',
        versionOrNotificationNo: 'IRC:SP:84-2019',
        effectiveDate: '2019-01-01',
        jurisdiction: 'India / Tamil Nadu',
        ruleParameters: { standardLaneWidthM: 3.5, pavedShoulderWidthM: 1.5, medianWidthM: 4.5 },
        verificationStatus: 'UNVERIFIED',
      },
      {
        departmentId: deptMap.get('LEGAL_LAND_ACQ'),
        ruleName: 'Right to Fair Compensation and Transparency in Land Acquisition, Rehabilitation and Resettlement Act',
        issuingAuthority: 'Ministry of Law and Justice, Government of India',
        sourceUrlOrReference: 'Act No. 30 of 2013 (Configurable Statutory Template)',
        versionOrNotificationNo: 'Act 30 of 2013',
        effectiveDate: '2014-01-01',
        jurisdiction: 'India / Tamil Nadu',
        ruleParameters: { requiresSocialImpactAssessment: true, noticePeriodDays: 60 },
        verificationStatus: 'VERIFIED',
        verifiedDate: new Date(),
      },
    ])
    .onConflictDoNothing();

  // 5. Seed Clearly-Labelled Demo User Accounts (Password: Demo@1234)
  const passwordHash = await bcrypt.hash('Demo@1234', 10);

  const demoUsers = [
    {
      employeeCode: 'DEMO-ADM-001',
      fullName: 'Demo Super Administrator',
      email: 'admin@infrasetu.demo',
      designation: 'State Platform Administrator (Demo)',
      roleCode: 'SUPER_ADMIN',
      deptCode: 'HIGHWAYS',
      district: 'Chennai',
    },
    {
      employeeCode: 'DEMO-HWY-101',
      fullName: 'Aravindhan K (Demo Engineer)',
      email: 'engineer.highways@infrasetu.demo',
      designation: 'Assistant Divisional Engineer (Demo)',
      roleCode: 'ENGINEER',
      deptCode: 'HIGHWAYS',
      district: 'Thiruvallur',
    },
    {
      employeeCode: 'DEMO-REV-201',
      fullName: 'Meenakshi S (Demo Survey Officer)',
      email: 'survey.revenue@infrasetu.demo',
      designation: 'Taluk Deputy Inspector of Survey (Demo)',
      roleCode: 'SURVEY_OFFICER',
      deptCode: 'REVENUE_SURVEY',
      district: 'Thiruvallur',
    },
    {
      employeeCode: 'DEMO-LA-301',
      fullName: 'Karthikeyan R (Demo LA Officer)',
      email: 'la.officer@infrasetu.demo',
      designation: 'Special Tahsildar - Land Acquisition (Demo)',
      roleCode: 'LA_OFFICER',
      deptCode: 'LEGAL_LAND_ACQ',
      district: 'Thiruvallur',
    },
    {
      employeeCode: 'DEMO-FIN-401',
      fullName: 'Priyadharshini V (Demo Finance Officer)',
      email: 'finance@infrasetu.demo',
      designation: 'Accounts & Treasury Monitoring Officer (Demo)',
      roleCode: 'FINANCE_OFFICER',
      deptCode: 'FINANCE_TREASURY',
      district: 'Chennai',
    },
    {
      employeeCode: 'DEMO-FLD-501',
      fullName: 'Senthilnathan M (Demo Field Inspector)',
      email: 'field@infrasetu.demo',
      designation: 'Field Surveyor & Inspector (Demo)',
      roleCode: 'FIELD_INSPECTOR',
      deptCode: 'HIGHWAYS',
      district: 'Thiruvallur',
    },
  ];

  for (const u of demoUsers) {
    const rId = roleMap.get(u.roleCode);
    if (!rId) continue;
    await db
      .insert(users)
      .values({
        employeeCode: u.employeeCode,
        fullName: u.fullName,
        email: u.email,
        passwordHash,
        designation: u.designation,
        roleId: rId,
        departmentId: deptMap.get(u.deptCode) ?? null,
        assignedDistrict: u.district,
        isDemoAccount: true,
        isActive: true,
      })
      .onConflictDoNothing();
  }

  // 6. Seed Demonstration Cadastral Dataset & Sample Parcels (Kavaraipettai, Thiruvallur)
  const existingParcel = await db.query.parcels.findFirst();
  if (!existingParcel) {
    const [demoDataset] = await db
      .insert(datasets)
      .values({
        name: 'DEMO_DATA — Kavaraipettai Sample Cadastral Block (Thiruvallur)',
        layerCategory: 'CADASTRAL',
        sourceType: 'DEMO_DATA',
        sourceReference: 'InfraSetu Synthetic Demonstration Cadastral Dataset (Not Official Revenue Data)',
        datasetDate: '2026-01-15',
        crsEpsg: 4326,
        recordCount: 4,
        verificationStatus: 'UNVERIFIED',
      })
      .returning();

    // Insert 4 contiguous demonstration parcels near NH-16 Kavaraipettai (13.3635 N, 80.1450 E)
    const sampleParcels = [
      {
        code: 'DEMO-TN-TVL-GMD-KVP-101/1',
        survey: '101',
        sub: '1',
        patta: 'DEMO-PATTA-401',
        classif: 'Dry Agricultural (Punja)',
        area: '14250.00',
        owner: 'Demo Landowner A (Demonstration Record)',
        wkt: 'MULTIPOLYGON(((80.1440 13.3630, 80.1452 13.3630, 80.1452 13.3640, 80.1440 13.3640, 80.1440 13.3630)))',
      },
      {
        code: 'DEMO-TN-TVL-GMD-KVP-101/2',
        survey: '101',
        sub: '2',
        patta: 'DEMO-PATTA-402',
        classif: 'Wet Agricultural (Nanja)',
        area: '12800.00',
        owner: 'Demo Landowner B (Demonstration Record)',
        wkt: 'MULTIPOLYGON(((80.1452 13.3630, 80.1464 13.3630, 80.1464 13.3640, 80.1452 13.3640, 80.1452 13.3630)))',
      },
      {
        code: 'DEMO-TN-TVL-GMD-KVP-102/1',
        survey: '102',
        sub: '1',
        patta: 'DEMO-GOVT-PORAMBOKE',
        classif: 'Government Poramboke (Road Margin)',
        area: '9600.00',
        owner: 'Government Land — Demo Record (Subject to Revenue Verification)',
        wkt: 'MULTIPOLYGON(((80.1464 13.3630, 80.1476 13.3630, 80.1476 13.3640, 80.1464 13.3640, 80.1464 13.3630)))',
      },
      {
        code: 'DEMO-TN-TVL-GMD-KVP-103/1A',
        survey: '103',
        sub: '1A',
        patta: 'DEMO-PATTA-409',
        classif: 'Residential / Natham',
        area: '11400.00',
        owner: 'Demo Landowner C (Demonstration Record)',
        wkt: 'MULTIPOLYGON(((80.1476 13.3630, 80.1488 13.3630, 80.1488 13.3640, 80.1476 13.3640, 80.1476 13.3630)))',
      },
    ];

    for (const p of sampleParcels) {
      const [insertedParcel] = await db
        .insert(parcels)
        .values({
          parcelCode: p.code,
          district: 'Thiruvallur',
          taluk: 'Gummidipoondi',
          revenueVillage: 'Kavaraipettai',
          surveyNumber: p.survey,
          subdivisionNumber: p.sub,
          pattaNumber: p.patta,
          landClassification: p.classif,
          recordedAreaSqm: p.area,
          surveyedAreaSqm: p.area,
          geom: sql`ST_GeomFromText(${p.wkt}, 4326)`,
          datasetId: demoDataset.id,
          recordSource: 'DEMO_DATA — Synthetic Training Cadastral Layer',
          recordDate: '2026-01-15',
          verificationStatus: 'UNVERIFIED',
          dataRecordType: 'DEMO_DATA',
        })
        .returning();

      if (insertedParcel) {
        await db.insert(parcelOwners).values({
          parcelId: insertedParcel.id,
          ownerName: p.owner,
          pattaReference: p.patta,
          recordSource: 'DEMO_DATA — Synthetic Revenue Record (Not Official)',
          recordDate: '2026-01-15',
          verificationStatus: 'UNVERIFIED',
          dataRecordType: 'DEMO_DATA',
        });
      }
    }
  }

  console.log('✅ InfraSetu database seeded successfully!');
  console.log('   Demo Login Credentials (Password: Demo@1234):');
  console.log('   - Super Admin:      admin@infrasetu.demo');
  console.log('   - Highway Engineer: engineer.highways@infrasetu.demo');
  console.log('   - Survey Officer:   survey.revenue@infrasetu.demo');
  console.log('   - LA Officer:       la.officer@infrasetu.demo');
  console.log('   - Finance Officer:  finance@infrasetu.demo');
  console.log('   - Field Inspector:  field@infrasetu.demo');
}

seed()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });