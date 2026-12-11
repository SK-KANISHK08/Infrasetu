import React, { useState, useEffect } from 'react';
import { ShieldCheck, Building2, KeyRound, UserCheck, AlertCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { DemoAccountOption } from '../types/infrasetu.types';

export function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('engineer.highways@infrasetu.demo');
  const [password, setPassword] = useState('Demo@1234');
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiClient
      .get('/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.data.data || []))
      .catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to sign in. Verify backend server is running.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickDemoLogin(demoEmail: string) {
    setEmail(demoEmail);
    setPassword('Demo@1234');
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, 'Demo@1234');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col justify-between">
      {/* Top Official Header */}
      <header className="bg-[#0F2942] text-white border-b-4 border-amber-500 px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 text-[#0F2942] p-2 rounded-lg font-bold">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                InfraSetu <span className="text-amber-400 font-normal">| Government Edition</span>
              </h1>
              <p className="text-xs text-slate-300">
                Multi-Department Infrastructure Planning, GIS Spatial Alignment &amp; Land Governance Platform
              </p>
            </div>
          </div>
          <span className="text-xs bg-slate-800 border border-slate-600 px-3 py-1.5 rounded-full text-amber-300 font-medium">
            EVALUATION &amp; DEMO ENVIRONMENT
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto px-4 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Officer Sign-In Form */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2 text-[#0F2942] font-semibold text-lg mb-1">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <span>Authorized Officer Sign-In</span>
          </div>
          <p className="text-sm text-slate-500 mb-6">
            Role-based access control enforces departmental workflows, spatial editing, and audit logging.
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Official / Demo Email ID
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                placeholder="officer@infrasetu.demo"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#0F2942]"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#0F2942] hover:bg-[#163A5F] text-white font-semibold py-2.5 px-4 rounded-lg transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Authenticating Session...' : 'Sign In to Workspace'}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-100 text-xs text-slate-500">
            All logins, alignment edits, parcel verifications, and report exports are recorded in the immutable audit trail.
          </div>
        </div>

        {/* Right: One-Click Demo Role Evaluator Cards */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#0F2942]" />
              <span>Quick Evaluation Role Switcher (Demo Accounts)</span>
            </h2>
            <span className="text-xs font-mono bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded">
              Password: Demo@1234
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-5">
            Select any role below to test how InfraSetu adapts permissions, workflows, and department views:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {demoAccounts.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemoLogin(acc.email)}
                className="text-left p-3.5 rounded-lg border border-slate-200 hover:border-[#0F2942] hover:bg-slate-50 transition group cursor-pointer"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-[#0F2942] group-hover:underline">
                    {acc.roleName}
                  </span>
                  {acc.departmentName && (
                    <span className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-medium">
                      {acc.departmentName}
                    </span>
                  )}
                </div>
                <div className="text-sm font-semibold text-slate-800">{acc.fullName}</div>
                <div className="text-xs text-slate-500 truncate">{acc.designation}</div>
                <div className="text-[11px] font-mono text-slate-400 mt-1">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-3 px-6 text-center text-xs text-slate-500">
        InfraSetu Governance Architecture • Spatial computations use WGS84/PostGIS geography • Sample cadastral records labelled DEMO_DATA
      </footer>
    </div>
  );
}
