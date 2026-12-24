import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { DEPARTMENTS } from '../../config/festivalDefaults';
import { exportRegistrationsToExcel, filterRegistrationsByDateRange } from '../../lib/excelExport';

export default function AdminExcelExport({ registrations }) {
  const [dept, setDept] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [exportedMsg, setExportedMsg] = useState('');

  const filtered = useMemo(() => {
    let list = registrations;
    if (dept) list = list.filter((r) => r.department === dept);
    if (status) list = list.filter((r) => (r.status || 'confirmed') === status);
    return filterRegistrationsByDateRange(list, fromDate, toDate);
  }, [registrations, dept, status, fromDate, toDate]);

  const handleDownload = (rows, suffix) => {
    exportRegistrationsToExcel(rows, `sankranti-kite-flying-${suffix}`);
    setExportedMsg(`Downloaded ${rows.length} registration record(s) as .xlsx.`);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Excel Export (.XLSX)</h2>
              <p className="text-xs text-slate-500">Export formatted spreadsheets for Kite Flying registrations by department, status, or date range.</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleDownload(registrations, 'all')}
            disabled={registrations.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export All ({registrations.length})
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label htmlFor="ex-dept" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Department
            </label>
            <select
              id="ex-dept"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ex-status" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Status
            </label>
            <select
              id="ex-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="confirmed">Confirmed</option>
              <option value="checked_in">Checked In</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label htmlFor="ex-from" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              From Date
            </label>
            <input
              id="ex-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="ex-to" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              To Date
            </label>
            <input
              id="ex-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <p className="text-xs font-medium text-slate-600">
            Matching records: <strong className="text-slate-900">{filtered.length}</strong>
          </p>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => handleDownload(filtered, dept ? dept.toLowerCase().replace(/[^a-z0-9]/g, '') : 'filtered')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#042f8a] hover:bg-orange-600 px-5 py-2.5 text-xs font-bold text-white transition-colors disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export Filtered XLSX ({filtered.length})
          </button>
        </div>

        {exportedMsg && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {exportedMsg}
          </div>
        )}
      </div>
    </div>
  );
}
