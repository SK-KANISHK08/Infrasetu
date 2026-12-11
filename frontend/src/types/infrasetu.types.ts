export interface UserProfile {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  designation: string;
  roleCode: string;
  roleName: string;
  departmentId: string | null;
  department?: {
    id: string;
    code: string;
    name: string;
    shortName: string;
  } | null;
  assignedDistrict: string | null;
  isDemoAccount: boolean;
  permissions: string[];
}

export interface DemoAccountOption {
  email: string;
  fullName: string;
  designation: string;
  roleCode: string;
  roleName: string;
  departmentName: string | null;
  assignedDistrict: string | null;
}

export interface TechFieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'date';
  unit?: string;
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface DepartmentCategory {
  id: string;
  departmentId: string;
  code: string;
  name: string;
  defaultGeometryType: string;
  description?: string;
}

export interface DepartmentConfig {
  id: string;
  code: string;
  name: string;
  tamilName?: string;
  shortName: string;
  overview: string;
  mainObjective: string;
  displayOrder: number;
  categories: DepartmentCategory[];
  configuration: {
    technicalFieldsSchema: TechFieldDefinition[];
    workflowStagesTemplate: {
      stageOrder: number;
      stageName: string;
      requiredRoleCode: string;
    }[];
    milestonesTemplate: string[];
    objectiveTemplate: {
      capacityHint: string;
      beneficiaryHint: string;
      outcomeHint: string;
    };
    enabledGisLayers: string[];
    sidebarModules: string[];
    reportTemplates: string[];
  } | null;
}

export interface ProjectSummary {
  id: string;
  projectCode: string;
  title: string;
  departmentId: string;
  departmentName: string;
  departmentCode: string;
  categoryId: string;
  categoryName: string;
  defaultGeometryType: string;
  description: string;
  state: string;
  district: string;
  taluk: string;
  villageOrLocalBody?: string;
  startLat?: string;
  startLng?: string;
  endLat?: string;
  endLng?: string;
  estimatedCostInr: string;
  fundingSource: string;
  executingAuthority: string;
  status: string;
  priority: string;
  technicalDetails: Record<string, unknown>;
  dataRecordType: string;
  createdAt: string;
}

export interface AffectedParcelItem {
  id: string;
  projectId: string;
  alignmentId: string;
  parcelId: string;
  parcelCode: string;
  district: string;
  taluk: string;
  revenueVillage: string;
  surveyNumber: string;
  subdivisionNumber?: string;
  pattaNumber?: string;
  landClassification: string;
  dataRecordType: string;
  originalAreaSqm: string;
  affectedAreaSqm: string;
  remainingAreaSqm: string;
  affectedPercentage: string;
  calculationMethod: string;
  visualStatusColor: 'RED' | 'GREEN' | 'AMBER' | 'PURPLE' | 'GREY';
  acquisitionStatus: string;
  technicalReviewStatus: string;
  intersectedGeoJson?: any;
  remainingGeoJson?: any;
}
