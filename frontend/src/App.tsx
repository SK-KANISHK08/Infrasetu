import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { AppShell, type ActiveNavSection } from './components/layout/AppShell';
import { ProjectsDashboardPage } from './pages/ProjectsDashboardPage';
import { RegisterProjectPage } from './pages/RegisterProjectPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { GisAlignmentPlanner } from './components/gis/GisAlignmentPlanner';
import { AuditLogsPage } from './pages/AuditLogsPage';

function InfraSetuRouter() {
  const { user, isLoading } = useAuth();
  const [activeSection, setActiveSection] = useState<ActiveNavSection>('PROJECTS_LIST');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-sm font-medium text-slate-600">
        Initializing InfraSetu Secure Session...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <AppShell
      activeSection={activeSection}
      onNavigate={(section) => {
        setActiveSection(section);
      }}
    >
      {activeSection === 'PROJECTS_LIST' && (
        <ProjectsDashboardPage
          onSelectProject={(projId) => {
            setSelectedProjectId(projId);
            setActiveSection('PROJECT_DETAIL');
          }}
          onCreateNew={() => setActiveSection('REGISTER_PROJECT')}
        />
      )}

      {activeSection === 'REGISTER_PROJECT' && (
        <RegisterProjectPage
          onCancel={() => setActiveSection('PROJECTS_LIST')}
          onProjectCreated={(newProjId) => {
            setSelectedProjectId(newProjId);
            setActiveSection('PROJECT_DETAIL');
          }}
        />
      )}

      {activeSection === 'PROJECT_DETAIL' && selectedProjectId && (
        <ProjectDetailPage
          projectId={selectedProjectId}
          onBack={() => setActiveSection('PROJECTS_LIST')}
        />
      )}

      {activeSection === 'GLOBAL_GIS_MAP' && (
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
            <h1 className="text-xl font-bold text-slate-900">
              State-Wide GIS &amp; Cadastral Parcel Explorer
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Inspect cadastral survey parcels, toggle satellite imagery, or import GeoJSON / Shapefile ZIP datasets into PostGIS.
            </p>
          </div>
          <GisAlignmentPlanner />
        </div>
      )}

      {activeSection === 'AUDIT_LOGS' && <AuditLogsPage />}
    </AppShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <InfraSetuRouter />
    </AuthProvider>
  );
}