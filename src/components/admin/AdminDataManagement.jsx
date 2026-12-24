import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Download,
  TicketCheck,
  Database,
  ShieldCheck,
} from 'lucide-react';
import { DEPARTMENTS } from '../../config/festivalDefaults';
import {
  exportRegistrationsToExcel,
  filterRegistrationsByDateRange,
} from '../../lib/excelExport';

const STATUS_BADGES = {
  confirmed: { label: 'Confirmed', cls: 'bg-sky-100 text-sky-800' },
  checked_in: { label: 'Checked In', cls: 'bg-emerald-100 text-emerald-800' },
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-700' },
};

function toDateObj(ts) {
  if (!ts) return null;
  const d = typeof ts.toDate === 'function' ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatShortDate(ts) {
  const d = toDateObj(ts);
  if (!d) return '—';
  return d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function AdminDataManagement({ registrations, events }) {
  const [exportEvent, setExportEvent] = useState('');
  const [exportDept, setExportDept] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [feedback, setFeedback] = useState('');

  const stats = useMemo(() => {
    const total = registrations.length;
    const confirmed = registrations.filter((r) => (r.status || 'confirmed') === 'confirmed').length;
    const checkedIn = registrations.filter((r) => r.status === 'checked_in').length;
    const cancelled = registrations.filter((r) => r.status === 'cancelled').length;
    const passes = registrations.filter((r) => r.passGenerated).length;
    return { total, confirmed, checkedIn, cancelled, passes };
  }, [registrations]);

  const exportRows = useMemo(() => {
    let list = registrations;
    if (exportEvent) list = list.filter((r) => r.eventId === exportEvent);
    if (exportDept) list = list.filter((r) => r.department === exportDept);
    list = filterRegistrationsByDateRange(list, fromDate, toDate);
    return list;
  }, [registrations, exportEvent, exportDept, fromDate, toDate]);

  const tableRows = useMemo(() => {
    if (!statusFilter) return registrations;
    return registrations.filter((r) => (r.status || 'confirmed') === statusFilter);
  }, [registrations, statusFilter]);

  const handleExport = () => {
    const parts = ['sankranti-registrations'];
    if (exportEvent) parts.push(exportEvent);
    if (exportDept) parts.push(exportDept.toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (fromDate || toDate) parts.push(`${fromDate || 'start'}_to_${toDate || 'now'}`);
    exportRegistrationsToExcel(exportRows, parts.join('-'));
    setFeedback(`Exported ${exportRows.length} record(s) to XLSX.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Registration Data Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor Firebase Firestore registration records, digital pass generation, verification status, and Excel exports.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
          <Database className="h-3.5 w-3.5" />
          Firebase Firestore Primary DB
        </span>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Registrations', value: stats.total, icon: Database, color: 'text-sky-700 bg-sky-100' },
          { label: 'Confirmed', value: stats.confirmed, icon: ShieldCheck, color: 'text-blue-700 bg-blue-100' },
          { label: 'Checked In', value: stats.checkedIn, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-100' },
          { label: 'Passes Generated', value: stats.passes, icon: TicketCheck, color: 'text-indigo-700 bg-indigo-100' },
          { label: 'Cancelled', value: stats.cancelled, icon: XCircle, color: 'text-red-700 bg-red-100' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm">
              <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${k.color} mb-2`}>
                <Icon className="h-4 w-4" />
              </span>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums">{k.value}</p>
              <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{k.label}</p>
            </div>
          );
        })}
      </div>

      {feedback && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          {feedback}
        </div>
      )}

      {/* Custom Excel Export Builder */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Excel Export (.XLSX)</h3>
            <p className="text-xs text-slate-500">Filter by event, department, or date range and download a formatted spreadsheet.</p>
          </div>
          <span className="text-xs font-semibold text-slate-600 bg-slate-100 rounded-full px-3 py-1">
            {exportRows.length} matching records
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <select
            value={exportEvent}
            onChange={(e) => setExportEvent(e.target.value)}
            aria-label="Export filter event"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>

          <select
            value={exportDept}
            onChange={(e) => setExportDept(e.target.value)}
            aria-label="Export filter department"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-medium"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
          />

          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs"
          />

          <button
            type="button"
            onClick={handleExport}
            disabled={exportRows.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Download XLSX
          </button>
        </div>
      </div>

      {/* Registration Records Summary Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Firestore Registration Records</h3>
            <p className="text-[11px] text-slate-500">
              Live participant records stored securely in Firebase Firestore
            </p>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter registration status"
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Reg ID</th>
                <th className="px-4 py-3 font-semibold">Participant</th>
                <th className="px-4 py-3 font-semibold">Department</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Pass</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Registered At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400">
                    No registration records match this status.
                  </td>
                </tr>
              ) : (
                tableRows.map((r) => {
                  const key = r.status || 'confirmed';
                  const badge = STATUS_BADGES[key] || STATUS_BADGES.confirmed;
                  const id = r.registrationId || r.id;
                  return (
                    <tr key={id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold text-orange-700 whitespace-nowrap">{id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.fullName}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{r.rollNumber}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                        {r.department}
                        <span className="block text-[10px] text-slate-500">{r.academicYear}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700 max-w-[160px] truncate">{r.eventName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.passGenerated ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                          {r.passGenerated ? 'GENERATED' : 'PENDING'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                        {formatShortDate(r.createdAt || r.createdAtISO)}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
