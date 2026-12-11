import { useState, useEffect } from 'react';
import { ShieldAlert } from 'lucide-react';
import { apiClient } from '../api/client';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .get('/audit-logs')
      .then((res) => setLogs(res.data.data || []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-2 text-[#0F2942] font-bold text-lg">
          <ShieldAlert className="w-5 h-5 text-amber-600" />
          <span>Immutable Governance Audit Trail</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Append-only record of officer logins, project registrations, alignment intersections, workflow decisions, financial entries, and report exports.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading audit logs...</div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor &amp; Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Entity</th>
                <th className="py-3 px-4">Reason / Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-semibold text-slate-900">{entry.actorName}</div>
                    <div className="text-[11px] text-slate-500">{entry.userRole}</div>
                  </td>
                  <td className="py-2.5 px-4 font-mono font-bold text-[#0F2942]">{entry.action}</td>
                  <td className="py-2.5 px-4">{entry.entityType}</td>
                  <td className="py-2.5 px-4 text-slate-600">
                    {entry.reason || entry.sourceReference || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
