export interface TechFieldDefinition {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'date';
  unit?: string;
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface DepartmentBlueprint {
  code: string;
  name: string;
  tamilName: string;
  shortName: string;
  displayOrder: number;
  overview: string;
  mainObjective: string;
  categories: {
    code: string;
    name: string;
    defaultGeometryType: string;
    description: string;
  }[];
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
}

export const MASTER_DEPARTMENTS: DepartmentBlueprint[] = [
  {
    code: 'HIGHWAYS',
    name: 'Highways Department & National Highways',
    tamilName: 'நெடுஞ்சாலைத் துறை மற்றும் தேசிய நெடுஞ்சாலைகள்',
    shortName: 'Highways & NH',
    displayOrder: 1,
    overview:
      'Plans, develops, widens, strengthens, and monitors state highways, major district roads, expressways, bypasses, and national highway corridors.',
    mainObjective:
      'Develop safe, high-capacity road and national highway corridors with accurate alignment engineering, chainage tracking, and corridor land management.',
    categories: [
      { code: 'NEW_HIGHWAY', name: 'New Highway / National Highway Construction', defaultGeometryType: 'ROAD_ALIGNMENT', description: 'Greenfield state or national highway corridor development' },
      { code: 'HIGHWAY_WIDENING', name: 'Existing Highway Widening (2/4/6/8-Lane)', defaultGeometryType: 'ROAD_ALIGNMENT', description: 'Brownfield carriageway expansion and shoulder strengthening' },
      { code: 'BYPASS_CORRIDOR', name: 'Highway Bypass & Economic Corridor', defaultGeometryType: 'ROAD_ALIGNMENT', description: 'Congestion-relief bypass and access-controlled corridors' },
      { code: 'BRIDGE_FLYOVER', name: 'Major Bridge, Culvert, Flyover & Interchange', defaultGeometryType: 'POINT', description: 'Grade separators, river bridges, and major junctions' },
      { code: 'ROAD_SAFETY_REHAB', name: 'Road Strengthening, Realignment & Safety Improvement', defaultGeometryType: 'ROAD_ALIGNMENT', description: 'Curve realignment, blackspot rectification, and rural-urban connectivity' },
    ],
    technicalFieldsSchema: [
      { key: 'highwayClassification', label: 'Highway / Road Classification', type: 'select', required: true, options: ['National Highway (NH)', 'Expressway', 'State Highway (SH)', 'Major District Road (MDR)', 'Other District Road (ODR)'] },
      { key: 'highwayNumber', label: 'Highway / Package Number', type: 'text', required: true, placeholder: 'e.g., NH-16 / SH-50A Pkg-II' },
      { key: 'startingChainage', label: 'Starting Chainage (km)', type: 'text', required: true, placeholder: 'e.g., Km 12+400' },
      { key: 'endingChainage', label: 'Ending Chainage (km)', type: 'text', required: true, placeholder: 'e.g., Km 38+900' },
      { key: 'existingLengthKm', label: 'Existing Road Length', type: 'number', unit: 'km', required: true },
      { key: 'proposedLengthKm', label: 'Proposed Road Length', type: 'number', unit: 'km', required: true },
      { key: 'laneConfiguration', label: 'Lane Configuration', type: 'select', required: true, options: ['2-Lane with Paved Shoulders', '4-Lane Divided', '6-Lane Divided', '8-Lane Access Controlled'] },
      { key: 'existingCarriagewayWidthM', label: 'Existing Carriageway Width', type: 'number', unit: 'm', required: false },
      { key: 'proposedRowWidthM', label: 'Proposed Right-of-Way (RoW) Width', type: 'number', unit: 'm', required: true },
      { key: 'surfaceType', label: 'Pavement / Surface Type', type: 'select', required: true, options: ['Bituminous Concrete (BC)', 'Dense Bituminous Macadam (DBM)', 'Cement Concrete (Rigid Pavement)'] },
      { key: 'designSpeedKmph', label: 'Design Speed', type: 'number', unit: 'km/h', required: true },
      { key: 'trafficVolumePcu', label: 'Traffic Volume (AADT / PCU)', type: 'number', unit: 'PCU/day', required: false },
      { key: 'implementationModel', label: 'Implementation Model', type: 'select', required: true, options: ['EPC', 'HAM (Hybrid Annuity)', 'BOT (Toll)', 'State Capital Budget'] },
      { key: 'dprStatus', label: 'DPR Preparation Status', type: 'select', required: true, options: ['Not Started', 'Draft Prepared', 'Under Technical Scrutiny', 'Approved'] },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Corridor Proposal & Alignment Selection', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 2, stageName: 'DPR & Geometric Design Review', requiredRoleCode: 'PROJECT_DIRECTOR' },
      { stageOrder: 3, stageName: 'Cadastral RoW & Parcel Impact Verification', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Environmental & Utility Shifting Screening', requiredRoleCode: 'ENV_REVIEWER' },
      { stageOrder: 5, stageName: 'Financial Package Sanction', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 6, stageName: 'Administrative Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Topographical & Traffic Survey',
      'Detailed Project Report (DPR)',
      'Alignment & Geometric Approval',
      'Land Acquisition & RoW Handover',
      'Utility Shifting (Power/Water)',
      'Earthwork & Sub-base Construction',
      'Pavement & Structures Completion',
      'Road Safety Audit & Commissioning',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify lane configuration, PCU traffic capacity, and design speed',
      beneficiaryHint: 'Specify daily commuters, freight corridors, and villages/towns connected',
      outcomeHint: 'Specify travel-time reduction, congestion relief, and safety improvements',
    },
    enabledGisLayers: ['EXISTING_ROADS', 'STATE_HIGHWAYS', 'BRIDGES_CULVERTS', 'CADASTRAL_PARCELS', 'WATER_BODIES', 'FOREST_AREAS', 'SETTLEMENTS'],
    sidebarModules: ['Overview', 'Highway Projects', 'Alignment & Route Planner', 'Chainage Tracker', 'Land Requirements', 'Utility Shifting', 'Field Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Road Project Feasibility Report', 'Alignment Comparison Report', 'Traffic Assessment Report', 'Land Requirement & Affected Parcel Report', 'Chainage Construction Progress Report'],
  },
  {
    code: 'RAILWAYS',
    name: 'Indian Railways / Railway Infrastructure',
    tamilName: 'ரயில்வே உள்கட்டமைப்பு',
    shortName: 'Railways',
    displayOrder: 2,
    overview:
      'Supports planning and monitoring of new railway lines, track doubling/tripling, electrification, station redevelopment, ROB/RUBs, and freight terminals.',
    mainObjective:
      'Expand rail network capacity, eliminate level crossings, and monitor railway corridor land requirements without highway road-geometry assumptions.',
    categories: [
      { code: 'NEW_RAIL_LINE', name: 'New Railway Line Construction', defaultGeometryType: 'RAILWAY_ALIGNMENT', description: 'New broad-gauge rail connectivity corridor' },
      { code: 'TRACK_DOUBLING_TRIPLING', name: 'Railway Track Doubling / Tripling', defaultGeometryType: 'RAILWAY_ALIGNMENT', description: 'Line capacity augmentation along existing routes' },
      { code: 'TRACK_ELECTRIFICATION', name: 'Track Electrification & Signalling', defaultGeometryType: 'RAILWAY_ALIGNMENT', description: '25kV AC overhead electrification and modernization' },
      { code: 'STATION_REDEV', name: 'Station Development / Redevelopment', defaultGeometryType: 'POLYGON', description: 'Passenger terminal modernization and yard expansion' },
      { code: 'ROB_RUB_BRIDGE', name: 'Railway Overbridge (ROB), Underpass (RUB) & Major Bridge', defaultGeometryType: 'POINT', description: 'Level crossing elimination structures' },
    ],
    technicalFieldsSchema: [
      { key: 'railwayZone', label: 'Railway Zone', type: 'text', required: true, placeholder: 'e.g., Southern Railway (SR)' },
      { key: 'division', label: 'Railway Division', type: 'text', required: true, placeholder: 'e.g., Chennai Division' },
      { key: 'routeSection', label: 'Route Section', type: 'text', required: true, placeholder: 'e.g., Chennai Beach - Gudur Section' },
      { key: 'startingStation', label: 'Starting Station (Code)', type: 'text', required: true },
      { key: 'endingStation', label: 'Ending Station (Code)', type: 'text', required: true },
      { key: 'existingTrackLengthKm', label: 'Existing Track Length', type: 'number', unit: 'km', required: true },
      { key: 'proposedTrackLengthKm', label: 'Proposed Track Length', type: 'number', unit: 'km', required: true },
      { key: 'numberOfTracks', label: 'Proposed Number of Tracks', type: 'select', required: true, options: ['Single Line', 'Double Line', 'Triple Line', 'Quadruple Line'] },
      { key: 'gaugeType', label: 'Gauge Type', type: 'select', required: true, options: ['Broad Gauge (1676 mm)', 'Metre Gauge (1000 mm)', 'Standard Gauge (1435 mm)'] },
      { key: 'electrificationStatus', label: 'Electrification Status', type: 'select', required: true, options: ['Electrified (25kV AC)', 'Proposed for Electrification', 'Non-Electrified'] },
      { key: 'levelCrossingsCount', label: 'Level Crossings Affected / Eliminated', type: 'number', required: false },
      { key: 'majorBridgesCount', label: 'Major Bridges & Tunnels Count', type: 'number', required: false },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Engineering-cum-Traffic Survey Review', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 2, stageName: 'Track Alignment & Yard Layout Approval', requiredRoleCode: 'PROJECT_DIRECTOR' },
      { stageOrder: 3, stageName: 'Railway Land & Cadastral Verification', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Financial Sanction (Pink Book / Capital)', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 5, stageName: 'Divisional / Zonal Administrative Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Final Location Survey (FLS)',
      'Alignment & Station Yard Plan Approval',
      'Land Acquisition & Parcel Handover',
      'Formation, Earthwork & Major Bridges',
      'Track Linking & Ballasting',
      'Overhead Electrification & Signalling',
      'CRS (Commissioner of Railway Safety) Inspection',
      'Line Commissioning',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify line capacity (trains/day), axle load, and station passenger handling',
      beneficiaryHint: 'Specify rail passengers, industrial freight clusters, and regional towns',
      outcomeHint: 'Specify decongestion, freight transit speed, and level-crossing safety gains',
    },
    enabledGisLayers: ['EXISTING_RAILWAYS', 'RAILWAY_STATIONS', 'LEVEL_CROSSINGS', 'BRIDGES_CULVERTS', 'CADASTRAL_PARCELS', 'WATER_BODIES'],
    sidebarModules: ['Overview', 'Railway Projects', 'Track Corridor Planner', 'Stations & Crossings', 'Land Requirements', 'Field Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Railway Alignment Report', 'Station Development Report', 'Track Expansion Report', 'Railway Crossing Report', 'Land Requirement Report'],
  },
  {
    code: 'METRO_RAIL',
    name: 'Metro Rail Infrastructure',
    tamilName: 'மெட்ரோ ரயில் உள்கட்டமைப்பு',
    shortName: 'Metro Rail',
    displayOrder: 3,
    overview:
      'Supports urban mass rapid transit planning, elevated and underground metro corridors, interchange stations, depots, and utility relocation.',
    mainObjective:
      'Plan engineering-defined urban transit alignments independent of road networks, analyze station catchment areas, and track multi-package metro delivery.',
    categories: [
      { code: 'ELEVATED_METRO', name: 'Elevated Metro Corridor', defaultGeometryType: 'METRO_ALIGNMENT', description: 'Viaduct-supported urban rapid transit corridor' },
      { code: 'UNDERGROUND_METRO', name: 'Underground Metro & Tunnelling', defaultGeometryType: 'METRO_ALIGNMENT', description: 'TBM twin-tunnel and cut-and-cover station construction' },
      { code: 'INTERCHANGE_STATION', name: 'Metro & Multi-Modal Interchange Station', defaultGeometryType: 'POLYGON', description: 'Integration hub with suburban rail and bus terminals' },
      { code: 'METRO_DEPOT', name: 'Stabling Yard & Maintenance Depot', defaultGeometryType: 'POLYGON', description: 'Rolling stock maintenance and operations control center' },
      { code: 'METRO_UTILITY_RELOC', name: 'Metro Utility Relocation & TOD', defaultGeometryType: 'METRO_ALIGNMENT', description: 'Pre-construction utility diversion and transit-oriented development' },
    ],
    technicalFieldsSchema: [
      { key: 'corridorNumber', label: 'Corridor Number / Code', type: 'text', required: true, placeholder: 'e.g., Corridor-4 (Light House - Poonamallee)' },
      { key: 'startingStation', label: 'Starting Terminal Station', type: 'text', required: true },
      { key: 'endingStation', label: 'Ending Terminal Station', type: 'text', required: true },
      { key: 'corridorLengthKm', label: 'Total Corridor Length', type: 'number', unit: 'km', required: true },
      { key: 'alignmentType', label: 'Grade Classification', type: 'select', required: true, options: ['Elevated', 'Underground', 'At-Grade', 'Mixed (Elevated + Underground)'] },
      { key: 'elevatedStationsCount', label: 'Elevated Stations Count', type: 'number', required: false },
      { key: 'undergroundStationsCount', label: 'Underground Stations Count', type: 'number', required: false },
      { key: 'depotLocation', label: 'Depot Location', type: 'text', required: false },
      { key: 'estimatedDailyRidership', label: 'Projected Daily Ridership', type: 'number', unit: 'passengers/day', required: true },
      { key: 'constructionPackage', label: 'Construction Package ID', type: 'text', required: false },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Urban Transit Alignment & Station Spacing Review', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 2, stageName: 'Underground Utility & Traffic Diversion Review', requiredRoleCode: 'PROJECT_MANAGER' },
      { stageOrder: 3, stageName: 'Station Box & Depot Land Verification', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Project Finance & Multilateral Funding Review', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 5, stageName: 'Managing Director / Board Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Geotechnical Investigation & Utility Mapping',
      'Alignment & Station Box Freeze',
      'Land Acquisition for Stations & Depot',
      'Piling, Pier & Viaduct / TBM Tunnelling',
      'Station Civil & Architectural Works',
      'Track Laying, Traction & Signalling (CBTC)',
      'Rolling Stock Trial Runs & CMRS Certification',
      'Commercial Operations Launch',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify peak-hour peak-direction traffic (PHPDT) and train headway',
      beneficiaryHint: 'Specify urban commuter catchment radius (500m-1km) and transit hubs linked',
      outcomeHint: 'Specify road congestion reduction, modal shift, and emission savings',
    },
    enabledGisLayers: ['METRO_ROUTES', 'EXISTING_RAILWAYS', 'EXISTING_ROADS', 'BUILDINGS', 'CADASTRAL_PARCELS', 'ELECTRICITY_GRID'],
    sidebarModules: ['Overview', 'Metro Corridors', 'Alignment & Station Planner', 'Utility Conflicts', 'Land & Depot Parcels', 'Field Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Metro Corridor Feasibility Report', 'Station Accessibility & Catchment Report', 'Utility Conflict Report', 'Corridor Construction Report'],
  },
  {
    code: 'REVENUE_SURVEY',
    name: 'Revenue and Survey Department',
    tamilName: 'வருவாய் மற்றும் நில அளவைத் துறை',
    shortName: 'Revenue & Survey',
    displayOrder: 4,
    overview:
      'Manages authoritative land records, cadastral digitization, FMB sketches, subdivision verification, government poramboke land identification, and survey dispute resolution.',
    mainObjective:
      'Maintain accurate, auditable cadastral parcel boundaries and verified land-record references across all infrastructure projects without inferring ownership from imagery.',
    categories: [
      { code: 'CADASTRAL_DIGITIZATION', name: 'Village Map & Cadastral Digitization', defaultGeometryType: 'POLYGON', description: 'Georeferencing FMB and village cadastral maps' },
      { code: 'RESURVEY_VERIFICATION', name: 'Land Resurvey & Boundary Verification', defaultGeometryType: 'POLYGON', description: 'Field measurement verification and area mismatch resolution' },
      { code: 'SUBDIVISION_MAPPING', name: 'Parcel Subdivision & Mutation Workflow', defaultGeometryType: 'POLYGON', description: 'Splitting survey numbers for infrastructure acquisition' },
      { code: 'GOVT_LAND_IDENTIFICATION', name: 'Government Land Identification & Encroachment Inspection', defaultGeometryType: 'POLYGON', description: 'Identifying Poramboke / Government land parcels' },
      { code: 'LAND_ACQ_SURVEY', name: 'Joint Land Acquisition Survey', defaultGeometryType: 'POLYGON', description: 'Peg-marking and corridor boundary verification with requesting departments' },
    ],
    technicalFieldsSchema: [
      { key: 'revenueVillage', label: 'Revenue Village', type: 'text', required: true },
      { key: 'surveyNumberRange', label: 'Survey Number(s) Covered', type: 'text', required: true, placeholder: 'e.g., S.No. 101 to 148' },
      { key: 'totalParcelsCount', label: 'Total Parcels in Scope', type: 'number', required: true },
      { key: 'landRecordSystemSource', label: 'Authoritative Record Source', type: 'select', required: true, options: ['Tamil Nilam / Collabland Import', 'FMB Register Digitization', 'Manual Village A-Register Verification', 'Demonstration Dataset'] },
      { key: 'surveyInstrumentMethod', label: 'Survey Method', type: 'select', required: true, options: ['DGPS / Rover Survey', 'Total Station (ETS)', 'Chain & Cross-Staff', 'GIS Digitization'] },
      { key: 'fmbAvailable', label: 'FMB Sketches Digitized', type: 'boolean', required: true },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Cadastral Data & FMB Upload', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 2, stageName: 'Geometry Topology & Overlap Validation', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 3, stageName: 'A-Register / Patta Cross-Verification', requiredRoleCode: 'REVENUE_OFFICER' },
      { stageOrder: 4, stageName: 'Tahsildar / District Revenue Approval', requiredRoleCode: 'DISTRICT_OFFICER' },
    ],
    milestonesTemplate: [
      'Village Map & FMB Collection',
      'Spatial Digitization & CRS Validation',
      'Area Mismatch & Overlap Audit',
      'Field Peg-Marking & Verification',
      'Authorized Land Record Linking',
      'Village Cadastral Register Publication',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify total hectares/acres and number of survey subdivisions verified',
      beneficiaryHint: 'Specify requesting infrastructure departments and revenue village landowners',
      outcomeHint: 'Specify boundary accuracy, dispute resolution, and clean land-record readiness',
    },
    enabledGisLayers: ['CADASTRAL_PARCELS', 'ADMINISTRATIVE_BOUNDARIES', 'WATER_BODIES', 'FOREST_AREAS', 'EXISTING_ROADS'],
    sidebarModules: ['Overview', 'Survey Projects', 'Cadastral Map & Import', 'Parcel Verification', 'Boundary Mismatches', 'Field Surveys', 'Reports'],
    reportTemplates: ['Village Cadastral Report', 'Survey Number Register', 'Boundary & Area Mismatch Report', 'Land-Record Verification Report'],
  },
  {
    code: 'WATER_RESOURCES',
    name: 'Water Resources Department',
    tamilName: 'நீர்வளத் துறை',
    shortName: 'Water Resources',
    displayOrder: 5,
    overview:
      'Plans and monitors dams, reservoirs, irrigation canals, river restoration, flood-protection embankments, and basin water-conservation infrastructure.',
    mainObjective:
      'Protect water bodies, map watersheds and canal alignments accurately, and screen floodplains using validated hydrological references.',
    categories: [
      { code: 'CANAL_IRRIGATION', name: 'Irrigation Canal & Water-Transfer Infrastructure', defaultGeometryType: 'CANAL_ALIGNMENT', description: 'Main canals, distributaries, and inter-basin links' },
      { code: 'RESERVOIR_DAM', name: 'Dam Construction & Reservoir Rehabilitation', defaultGeometryType: 'RESERVOIR_POLYGON', description: 'Storage capacity augmentation and dam safety works' },
      { code: 'FLOOD_PROTECTION', name: 'Flood Protection & Riverbank Embankment', defaultGeometryType: 'CANAL_ALIGNMENT', description: 'Flood walls, bund strengthening, and drainage channels' },
      { code: 'RIVER_RESTORATION', name: 'River & Tank Restoration', defaultGeometryType: 'RESERVOIR_POLYGON', description: 'Desilting, bund restoration, and ecological rejuvenation' },
    ],
    technicalFieldsSchema: [
      { key: 'riverOrWaterBody', label: 'River / Reservoir / Tank Name', type: 'text', required: true },
      { key: 'basinName', label: 'River Basin Name', type: 'text', required: true, placeholder: 'e.g., Palar / Kosasthalaiyar Basin' },
      { key: 'subBasin', label: 'Sub-Basin', type: 'text', required: false },
      { key: 'catchmentAreaSqKm', label: 'Catchment Area', type: 'number', unit: 'sq.km', required: true },
      { key: 'storageCapacityMcft', label: 'Storage Capacity', type: 'number', unit: 'MCFT', required: false },
      { key: 'commandAreaHectares', label: 'Agricultural Command Area (Ayacut)', type: 'number', unit: 'hectares', required: false },
      { key: 'canalOrBankLengthKm', label: 'Canal / Flood Protection Length', type: 'number', unit: 'km', required: false },
      { key: 'hydrologicalStudyRef', label: 'Hydrological Study Reference', type: 'text', required: true, placeholder: 'Document ID or Unverified Draft' },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Hydrological & Basin Feasibility Review', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 2, stageName: 'Water-Spread & Floodplain Screening', requiredRoleCode: 'ENV_REVIEWER' },
      { stageOrder: 3, stageName: 'Submergence & Canal Land Parcel Assessment', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Financial Estimate Scrutiny', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 5, stageName: 'Chief Engineer / Government Sanction', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Hydrological & Topographical Survey',
      'Hydraulic Design & Alignment Freeze',
      'Environmental & Water-Spread Screening',
      'Land Acquisition for Canal / Submergence',
      'Earthwork, Lining & Headworks Construction',
      'Hydraulic Testing & Trial Release',
      'Irrigation / Flood Protection Commissioning',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify storage capacity (MCFT), discharge (cusecs), or ayacut area (hectares)',
      beneficiaryHint: 'Specify farming households, ayacut villages, or flood-vulnerable settlements',
      outcomeHint: 'Specify irrigation stabilization, groundwater recharge, or flood-risk mitigation',
    },
    enabledGisLayers: ['WATER_BODIES', 'RIVERS_CANALS', 'CADASTRAL_PARCELS', 'AGRICULTURAL_LAND', 'FOREST_AREAS', 'SETTLEMENTS'],
    sidebarModules: ['Overview', 'Water Projects', 'Canal & Basin Map', 'Water Sources', 'Floodplain Screening', 'Land Requirements', 'Field Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Water-Resource Feasibility Report', 'Catchment & Command Area Report', 'Flood-Risk Screening Report', 'Affected Land & Submergence Report'],
  },
  {
    code: 'POWER_ENERGY',
    name: 'Power and Energy Department',
    tamilName: 'மின்சாரம் மற்றும் எரிசக்தித் துறை',
    shortName: 'Power & Energy',
    displayOrder: 6,
    overview:
      'Plans and monitors high-voltage transmission corridors, substations, power generation facilities, solar/wind renewable parks, and distribution upgrades.',
    mainObjective:
      'Map transmission corridors, tower locations, and substations accurately while enforcing approved electrical safety standards and qualified engineering review.',
    categories: [
      { code: 'TRANSMISSION_LINE', name: 'EHV / HV Transmission Line Corridor', defaultGeometryType: 'TRANSMISSION_CORRIDOR', description: '110kV / 230kV / 400kV overhead transmission lines' },
      { code: 'SUBSTATION', name: 'Electrical Substation Construction / Augmentation', defaultGeometryType: 'POLYGON', description: 'AIS/GIS substations and power transformer bays' },
      { code: 'RENEWABLE_PARK', name: 'Solar / Wind Renewable Energy Park', defaultGeometryType: 'POLYGON', description: 'Utility-scale solar PV or wind evacuation infrastructure' },
      { code: 'UNDERGROUND_DIST', name: 'Underground Cabling & Rural Electrification', defaultGeometryType: 'TRANSMISSION_CORRIDOR', description: 'Storm-resilient underground distribution networks' },
    ],
    technicalFieldsSchema: [
      { key: 'voltageLevelKv', label: 'Voltage Level', type: 'select', required: true, options: ['11 kV', '33 kV', '110 kV', '230 kV', '400 kV', '765 kV'] },
      { key: 'generationOrSubstationMva', label: 'Generation / Substation Capacity', type: 'number', unit: 'MW / MVA', required: true },
      { key: 'routeLengthKm', label: 'Transmission / Cable Route Length', type: 'number', unit: 'km', required: false },
      { key: 'estimatedTowersCount', label: 'Estimated Tower / Pole Locations', type: 'number', required: false },
      { key: 'corridorRowMeters', label: 'Corridor Right-of-Way (RoW) Width', type: 'number', unit: 'm', required: true },
      { key: 'gridSubstationPoint', label: 'Grid Interconnection Point', type: 'text', required: true },
      { key: 'ceaStandardRef', label: 'CEA / TANGEDCO Safety Standard Ref', type: 'text', required: true, placeholder: 'e.g., CEA Safety Regulations (Verified Standard)' },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Load Flow & Corridor Route Proposal', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 2, stageName: 'Electrical Clearance & Utility Crossing Review', requiredRoleCode: 'PROJECT_DIRECTOR' },
      { stageOrder: 3, stageName: 'Substation Land & Tower RoW Assessment', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Capital Budget & Tariff Impact Review', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 5, stageName: 'Chief Engineer / Utility Board Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Check Survey & Tower Spotting',
      'CEA Electrical Clearance & RoW Notification',
      'Substation Land Acquisition / Tower Foundation',
      'Tower Erection & Equipment Installation',
      'Conductor Stringing & Grid Bay Integration',
      'Electrical Inspectorate (CEIG) Safety Approval',
      'Energization & Grid Commissioning',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify MVA transformation capacity, MW evacuation, and voltage class',
      beneficiaryHint: 'Specify industrial feeders, agricultural pumpsets, and domestic consumers served',
      outcomeHint: 'Specify voltage stability, transmission loss reduction, and renewable integration',
    },
    enabledGisLayers: ['ELECTRICITY_GRID', 'EXISTING_ROADS', 'EXISTING_RAILWAYS', 'CADASTRAL_PARCELS', 'FOREST_AREAS', 'BUILDINGS'],
    sidebarModules: ['Overview', 'Power Projects', 'Transmission & Tower Map', 'Substations', 'RoW & Utility Conflicts', 'Field Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Power Corridor Report', 'Substation Location Report', 'Right-of-Way (RoW) Report', 'Utility Crossing & Conflict Report'],
  },
  {
    code: 'HEALTH_HOSPITALS',
    name: 'Hospitals and Health Infrastructure',
    tamilName: 'மருத்துவமனைகள் மற்றும் சுகாதார உள்கட்டமைப்பு',
    shortName: 'Health & Hospitals',
    displayOrder: 7,
    overview:
      'Plans and monitors government hospitals, medical college hospitals, Primary Health Centres (PHCs), diagnostic labs, and emergency care facilities.',
    mainObjective:
      'Improve public healthcare accessibility and bed capacity through spatial catchment analysis while protecting patient privacy.',
    categories: [
      { code: 'NEW_GOVT_HOSPITAL', name: 'New District / Taluk Government Hospital', defaultGeometryType: 'BUILDING_FOOTPRINT', description: 'Multi-specialty inpatient and emergency hospital complex' },
      { code: 'PHC_CHC_HWC', name: 'Primary Health Centre (PHC) / CHC / Health & Wellness Centre', defaultGeometryType: 'BUILDING_FOOTPRINT', description: 'Primary and community outpatient healthcare units' },
      { code: 'MEDICAL_COLLEGE', name: 'Medical College & Tertiary Care Block', defaultGeometryType: 'POLYGON', description: 'Teaching hospital, trauma center, and academic blocks' },
      { code: 'HOSPITAL_EXPANSION', name: 'Hospital Expansion, ICU & Diagnostic Modernization', defaultGeometryType: 'BUILDING_FOOTPRINT', description: 'Additional wards, operation theatres, and oxygen/power infrastructure' },
    ],
    technicalFieldsSchema: [
      { key: 'facilityType', label: 'Healthcare Facility Category', type: 'select', required: true, options: ['Medical College Hospital', 'District Headquarters Hospital', 'Taluk Hospital', 'Community Health Centre (CHC)', 'Primary Health Centre (PHC)', 'Diagnostic / Trauma Centre'] },
      { key: 'siteAreaSqm', label: 'Total Site Area', type: 'number', unit: 'sq.m', required: true },
      { key: 'builtUpAreaSqm', label: 'Proposed Built-up Area', type: 'number', unit: 'sq.m', required: true },
      { key: 'existingBedCapacity', label: 'Existing Bed Capacity', type: 'number', unit: 'beds', required: false },
      { key: 'proposedBedCapacity', label: 'Proposed Bed Capacity', type: 'number', unit: 'beds', required: true },
      { key: 'icuBedsCount', label: 'Proposed ICU / HDU Beds', type: 'number', unit: 'beds', required: false },
      { key: 'operationTheatresCount', label: 'Operation Theatres Count', type: 'number', required: false },
      { key: 'departmentsCount', label: 'Clinical Departments Count', type: 'number', required: true },
      { key: 'emergencyAmbulanceBay', label: '24x7 Emergency & Ambulance Access', type: 'boolean', required: true },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Population Catchment & Site Suitability Review', requiredRoleCode: 'PROJECT_MANAGER' },
      { stageOrder: 2, stageName: 'Clinical Layout & PWD Building Design Review', requiredRoleCode: 'ENGINEER' },
      { stageOrder: 3, stageName: 'Site Land Ownership & Road Access Check', requiredRoleCode: 'SURVEY_OFFICER' },
      { stageOrder: 4, stageName: 'Health Infrastructure Budget Sanction', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 5, stageName: 'Directorate of Medical / Public Health Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Site Suitability & Catchment Assessment',
      'Architectural & Clinical Block Design',
      'Administrative & Financial Sanction',
      'Civil Structure & MEP Works',
      'Medical Gas, Fire Safety & Power Backup',
      'Biomedical Equipment Procurement & Installation',
      'Clinical Readiness & Fire/Safety Inspection',
      'Hospital Commissioning',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify total beds, ICU beds, operation theatres, and daily OPD capacity',
      beneficiaryHint: 'Specify target population catchment, rural blocks, and maternal/trauma patients',
      outcomeHint: 'Specify reduction in referral travel time and critical-care availability',
    },
    enabledGisLayers: ['HOSPITALS', 'SETTLEMENTS', 'EXISTING_ROADS', 'CADASTRAL_PARCELS', 'WATER_BODIES', 'ELECTRICITY_GRID'],
    sidebarModules: ['Overview', 'Hospital Projects', 'Catchment & Accessibility Map', 'Facility Capacity', 'Site Land Parcels', 'Readiness Inspections', 'Financials', 'Reports'],
    reportTemplates: ['Healthcare Infrastructure Gap Report', 'Facility Accessibility Report', 'Hospital Capacity & Equipment Report', 'Facility Readiness Checklist'],
  },
  {
    code: 'FINANCE_TREASURY',
    name: 'Finance and Treasury Department',
    tamilName: 'நிதி மற்றும் கருவூலத் துறை',
    shortName: 'Finance & Treasury',
    displayOrder: 8,
    overview:
      'Provides centralized budget allocation, expenditure monitoring, contractor bill verification, and land-compensation disbursement oversight across all departments.',
    mainObjective:
      'Monitor capital expenditure, budget utilization, and compensation releases with strict role-based controls without claiming live bank/treasury execution.',
    categories: [
      { code: 'DEPT_BUDGET_ALLOC', name: 'Department Budget Allocation & Sanction', defaultGeometryType: 'POINT', description: 'Annual and supplementary capital outlay allocation' },
      { code: 'LAND_COMP_BUDGET', name: 'Land Acquisition Compensation Package', defaultGeometryType: 'POINT', description: 'Dedicated fund earmarking for affected parcel awards' },
      { code: 'CONTRACTOR_MILESTONE_PAY', name: 'Contractor Milestone Payment Verification', defaultGeometryType: 'POINT', description: 'Stage-wise civil/engineering bill scrutiny' },
      { code: 'EXPENDITURE_AUDIT', name: 'Project Expenditure & Utilization Audit', defaultGeometryType: 'POINT', description: 'Variance analysis and utilization certificate review' },
    ],
    technicalFieldsSchema: [
      { key: 'financialYear', label: 'Financial Year', type: 'select', required: true, options: ['2025-2026', '2026-2027', '2027-2028'] },
      { key: 'budgetHeadCode', label: 'Demand / Budget Head Code', type: 'text', required: true, placeholder: 'e.g., MH-5054-04-337 (Capital Outlay)' },
      { key: 'schemeType', label: 'Funding Scheme Category', type: 'select', required: true, options: ['State Capital Fund', 'Centrally Sponsored Scheme (CSS)', 'Multilateral Loan (ADB/JICA/World Bank)', 'PPP / Hybrid Annuity'] },
      { key: 'sanctionOrderReference', label: 'Administrative / Financial Sanction Ref', type: 'text', required: true },
      { key: 'treasuryIntegrationMode', label: 'Accounting Mode', type: 'select', required: true, options: ['Monitoring Workspace (Manual/Import Reconciliation)', 'Demonstration Record'] },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Estimate & Cost-Benefit Scrutiny', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 2, stageName: 'Budget Head Availability Check', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 3, stageName: 'Internal Audit Verification', requiredRoleCode: 'AUDITOR' },
      { stageOrder: 4, stageName: 'Financial Concurrence Approval', requiredRoleCode: 'DEPARTMENT_HEAD' },
    ],
    milestonesTemplate: [
      'Financial Estimate Scrutiny',
      'Budget Allocation & Administrative Sanction',
      'First Tranche Fund Release',
      'Land Compensation Award Disbursement',
      'Mid-Term Expenditure & Utilization Audit',
      'Final Bill Reconciliation & Closure',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify total capital outlay, tranche schedule, and compensation reserve',
      beneficiaryHint: 'Specify executing infrastructure departments and eligible compensation claimants',
      outcomeHint: 'Specify fiscal discipline, zero idle funds, and timely milestone disbursements',
    },
    enabledGisLayers: ['ADMINISTRATIVE_BOUNDARIES', 'CADASTRAL_PARCELS'],
    sidebarModules: ['Overview', 'Budget Allocations', 'Expenditure Tracker', 'Compensation Disbursements', 'Contractor Payments', 'Audit Trail', 'Financial Reports'],
    reportTemplates: ['Department-Wise Financial Report', 'Project-Wise Utilization Report', 'Land Compensation Summary Report', 'Pending Payment & Variance Report'],
  },
  {
    code: 'LEGAL_LAND_ACQ',
    name: 'Legal and Land Acquisition Department',
    tamilName: 'சட்டம் மற்றும் நில எடுப்புத் துறை',
    shortName: 'Legal & Land Acq.',
    displayOrder: 9,
    overview:
      'Coordinates statutory land acquisition workflows, ownership and encumbrance verification, claims/objections, court stay orders, and land handover across all departments.',
    mainObjective:
      'Execute transparent, legally traceable land acquisition and litigation tracking linked directly to shared cadastral parcels without AI-invented legal opinions.',
    categories: [
      { code: 'STATUTORY_LAND_ACQ', name: 'Statutory Land Acquisition (RFCTLARR / State Highways / NH Act)', defaultGeometryType: 'POLYGON', description: '16-stage formal land acquisition for infrastructure corridors' },
      { code: 'GOVT_LAND_TRANSFER', name: 'Inter-Department Government Land Transfer (Alienation)', defaultGeometryType: 'POLYGON', description: 'Transfer of government poramboke land to executing agency' },
      { code: 'LITIGATION_STAY_MGMT', name: 'Court Case, Stay Order & Ownership Dispute Tracking', defaultGeometryType: 'POLYGON', description: 'Monitoring writs, title disputes, and encumbrances' },
      { code: 'R_AND_R_TRACKING', name: 'Rehabilitation & Resettlement (R&R) Award Tracking', defaultGeometryType: 'POLYGON', description: 'Tracking displacement entitlements and handover' },
    ],
    technicalFieldsSchema: [
      { key: 'applicableLegislation', label: 'Applicable Acquisition Act / Rules', type: 'select', required: true, options: ['RFCTLARR Act, 2013', 'Tamil Nadu Highways Act, 2001', 'National Highways Act, 1956 (Sec 3A-3H)', 'Railways Amendment Act, 2008', 'TN Acquisition of Land for Industrial Purposes Act, 1997'] },
      { key: 'acquisitionOfficerDesignation', label: 'Competent Authority (CALA / DRO / Special Tahsildar)', type: 'text', required: true },
      { key: 'preliminaryNotificationNo', label: 'Preliminary Notification Reference (if issued)', type: 'text', required: false },
      { key: 'totalAffectedParcelsCount', label: 'Total Affected Parcels Count', type: 'number', required: true },
      { key: 'totalRequiredAreaHectares', label: 'Total Required Land Area', type: 'number', unit: 'hectares', required: true },
      { key: 'legalJurisdictionCourt', label: 'Jurisdiction Court / Tribunal', type: 'text', required: false, placeholder: 'e.g., Principal District Court, Thiruvallur' },
    ],
    workflowStagesTemplate: [
      { stageOrder: 1, stageName: 'Requisition & Joint Survey Verification', requiredRoleCode: 'LA_OFFICER' },
      { stageOrder: 2, stageName: 'Title, Patta & Encumbrance Verification', requiredRoleCode: 'REVENUE_OFFICER' },
      { stageOrder: 3, stageName: 'Legal Scrutiny & Litigation / Stay Check', requiredRoleCode: 'LEGAL_OFFICER' },
      { stageOrder: 4, stageName: 'Statutory Notification & Hearing Objections', requiredRoleCode: 'LA_OFFICER' },
      { stageOrder: 5, stageName: 'Award Valuation & Financial Concurrence', requiredRoleCode: 'FINANCE_OFFICER' },
      { stageOrder: 6, stageName: 'Competent Authority Award & Handover Approval', requiredRoleCode: 'DISTRICT_OFFICER' },
    ],
    milestonesTemplate: [
      'Land Requisition & Cadastral Identification',
      'Joint Measurement Survey (JMS)',
      'Ownership & Encumbrance Clearance',
      'Preliminary Statutory Notification',
      'Inquiry & Disposal of Objections',
      'Declaration & Award Valuation',
      'Compensation Disbursement',
      'Physical Possession & Handover Certificate',
    ],
    objectiveTemplate: {
      capacityHint: 'Specify total hectares, number of affected survey subdivisions, and awards',
      beneficiaryHint: 'Specify requesting infrastructure department and verified landowners receiving fair compensation',
      outcomeHint: 'Specify encumbrance-free land handover and timely resolution of legal objections',
    },
    enabledGisLayers: ['CADASTRAL_PARCELS', 'ADMINISTRATIVE_BOUNDARIES', 'SETTLEMENTS', 'AGRICULTURAL_LAND'],
    sidebarModules: ['Overview', 'Acquisition Projects', '16-Stage Parcel Tracker', 'Legal Cases & Stay Orders', 'Encumbrance Flags', 'Compensation Awards', 'Reports'],
    reportTemplates: ['Land Acquisition Register', 'Parcel-Wise Acquisition & Status Report', 'Legal Dispute & Stay Order Report', 'Land Handover Certificate Summary'],
  },
];