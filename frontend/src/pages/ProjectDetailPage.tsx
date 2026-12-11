import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  FileDown,
  FileSpreadsheet,
  CheckCircle2,
  Clock,
  Map,
  Scale,
  IndianRupee,
  Bot,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  Gavel,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { GisAlignmentPlanner } from '../components/gis/GisAlignmentPlanner';

interface ProjectDetailPageProps {
  projectId: string;
  onBack: () => void;
}

type DetailTab =
  | 'OVERVIEW_WORKFLOW'
  | 'GIS_PARCELS'
  | 'LAND_ACQ_LEGAL'
  | 'FINANCE_COMP'
  | 'AI_ADVISORY'
  | 'FIELD_INSPECTIONS';

export function ProjectDetailPage({ projectId, onBack }: ProjectDetailPageProps) {
  const { user, hasPermission } = useAuth();
  const [project, setProject] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('OVERVIEW_WORKFLOW');
  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Sub-module states
  const [landData, setLandData] = useState<any>(null);
  const [financeData, setFinanceData] = useState<any>(null);
  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [fieldLogs, setFieldLogs] = useState<any[]>([]);

  // Form states
  const [stageRemarks, setStageRemarks] = useState('');
  const [stageRef, setStageRef] = useState('');
  const [legalForm, setLegalForm] = useState({
    parcelId: '',
    caseNumber: '',
    courtOrForum: 'Principal District Court, Thiruvallur',
    issueCategory: 'Title & Compensation Apportionment Dispute',
    hasStayOrder: false,
    legalRemarks: '',
  });
  const [budgetForm, setBudgetForm] = useState({
    financialYear: '2026-2027',
    budgetHead: 'MH-5054-04-337 Capital Outlay',
    fundingSource: 'State Capital Budget (Demo)',
    approvedBudgetInr: '450000000',
    fundsReleasedInr: '150000000',
    expenditureIncurredInr: '42000000',
    sanctionReference: 'G.O.(Ms) No. 114 / 2026',
  });
  const [aiType, setAiType] = useState<
    'ALIGNMENT_RISK' | 'DELAY_AND_COST_RISK' | 'LAND_ACQUISITION_BOTTLENECK'
  >('ALIGNMENT_RISK');
  const [fieldForm, setFieldForm] = useState({
    gpsLatitude: '13.3635',
    gpsLongitude: '80.1452',
    gpsAccuracyMeters: '4.2',
    fieldRemarks: 'Peg-marking verified along eastern boundary; electric pole shifting required.',
  });

  async function loadAllProjectModules() {
    setLoading(true);
    try {
      const [projRes, landRes, finRes, aiRes, fldRes] = await Promise.all([
        apiClient.get(`/projects/${projectId}`),
        apiClient.get(`/land/projects/${projectId}`),
        apiClient.get(`/finance/projects/${projectId}`),
        apiClient.get(`/ai/projects/${projectId}/advisories`),
        apiClient.get(`/field/projects/${projectId}`),
      ]);
      setProject(projRes.data.data);
      setLandData(landRes.data.data);
      setFinanceData(finRes.data);
      setAiLogs(aiRes.data.data || []);
      setFieldLogs(fldRes.data.data || []);
    } catch {
      // Handle gracefully
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllProjectModules();
  }, [projectId]);

  async function handleDownloadFile(endpoint: string, filename: string) {
    try {
      const res = await apiClient.get(endpoint, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {
      setActionMsg('Report export failed. Ensure your role has report:export permission.');
    }
  }

  async function handleStageDecision(stageId: string, decision: 'APPROVED' | 'REVISION_REQUIRED') {
    try {
      await apiClient.post(`/projects/${projectId}/workflow/${stageId}/review`, {
        decision,
        remarks: stageRemarks || `Reviewed by ${user?.fullName}`,
        approvalReference: stageRef || `REF-${Date.now().toString().slice(-5)}`,
      });
      setActionMsg(`Workflow stage marked ${decision}.`);
      setStageRemarks('');
      setStageRef('');
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Stage review failed.');
    }
  }

  async function handleMilestoneUpdate(milestoneId: string, progressPercent: number) {
    try {
      await apiClient.patch(`/projects/${projectId}/milestones/${milestoneId}`, {
        progressPercent,
      });
      await loadAllProjectModules();
    } catch {
      // Ignore
    }
  }

  async function handleInitiateLandAcquisition() {
    try {
      const res = await apiClient.post(`/land/projects/${projectId}/initiate`, {
        requestingDepartmentId: project.departmentId,
        statutoryActReference: 'RFCTLARR Act, 2013 / State Highways Act',
      });
      setActionMsg(`Initiated 16-stage tracking for ${res.data.initiatedCount} affected parcel(s).`);
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Could not initiate acquisition.');
    }
  }

  async function handleAdvanceAcquisitionStage(recordId: string, nextStage: number) {
    try {
      await apiClient.patch(`/land/records/${recordId}/stage`, {
        targetStageNumber: Math.min(nextStage, 16),
        remarks: `Advanced to Stage ${Math.min(nextStage, 16)} by ${user?.fullName}`,
      });
      setActionMsg(`Acquisition record advanced to Stage ${Math.min(nextStage, 16)}.`);
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Stage update blocked.');
    }
  }

  async function handleCreateLegalCase(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiClient.post(`/land/projects/${projectId}/legal-cases`, {
        ...legalForm,
        parcelId: legalForm.parcelId || null,
      });
      setActionMsg('Legal case / restriction flag recorded and linked to parcel.');
      setLegalForm((prev) => ({ ...prev, caseNumber: '', legalRemarks: '' }));
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Failed to record legal case.');
    }
  }

  async function handleAddBudget(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiClient.post(`/finance/projects/${projectId}/budgets`, {
        departmentId: project.departmentId,
        financialYear: budgetForm.financialYear,
        budgetHead: budgetForm.budgetHead,
        fundingSource: budgetForm.fundingSource,
        approvedBudgetInr: Number(budgetForm.approvedBudgetInr),
        fundsReleasedInr: Number(budgetForm.fundsReleasedInr),
        expenditureIncurredInr: Number(budgetForm.expenditureIncurredInr),
        sanctionReference: budgetForm.sanctionReference,
        isDemoRecord: true,
      });
      setActionMsg('Budget sanction & expenditure record saved.');
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Failed to save budget.');
    }
  }

  async function handleRunAiAdvisory() {
    try {
      await apiClient.post(`/ai/projects/${projectId}/advisories`, {
        analysisType: aiType,
      });
      setActionMsg('AI Advisory generated with transparent assumptions. Awaiting officer sign-off.');
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'AI advisory request failed.');
    }
  }

  async function handleReviewAiLog(logId: string, status: 'ACCEPTED_BY_OFFICER' | 'REJECTED_BY_OFFICER') {
    try {
      await apiClient.patch(`/ai/advisories/${logId}/review`, {
        humanReviewStatus: status,
      });
      setActionMsg(`AI Advisory marked ${status}.`);
      await loadAllProjectModules();
    } catch {
      // Ignore
    }
  }

  async function handleSubmitFieldSurvey(e: React.FormEvent) {
    e.preventDefault();
    try {
      await apiClient.post(`/field/projects/${projectId}`, {
        gpsLatitude: Number(fieldForm.gpsLatitude),
        gpsLongitude: Number(fieldForm.gpsLongitude),
        gpsAccuracyMeters: Number(fieldForm.gpsAccuracyMeters),
        syncOrigin: 'MOBILE_WEB_APP',
        fieldRemarks: fieldForm.fieldRemarks,
      });
      setActionMsg('Field GPS inspection logged with mandatory survey disclaimer.');
      await loadAllProjectModules();
    } catch (err: any) {
      setActionMsg(err.response?.data?.message || 'Field inspection submission failed.');
    }
  }

  if (loading || !project) {
    return (
      <div className="max-w-7xl mx-auto bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
        Loading Project 360° Governance Workspace...
      </div>
    );
  }

  const startCoords: [number, number] | undefined =
    project.startLat && project.startLng
      ? [Number(project.startLat), Number(project.startLng)]
      : undefined;
  const endCoords: [number, number] | undefined =
    project.endLat && project.endLng
      ? [Number(project.endLat), Number(project.endLng)]
      : undefined;

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Top Back & Report Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Department Projects</span>
        </button>

        {hasPermission('report:export') && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() =>
                handleDownloadFile(
                  `/reports/projects/${projectId}/pdf`,
                  `${project.projectCode}-Executive-Report.pdf`
                )
              }
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-[#0F2942] border border-slate-300 text-xs font-semibold px-3 py-2 rounded-lg shadow-xs cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-red-600" />
              <span>Export Official PDF Report</span>
            </button>

            <button
              onClick={() =>
                handleDownloadFile(
                  `/reports/projects/${projectId}/parcels-csv`,
                  `${project.projectCode}-Affected-Parcels.csv`
                )
              }
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-[#0F2942] border border-slate-300 text-xs font-semibold px-3 py-2 rounded-lg shadow-xs cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Parcels CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* Project Header Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="font-mono text-xs font-bold bg-[#0F2942] text-white px-2.5 py-0.5 rounded">
            {project.projectCode}
          </span>
          <span className="text-xs font-semibold bg-slate-100 text-slate-800 px-2.5 py-0.5 rounded">
            {project.department.name}
          </span>
          <span className="text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded">
            {project.dataRecordType}
          </span>
          <span className="text-xs font-bold bg-blue-50 text-blue-800 px-2.5 py-0.5 rounded">
            Status: {project.status}
          </span>
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{project.title}</h1>
        <p className="text-sm text-slate-600 mt-1">{project.description}</p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-slate-100 text-xs">
          <div>
            <span className="text-slate-500 block">Jurisdiction</span>
            <strong className="text-slate-900">
              {project.villageOrLocalBody ? `${project.villageOrLocalBody}, ` : ''}
              {project.taluk}, {project.district}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Category &amp; Geometry</span>
            <strong className="text-slate-900">
              {project.category.name} ({project.category.defaultGeometryType})
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Estimated Outlay</span>
            <strong className="text-slate-900">
              ₹ {Number(project.estimatedCostInr).toLocaleString('en-IN')}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Executing Authority</span>
            <strong className="text-slate-900">{project.executingAuthority}</strong>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs font-medium flex items-center justify-between">
          <span>{actionMsg}</span>
          <button onClick={() => setActionMsg(null)} className="underline ml-4 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 p-1.5 flex flex-wrap gap-1 shadow-xs">
        {[
          { id: 'OVERVIEW_WORKFLOW', label: 'Overview, Objectives & Approvals', icon: ShieldCheck },
          { id: 'GIS_PARCELS', label: 'GIS Alignment & Parcel Impact', icon: Map },
          { id: 'LAND_ACQ_LEGAL', label: '16-Stage Land Acq. & Legal', icon: Scale },
          { id: 'FINANCE_COMP', label: 'Finance & Compensation', icon: IndianRupee },
          { id: 'AI_ADVISORY', label: 'Responsible AI Advisory', icon: Bot },
          { id: 'FIELD_INSPECTIONS', label: 'Field GPS Surveys', icon: Smartphone },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as DetailTab)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#0F2942] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview, Layer B Specs, 10-Point Objectives & Workflow Approvals */}
      {activeTab === 'OVERVIEW_WORKFLOW' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left 7 Cols: Layer B Technical Specs & 10-Point Objectives */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-800 mb-3">
                Department-Specific Technical Parameters ({project.department.shortName})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Object.entries(project.technicalDetails || {}).map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
                    <div className="text-slate-500 font-mono text-[11px]">{k}</div>
                    <div className="font-semibold text-slate-900 mt-0.5">{String(v)}</div>
                  </div>
                ))}
              </div>
            </div>

            {project.objectives && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F2942]">
                  10-Point Project Objective &amp; Requirement Engine
                </h2>
                <div className="space-y-2.5 text-xs">
                  {[
                    ['1. Problem Solved', project.objectives.problemSolved],
                    ['2. Why Required', project.objectives.whyRequired],
                    ['3. Beneficiaries', project.objectives.beneficiaries],
                    ['4. Infrastructure Developed', project.objectives.infrastructureDeveloped],
                    ['5. Geographical Area', project.objectives.geographicalAreaCovered],
                    ['6. Expected Outcome', project.objectives.expectedOutcome],
                    ['7. Proposed Capacity', project.objectives.proposedCapacity],
                    ['8. Budget Summary', project.objectives.estimatedBudgetSummary],
                    ['9. Required Approvals', project.objectives.requiredApprovals],
                    ['10. Completion Criteria', project.objectives.completionMeasurementCriteria],
                  ].map(([label, val]) => (
                    <div key={label} className="border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-700">{label}: </span>
                      <span className="text-slate-600">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right 5 Cols: Department Approval Workflow & Milestones */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F2942]">
                Role-Authorized Approval Workflow
              </h2>

              <div className="space-y-3">
                {project.workflowStages?.map((st: any) => {
                  const canApprove =
                    st.status !== 'APPROVED' &&
                    (user?.roleCode === 'SUPER_ADMIN' || user?.roleCode === st.requiredRoleCode);

                  return (
                    <div
                      key={st.id}
                      className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">
                          Stage {st.stageOrder}: {st.stageName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            st.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : st.status === 'IN_PROGRESS'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {st.status}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Required Authority: <strong>{st.requiredRoleCode}</strong>
                      </div>
                      {st.remarks && (
                        <div className="text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-200">
                          Remarks: {st.remarks} ({st.approvalReference})
                        </div>
                      )}

                      {canApprove && (
                        <div className="pt-2 border-t border-slate-200 space-y-2">
                          <input
                            type="text"
                            placeholder="Approval remarks..."
                            value={stageRemarks}
                            onChange={(e) => setStageRemarks(e.target.value)}
                            className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded bg-white"
                          />
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleStageDecision(st.id, 'APPROVED')}
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold py-1.5 rounded cursor-pointer"
                            >
                              Approve Stage
                            </button>
                            <button
                              onClick={() => handleStageDecision(st.id, 'REVISION_REQUIRED')}
                              className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold py-1.5 rounded cursor-pointer"
                            >
                              Request Revision
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Department Milestones Tracker */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#0F2942]">
                Department Execution Milestones
              </h2>
              <div className="space-y-3">
                {project.milestones?.map((m: any) => (
                  <div key={m.id} className="text-xs space-y-1">
                    <div className="flex justify-between font-medium text-slate-800">
                      <span>
                        {m.sequenceOrder}. {m.title}
                      </span>
                      <span className="font-mono">{m.progressPercent}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={10}
                      value={m.progressPercent}
                      disabled={!hasPermission('project:edit')}
                      onChange={(e) => handleMilestoneUpdate(m.id, Number(e.target.value))}
                      className="w-full accent-[#0F2942] cursor-pointer"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GIS Alignment & Parcel Intersection */}
      {activeTab === 'GIS_PARCELS' && (
        <GisAlignmentPlanner
          projectId={projectId}
          geometryKind={project.category.defaultGeometryType}
          defaultStart={startCoords}
          defaultEnd={endCoords}
          onImpactCalculated={() => {}}
        />
      )}

      {/* TAB 3: 16-Stage Land Acquisition & Legal Cases */}
      {activeTab === 'LAND_ACQ_LEGAL' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                16-Stage Statutory Land Acquisition Tracker
              </h2>
              <p className="text-xs text-slate-500">
                Synchronized directly with PostGIS affected cadastral parcels and court stay order flags.
              </p>
            </div>
            {hasPermission('acquisition:manage') && (
              <button
                onClick={handleInitiateLandAcquisition}
                className="bg-[#0F2942] hover:bg-[#173D63] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                Initialize Acquisition from Intersected Parcels
              </button>
            )}
          </div>

          {/* Parcel Acquisition Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Survey No.</th>
                  <th className="py-3 px-4">Classification</th>
                  <th className="py-3 px-4">Current Stage (1–16)</th>
                  <th className="py-3 px-4">Ownership / Encumbrance</th>
                  <th className="py-3 px-4">Possession</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {landData?.records?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500">
                      No land acquisition records initiated yet. First run parcel intersection in the GIS tab, then click Initialize above.
                    </td>
                  </tr>
                ) : (
                  landData?.records?.map((rec: any) => (
                    <tr key={rec.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold">
                        S.No. {rec.surveyNumber}
                        {rec.subdivisionNumber ? `/${rec.subdivisionNumber}` : ''} ({rec.revenueVillage})
                      </td>
                      <td className="py-3 px-4">{rec.landClassification}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-[#0F2942]">
                          Stage {rec.currentStageNumber}/16:
                        </span>{' '}
                        {rec.currentStageName}
                      </td>
                      <td className="py-3 px-4">
                        {rec.ownershipVerificationStatus} / {rec.encumbranceStatus}
                      </td>
                      <td className="py-3 px-4 font-semibold">{rec.possessionStatus}</td>
                      <td className="py-3 px-4 text-right">
                        {hasPermission('acquisition:manage') && rec.currentStageNumber < 16 && (
                          <button
                            onClick={() =>
                              handleAdvanceAcquisitionStage(rec.id, rec.currentStageNumber + 1)
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold px-3 py-1 rounded cursor-pointer"
                          >
                            Advance to Stage {rec.currentStageNumber + 1}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Legal Cases & Stay Order Registry */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5 mb-3">
                <Gavel className="w-4 h-4 text-purple-700" />
                <span>Log Court Case / Legal Restriction Flag</span>
              </h3>
              <form onSubmit={handleCreateLegalCase} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Affected Parcel (Optional)
                  </label>
                  <select
                    value={legalForm.parcelId}
                    onChange={(e) => setLegalForm({ ...legalForm, parcelId: e.target.value })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  >
                    <option value="">Project-Wide Legal Matter</option>
                    {landData?.records?.map((r: any) => (
                      <option key={r.parcelId} value={r.parcelId}>
                        S.No. {r.surveyNumber}/{r.subdivisionNumber || ''} ({r.parcelCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Case / Writ No. *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., W.P. No. 14208 of 2026"
                    value={legalForm.caseNumber}
                    onChange={(e) => setLegalForm({ ...legalForm, caseNumber: e.target.value })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Court / Forum *</label>
                  <input
                    type="text"
                    required
                    value={legalForm.courtOrForum}
                    onChange={(e) => setLegalForm({ ...legalForm, courtOrForum: e.target.value })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <label className="flex items-center gap-2 font-semibold text-purple-900 bg-purple-50 p-2.5 rounded-lg border border-purple-200">
                  <input
                    type="checkbox"
                    checked={legalForm.hasStayOrder}
                    onChange={(e) => setLegalForm({ ...legalForm, hasStayOrder: e.target.checked })}
                  />
                  <span>Active Court Stay Order (Blocks Possession &amp; Marks Parcel Purple)</span>
                </label>
                <button
                  type="submit"
                  className="w-full bg-purple-700 hover:bg-purple-800 text-white font-semibold py-2 rounded-lg cursor-pointer"
                >
                  Record Legal Case &amp; Flag Parcel
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900">
                Active Legal Cases &amp; Stay Orders ({landData?.legalCases?.length || 0})
              </h3>
              {landData?.legalCases?.length === 0 ? (
                <p className="text-xs text-slate-500">No court cases or stay orders recorded.</p>
              ) : (
                landData?.legalCases?.map((lc: any) => (
                  <div
                    key={lc.id}
                    className="p-3 rounded-lg border border-purple-200 bg-purple-50/50 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-bold text-purple-950">
                      <span>{lc.caseNumber} — {lc.courtOrForum}</span>
                      <span>{lc.hasStayOrder ? 'STAY GRANTED' : lc.status}</span>
                    </div>
                    <div className="text-slate-700">{lc.issueCategory}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Finance & Compensation */}
      {activeTab === 'FINANCE_COMP' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Sanctioned Budget</div>
              <div className="text-xl font-bold text-slate-900 mt-1">
                ₹ {(financeData?.totals?.approvedBudgetInr || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Funds Released</div>
              <div className="text-xl font-bold text-blue-700 mt-1">
                ₹ {(financeData?.totals?.fundsReleasedInr || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="text-xs text-slate-500">Expenditure Incurred</div>
              <div className="text-xl font-bold text-emerald-700 mt-1">
                ₹ {(financeData?.totals?.expenditureIncurredInr || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {hasPermission('finance:manage') && (
            <form
              onSubmit={handleAddBudget}
              className="bg-white rounded-xl border border-slate-200 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">Budget Head</label>
                <input
                  type="text"
                  value={budgetForm.budgetHead}
                  onChange={(e) => setBudgetForm({ ...budgetForm, budgetHead: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Approved Budget (INR)</label>
                <input
                  type="number"
                  value={budgetForm.approvedBudgetInr}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, approvedBudgetInr: e.target.value })
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Expenditure Incurred (INR)</label>
                <input
                  type="number"
                  value={budgetForm.expenditureIncurredInr}
                  onChange={(e) =>
                    setBudgetForm({ ...budgetForm, expenditureIncurredInr: e.target.value })
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="bg-[#0F2942] text-white font-semibold py-2 px-4 rounded-lg cursor-pointer"
              >
                Record Budget Sanction
              </button>
            </form>
          )}

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
            <strong>Governance Note:</strong> {financeData?.disclaimer}
          </div>
        </div>
      )}

      {/* TAB 5: Responsible AI Advisory */}
      {activeTab === 'AI_ADVISORY' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <select
                value={aiType}
                onChange={(e) => setAiType(e.target.value as any)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-semibold"
              >
                <option value="ALIGNMENT_RISK">Alignment Impact &amp; RoW Risk Advisory</option>
                <option value="LAND_ACQUISITION_BOTTLENECK">
                  Land Acquisition &amp; Litigation Bottleneck Analysis
                </option>
                <option value="DELAY_AND_COST_RISK">Schedule &amp; Budget Risk Screening</option>
              </select>
              <button
                onClick={handleRunAiAdvisory}
                className="bg-[#0F2942] hover:bg-[#173D63] text-white text-xs font-semibold px-4 py-2 rounded-lg cursor-pointer"
              >
                Generate Auditable AI Advisory
              </button>
            </div>
            <span className="text-[11px] text-slate-500">
              AI insights never replace authorized engineering, revenue, or legal sign-off.
            </span>
          </div>

          <div className="space-y-4">
            {aiLogs.map((log) => (
              <div
                key={log.id}
                className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-[#0F2942] uppercase tracking-wider">
                    {log.analysisType}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded font-bold text-[11px] ${
                      log.humanReviewStatus === 'ACCEPTED_BY_OFFICER'
                        ? 'bg-emerald-100 text-emerald-800'
                        : log.humanReviewStatus === 'REJECTED_BY_OFFICER'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {log.humanReviewStatus}
                  </span>
                </div>

                <p className="text-sm text-slate-800 font-medium leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  {log.recommendation}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] text-slate-600">
                  <div>
                    <strong>Input Data Grounding:</strong> {log.inputDataSummary}
                  </div>
                  <div>
                    <strong>Assumptions &amp; Limitations:</strong> {log.assumptions}
                  </div>
                </div>

                {log.humanReviewStatus === 'PENDING_HUMAN_REVIEW' && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-500">
                      Required Reviewer: <strong>{log.requiredHumanReviewerRole}</strong>
                    </span>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReviewAiLog(log.id, 'ACCEPTED_BY_OFFICER')}
                        className="bg-emerald-600 text-white font-semibold px-3 py-1 rounded cursor-pointer"
                      >
                        Officer Accept Advisory
                      </button>
                      <button
                        onClick={() => handleReviewAiLog(log.id, 'REJECTED_BY_OFFICER')}
                        className="bg-slate-200 text-slate-800 font-semibold px-3 py-1 rounded cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: Field GPS Inspections */}
      {activeTab === 'FIELD_INSPECTIONS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {hasPermission('field:submit') && (
            <form
              onSubmit={handleSubmitFieldSurvey}
              className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs"
            >
              <h3 className="text-sm font-bold text-slate-900">Log Field GPS Inspection</h3>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">GPS Latitude</label>
                  <input
                    type="text"
                    required
                    value={fieldForm.gpsLatitude}
                    onChange={(e) => setFieldForm({ ...fieldForm, gpsLatitude: e.target.value })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">GPS Longitude</label>
                  <input
                    type="text"
                    required
                    value={fieldForm.gpsLongitude}
                    onChange={(e) => setFieldForm({ ...fieldForm, gpsLongitude: e.target.value })}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">GPS Accuracy (meters)</label>
                <input
                  type="text"
                  required
                  value={fieldForm.gpsAccuracyMeters}
                  onChange={(e) =>
                    setFieldForm({ ...fieldForm, gpsAccuracyMeters: e.target.value })
                  }
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Field Inspection Notes</label>
                <textarea
                  rows={3}
                  required
                  value={fieldForm.fieldRemarks}
                  onChange={(e) => setFieldForm({ ...fieldForm, fieldRemarks: e.target.value })}
                  className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#0F2942] text-white font-semibold py-2 rounded-lg cursor-pointer"
              >
                Submit Field GPS Reading
              </button>
            </form>
          )}

          <div className="lg:col-span-7 space-y-3">
            {fieldLogs.map((fl) => (
              <div
                key={fl.id}
                className="bg-white rounded-xl border border-slate-200 p-4 text-xs space-y-1.5"
              >
                <div className="flex justify-between font-bold text-slate-900">
                  <span>
                    GPS: {fl.gpsLatitude}, {fl.gpsLongitude} (±{fl.gpsAccuracyMeters}m)
                  </span>
                  <span className="text-slate-500">{new Date(fl.capturedAt).toLocaleString()}</span>
                </div>
                <p className="text-slate-700">{fl.fieldRemarks}</p>
                <div className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{fl.disclaimerNote}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}