import { useState, useEffect } from 'react';
import {
  FolderPlus,
  Building2,
  MapPin,
  IndianRupee,
  ArrowRight,
  Search,
  Filter,
  Layers,
} from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { ProjectSummary } from '../types/infrasetu.types';

interface ProjectsDashboardPageProps {
  onSelectProject: (projectId: string) => void;
  onCreateNew: () => void;
}

export function ProjectsDashboardPage({
  onSelectProject,
  onCreateNew,
}: ProjectsDashboardPageProps) {
  const { activeDepartment, hasPermission } = useAuth();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    async function loadProjects() {
      setLoading(true);
      try {
        const params: Record<string, string> = {};
        if (activeDepartment?.id) params.departmentId = activeDepartment.id;
        if (statusFilter) params.status = statusFilter;

        const res = await apiClient.get('/projects', { params });
        setProjects(res.data.data || []);
      } catch {
        setProjects([]);
      } finally {
        setLoading(false);
      }
    }
    loadProjects();
  }, [activeDepartment?.id, statusFilter]);

  const filteredProjects = projects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.projectCode.toLowerCase().includes(q) ||
      p.district.toLowerCase().includes(q) ||
      p.taluk.toLowerCase().includes(q)
    );
  });

  const totalCostInr = filteredProjects.reduce(
    (sum, p) => sum + Number(p.estimatedCostInr || 0),
    0
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Department Context Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Building2 className="w-4 h-4" />
              <span>
                {activeDepartment
                  ? `${activeDepartment.code} Department Workspace`
                  : 'State-Wide Multi-Department Infrastructure Portfolio'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900">
              {activeDepartment ? activeDepartment.name : 'All Infrastructure & Governance Projects'}
            </h1>
            {activeDepartment?.tamilName && (
              <div className="text-sm text-slate-500 font-medium">{activeDepartment.tamilName}</div>
            )}
            <p className="text-sm text-slate-600 max-w-3xl pt-1">
              {activeDepartment
                ? activeDepartment.mainObjective
                : 'Unified governance across Highways, Railways, Metro Rail, Revenue & Survey, Water Resources, Power, Health, Finance, and Legal & Land Acquisition.'}
            </p>
          </div>

          {hasPermission('project:create') && (
            <button
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 bg-[#0F2942] hover:bg-[#173D63] text-white font-semibold text-sm px-4 py-2.5 rounded-lg shadow-sm transition shrink-0 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Register New Project</span>
            </button>
          )}
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6 pt-5 border-t border-slate-100">
          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/70">
            <div className="text-xs text-slate-500 font-medium">Registered Projects</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">{filteredProjects.length}</div>
          </div>
          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/70">
            <div className="text-xs text-slate-500 font-medium">Total Estimated Outlay</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              ₹ {(totalCostInr / 10000000).toFixed(2)} Cr
            </div>
          </div>
          <div className="bg-slate-50 rounded-lg p-3.5 border border-slate-200/70">
            <div className="text-xs text-slate-500 font-medium">Project Categories Supported</div>
            <div className="text-2xl font-bold text-slate-900 mt-0.5">
              {activeDepartment ? activeDepartment.categories.length : 38}
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by project code, title, district, or taluk..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-500" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
          >
            <option value="">All Statuses</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="IN_EXECUTION">In Execution</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>
      </div>

      {/* Projects List */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Loading infrastructure projects...
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">
            No Projects Registered in This View Yet
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Register an infrastructure project to configure its department-specific technical parameters, define its 10-point objective, and run PostGIS cadastral parcel intersections.
          </p>
          {hasPermission('project:create') && (
            <button
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 bg-[#0F2942] hover:bg-[#173D63] text-white text-sm font-semibold px-4 py-2 rounded-lg transition cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create First Project</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProjects.map((proj) => (
            <div
              key={proj.id}
              onClick={() => onSelectProject(proj.id)}
              className="bg-white rounded-xl border border-slate-200 hover:border-[#0F2942] shadow-sm hover:shadow transition p-5 flex flex-col justify-between cursor-pointer group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-bold bg-slate-100 text-[#0F2942] px-2.5 py-0.5 rounded">
                    {proj.projectCode}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 rounded">
                      {proj.dataRecordType}
                    </span>
                    <span className="text-[11px] font-semibold bg-blue-50 text-blue-800 px-2 py-0.5 rounded">
                      {proj.status}
                    </span>
                  </div>
                </div>

                <h3 className="text-base font-bold text-slate-900 group-hover:text-[#0F2942] transition line-clamp-2">
                  {proj.title}
                </h3>

                <div className="text-xs font-medium text-slate-500 mt-1">
                  {proj.departmentName} • {proj.categoryName}
                </div>

                <p className="text-xs text-slate-600 mt-2.5 line-clamp-2">{proj.description}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    {proj.taluk}, {proj.district}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                    {(Number(proj.estimatedCostInr) / 10000000).toFixed(2)} Cr
                  </span>
                </div>

                <span className="inline-flex items-center gap-1 font-semibold text-[#0F2942] group-hover:translate-x-0.5 transition">
                  Open Command View <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
