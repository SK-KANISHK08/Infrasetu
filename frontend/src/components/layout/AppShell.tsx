import React from 'react';
import {
  Building2,
  LayoutDashboard,
  FolderPlus,
  Map,
  ShieldAlert,
  LogOut,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export type ActiveNavSection =
  | 'PROJECTS_LIST'
  | 'REGISTER_PROJECT'
  | 'PROJECT_DETAIL'
  | 'GLOBAL_GIS_MAP'
  | 'AUDIT_LOGS';

interface AppShellProps {
  activeSection: ActiveNavSection;
  onNavigate: (section: ActiveNavSection) => void;
  children: React.ReactNode;
}

export function AppShell({ activeSection, onNavigate, children }: AppShellProps) {
  const { user, departments, activeDepartment, setActiveDepartment, logout, hasPermission } =
    useAuth();

  if (!user) return null;

  return (
    <div className="min-h-screen flex flex-col bg-slate-100">
      {/* Top Official Governance Bar */}
      <header className="bg-[#0F2942] text-white border-b-2 border-amber-500 px-4 lg:px-6 py-3 sticky top-0 z-30 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand & Active Department Selector */}
          <div className="flex items-center gap-4">
            <div
              onClick={() => onNavigate('PROJECTS_LIST')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <div className="bg-amber-500 text-[#0F2942] p-1.5 rounded-md">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-base leading-tight tracking-tight">InfraSetu</div>
                <div className="text-[11px] text-slate-300 leading-tight">
                  Infrastructure &amp; Land Governance
                </div>
              </div>
            </div>

            <div className="h-7 w-px bg-slate-700 hidden sm:block" />

            {/* Department Workspace Switcher */}
            <div className="flex items-center gap-2">
              <label className="text-xs text-slate-300 hidden md:inline">Department Workspace:</label>
              <select
                value={activeDepartment?.id || ''}
                onChange={(e) => {
                  const found = departments.find((d) => d.id === e.target.value) || null;
                  setActiveDepartment(found);
                }}
                className="bg-slate-800 border border-slate-600 text-white text-xs sm:text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="">All Departments (State Overview)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortName} — {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Right Officer Identity & Demo Notice */}
          <div className="flex items-center gap-3">
            {user.isDemoAccount && (
              <span className="hidden xl:inline-flex items-center gap-1 text-[11px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-1 rounded-full font-medium">
                DEMO_DATA MODE
              </span>
            )}

            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-white">{user.fullName}</div>
              <div className="text-[11px] text-amber-300">
                {user.roleName} {user.assignedDistrict ? `• ${user.assignedDistrict}` : ''}
              </div>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-red-900/70 text-slate-200 hover:text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Body: Left Dynamic Sidebar + Workspace */}
      <div className="flex-1 flex">
        {/* Left Navigation Sidebar */}
        <aside className="w-64 bg-white border-r border-slate-200 hidden lg:flex flex-col justify-between p-4 shrink-0">
          <div className="space-y-6">
            {/* Core Platform Views */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2">
                Governance Console
              </div>
              <nav className="space-y-1">
                <button
                  onClick={() => onNavigate('PROJECTS_LIST')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    activeSection === 'PROJECTS_LIST' || activeSection === 'PROJECT_DETAIL'
                      ? 'bg-[#0F2942] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Department Projects</span>
                </button>

                {hasPermission('project:create') && (
                  <button
                    onClick={() => onNavigate('REGISTER_PROJECT')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                      activeSection === 'REGISTER_PROJECT'
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <FolderPlus className="w-4 h-4" />
                    <span>Register New Project</span>
                  </button>
                )}

                <button
                  onClick={() => onNavigate('GLOBAL_GIS_MAP')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    activeSection === 'GLOBAL_GIS_MAP'
                      ? 'bg-[#0F2942] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span>GIS &amp; Cadastral Explorer</span>
                </button>

                {hasPermission('audit:view') && (
                  <button
                    onClick={() => onNavigate('AUDIT_LOGS')}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                      activeSection === 'AUDIT_LOGS'
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ShieldAlert className="w-4 h-4" />
                    <span>Immutable Audit Trail</span>
                  </button>
                )}
              </nav>
            </div>

            {/* Department-Specific Configured Modules (From PostgreSQL) */}
            {activeDepartment && activeDepartment.configuration && (
              <div className="pt-4 border-t border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-1">
                  {activeDepartment.shortName} Modules
                </div>
                <p className="text-[11px] text-slate-500 px-2 mb-2.5 leading-snug">
                  Configured dynamically for {activeDepartment.name}
                </p>
                <div className="space-y-1">
                  {activeDepartment.configuration.sidebarModules.map((modName) => (
                    <div
                      key={modName}
                      onClick={() => onNavigate('PROJECTS_LIST')}
                      className="flex items-center gap-2 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 rounded cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{modName}</span>
                    </div>
                  ))}
                </div>

                {/* Enabled GIS Layers Badge List */}
                <div className="mt-4 pt-3 border-t border-slate-100 px-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 mb-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>Enabled Spatial Layers</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {activeDepartment.configuration.enabledGisLayers.map((layer) => (
                      <span
                        key={layer}
                        className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-mono"
                      >
                        {layer}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Governance Notice */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500 leading-relaxed">
            <strong>Role:</strong> {user.roleCode}
            <br />
            Spatial areas use WGS84/PostGIS geography. AI insights require officer verification.
          </div>
        </aside>

        {/* Main Content Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
