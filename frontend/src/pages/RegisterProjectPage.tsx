import React, { useState, useEffect } from 'react';
import { ArrowLeft, Sparkles, CheckCircle, AlertCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { TechFieldDefinition } from '../types/infrasetu.types';

interface RegisterProjectPageProps {
  onCancel: () => void;
  onProjectCreated: (projectId: string) => void;
}

export function RegisterProjectPage({ onCancel, onProjectCreated }: RegisterProjectPageProps) {
  const { departments, activeDepartment, setActiveDepartment } = useAuth();

  const [selectedDeptId, setSelectedDeptId] = useState<string>(
    activeDepartment?.id || departments[0]?.id || ''
  );
  const selectedDept = departments.find((d) => d.id === selectedDeptId) || departments[0];

  const [categoryId, setCategoryId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [district, setDistrict] = useState('Thiruvallur');
  const [taluk, setTaluk] = useState('Gummidipoondi');
  const [villageOrLocalBody, setVillageOrLocalBody] = useState('Kavaraipettai');
  const [startLat, setStartLat] = useState('13.3635');
  const [startLng, setStartLng] = useState('80.1435');
  const [endLat, setEndLat] = useState('13.3635');
  const [endLng, setEndLng] = useState('80.1495');
  const [estimatedCostInr, setEstimatedCostInr] = useState('450000000');
  const [fundingSource, setFundingSource] = useState('State Capital Outlay / NHDP (Demo)');
  const [executingAuthority, setExecutingAuthority] = useState('Divisional Engineer (H), Thiruvallur');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('HIGH');
  const [dataRecordType, setDataRecordType] = useState<'DEMO_DATA' | 'USER_UPLOADED'>('DEMO_DATA');

  // Layer B: Dynamic Department Technical Fields
  const [technicalDetails, setTechnicalDetails] = useState<Record<string, any>>({});

  // Section 7: 10-Point Project Objective Engine
  const [objectives, setObjectives] = useState({
    problemSolved: '',
    whyRequired: '',
    beneficiaries: '',
    infrastructureDeveloped: '',
    geographicalAreaCovered: '',
    expectedOutcome: '',
    proposedCapacity: '',
    estimatedBudgetSummary: '',
    requiredApprovals: '',
    completionMeasurementCriteria: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedDept && selectedDept.categories.length > 0) {
      setCategoryId(selectedDept.categories[0].id);
      setTechnicalDetails({});
    }
  }, [selectedDeptId]);

  function handlePrefillKavaraipettaiSample() {
    if (!selectedDept) return;
    setDistrict('Thiruvallur');
    setTaluk('Gummidipoondi');
    setVillageOrLocalBody('Kavaraipettai');
    setStartLat('13.3635');
    setStartLng('80.1435');
    setEndLat('13.3635');
    setEndLng('80.1495');

    if (selectedDept.code === 'HIGHWAYS') {
      setTitle('NH-16 Kavaraipettai Junction 4-to-6 Lane Widening & Service Road Corridor');
      setDescription(
        'Widening of existing 4-lane highway corridor through Kavaraipettai revenue village with service roads, stormwater drains, and grade-separated junction safety improvements.'
      );
      setTechnicalDetails({
        highwayClassification: 'National Highway (NH)',
        highwayNumber: 'NH-16 (Pkg-KVP-01)',
        startingChainage: 'Km 34+200',
        endingChainage: 'Km 35+100',
        existingLengthKm: 0.9,
        proposedLengthKm: 0.9,
        laneConfiguration: '6-Lane Divided',
        existingCarriagewayWidthM: 18,
        proposedRowWidthM: 45,
        surfaceType: 'Bituminous Concrete (BC)',
        designSpeedKmph: 100,
        trafficVolumePcu: 48500,
        implementationModel: 'EPC',
        dprStatus: 'Approved',
      });
    } else {
      setTitle(`${selectedDept.shortName} Infrastructure Development — Kavaraipettai Block`);
      setDescription(
        `Proposed ${selectedDept.name} infrastructure expansion in Kavaraipettai, Gummidipoondi Taluk, Thiruvallur District.`
      );
      const schema = selectedDept.configuration?.technicalFieldsSchema || [];
      const autoTech: Record<string, any> = {};
      for (const f of schema) {
        if (f.type === 'select' && f.options?.length) autoTech[f.key] = f.options[0];
        else if (f.type === 'number') autoTech[f.key] = 10;
        else if (f.type === 'boolean') autoTech[f.key] = true;
        else autoTech[f.key] = `Sample ${f.label}`;
      }
      setTechnicalDetails(autoTech);
    }

    setObjectives({
      problemSolved:
        'Eliminates severe peak-hour bottleneck, heavy freight congestion, and unsafe pedestrian/local traffic mixing along the Kavaraipettai industrial corridor.',
      whyRequired:
        'Rapid industrial expansion around Gummidipoondi SIPCOT has exceeded existing corridor capacity, requiring Right-of-Way widening and structured land acquisition.',
      beneficiaries:
        'Daily industrial commuters, regional freight logistics operators, and residents across Kavaraipettai and Gummidipoondi villages.',
      infrastructureDeveloped:
        'Widened multi-lane corridor, service lanes, lined drainage channels, and demarcated Right-of-Way boundary markers.',
      geographicalAreaCovered:
        'Kavaraipettai Revenue Village, Gummidipoondi Taluk, Thiruvallur District (Survey Nos. 101 to 103).',
      expectedOutcome:
        'Reduces junction transit delay by 40%, segregates local and through traffic, and establishes clear RoW boundaries.',
      proposedCapacity: '45m Right-of-Way corridor designed for 50,000+ PCU/day',
      estimatedBudgetSummary: 'INR 45.00 Cr (Civil Works INR 32 Cr + Land Compensation Reserve INR 13 Cr)',
      requiredApprovals:
        'Technical DPR Scrutiny, Cadastral RoW Verification, Utility Shifting Clearance, and Financial Sanction',
      completionMeasurementCriteria:
        '100% encumbrance-free land handover, completion of carriageway & service roads, and Road Safety Audit sign-off.',
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const payload = {
        title,
        departmentId: selectedDept.id,
        categoryId,
        description,
        state: 'Tamil Nadu',
        district,
        taluk,
        villageOrLocalBody,
        startLat: startLat ? Number(startLat) : undefined,
        startLng: startLng ? Number(startLng) : undefined,
        endLat: endLat ? Number(endLat) : undefined,
        endLng: endLng ? Number(endLng) : undefined,
        estimatedCostInr: Number(estimatedCostInr),
        fundingSource,
        executingAuthority,
        priority,
        dataRecordType,
        technicalDetails,
        objectives,
      };

      const res = await apiClient.post('/projects', payload);
      if (selectedDept) setActiveDepartment(selectedDept);
      onProjectCreated(res.data.data.id);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          'Failed to register project. Check all required technical fields.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const techSchema: TechFieldDefinition[] =
    selectedDept?.configuration?.technicalFieldsSchema || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </button>

        <button
          type="button"
          onClick={handlePrefillKavaraipettaiSample}
          className="inline-flex items-center gap-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold px-3.5 py-2 rounded-lg transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Prefill Kavaraipettai Demo Project (Matches Sample Parcels)</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* LAYER A: Common Project Information */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Layer A — Common Governance Metadata
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              1. Department &amp; Project Identification
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lead Department *
              </label>
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Category (Department-Specific) *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                {selectedDept?.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.defaultGeometryType})
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Official Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter complete official project name..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Project Scope &amp; Description *
              </label>
              <textarea
                rows={2}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">District *</label>
              <input
                type="text"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Taluk / Block *
              </label>
              <input
                type="text"
                required
                value={taluk}
                onChange={(e) => setTaluk(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Revenue Village / Local Body
              </label>
              <input
                type="text"
                value={villageOrLocalBody}
                onChange={(e) => setVillageOrLocalBody(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Estimated Cost (INR) *
              </label>
              <input
                type="number"
                required
                value={estimatedCostInr}
                onChange={(e) => setEstimatedCostInr(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Funding Source *
              </label>
              <input
                type="text"
                required
                value={fundingSource}
                onChange={(e) => setFundingSource(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Executing Authority *
              </label>
              <input
                type="text"
                required
                value={executingAuthority}
                onChange={(e) => setExecutingAuthority(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Start Latitude / Longitude (WGS84)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={startLat}
                  onChange={(e) => setStartLat(e.target.value)}
                  placeholder="Lat (e.g. 13.3635)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
                <input
                  type="text"
                  value={startLng}
                  onChange={(e) => setStartLng(e.target.value)}
                  placeholder="Lng (e.g. 80.1435)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                End Latitude / Longitude (WGS84)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={endLat}
                  onChange={(e) => setEndLat(e.target.value)}
                  placeholder="Lat (e.g. 13.3635)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
                <input
                  type="text"
                  value={endLng}
                  onChange={(e) => setEndLng(e.target.value)}
                  placeholder="Lng (e.g. 80.1495)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Priority Level
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
                <option value="CRITICAL">CRITICAL</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Data Provenance Classification
              </label>
              <select
                value={dataRecordType}
                onChange={(e) => setDataRecordType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="DEMO_DATA">DEMO_DATA (Evaluation / Training Record)</option>
                <option value="USER_UPLOADED">USER_UPLOADED (Officer Entered Record)</option>
              </select>
            </div>
          </div>
        </div>

        {/* LAYER B: Dynamic Department-Specific Technical Parameters */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Layer B — Dynamic Department Technical Schema ({selectedDept?.shortName})
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              2. {selectedDept?.name} — Technical Specifications
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Fields below are dynamically loaded from the department configuration in PostgreSQL.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {techSchema.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {field.label} {field.unit ? `(${field.unit})` : ''} {field.required ? '*' : ''}
                </label>

                {field.type === 'select' ? (
                  <select
                    required={field.required}
                    value={technicalDetails[field.key] ?? ''}
                    onChange={(e) =>
                      setTechnicalDetails((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="">Select {field.label}...</option>
                    {field.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'boolean' ? (
                  <select
                    required={field.required}
                    value={
                      technicalDetails[field.key] === undefined
                        ? ''
                        : String(technicalDetails[field.key])
                    }
                    onChange={(e) =>
                      setTechnicalDetails((prev) => ({
                        ...prev,
                        [field.key]: e.target.value === 'true',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  >
                    <option value="">Select Yes / No...</option>
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                ) : (
                  <input
                    type={field.type === 'number' ? 'number' : 'text'}
                    step={field.type === 'number' ? 'any' : undefined}
                    required={field.required}
                    placeholder={field.placeholder || ''}
                    value={technicalDetails[field.key] ?? ''}
                    onChange={(e) =>
                      setTechnicalDetails((prev) => ({
                        ...prev,
                        [field.key]:
                          field.type === 'number' && e.target.value !== ''
                            ? Number(e.target.value)
                            : e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 7: 10-Point Project Objective & Requirement Engine */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Mandatory Governance Requirement
            </span>
            <h2 className="text-lg font-bold text-slate-900">
              3. 10-Point Project Objective &amp; Requirement Statement
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { key: 'problemSolved', label: '1. Problem Solved by Project *' },
              { key: 'whyRequired', label: '2. Why This Project Is Required *' },
              {
                key: 'beneficiaries',
                label: '3. Target Beneficiaries *',
                hint: selectedDept?.configuration?.objectiveTemplate?.beneficiaryHint,
              },
              {
                key: 'infrastructureDeveloped',
                label: '4. Infrastructure Being Developed / Improved *',
              },
              { key: 'geographicalAreaCovered', label: '5. Geographical Area Covered *' },
              {
                key: 'expectedOutcome',
                label: '6. Expected Measurable Outcome *',
                hint: selectedDept?.configuration?.objectiveTemplate?.outcomeHint,
              },
              {
                key: 'proposedCapacity',
                label: '7. Proposed Project Capacity *',
                hint: selectedDept?.configuration?.objectiveTemplate?.capacityHint,
              },
              { key: 'estimatedBudgetSummary', label: '8. Estimated Budget Summary *' },
              { key: 'requiredApprovals', label: '9. Required Statutory & Dept Approvals *' },
              {
                key: 'completionMeasurementCriteria',
                label: '10. Completion Measurement Criteria *',
              },
            ].map((item) => (
              <div key={item.key}>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {item.label}
                </label>
                <textarea
                  rows={2}
                  required
                  placeholder={item.hint || ''}
                  value={(objectives as any)[item.key]}
                  onChange={(e) =>
                    setObjectives((prev) => ({ ...prev, [item.key]: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-3 pb-8">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 bg-[#0F2942] hover:bg-[#173D63] text-white text-sm font-semibold px-6 py-2.5 rounded-lg shadow-sm transition disabled:opacity-50 cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            <span>{submitting ? 'Registering Project...' : 'Register Project & Initialize Workflows'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
