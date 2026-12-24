import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  RefreshCw,
  Download,
  ExternalLink,
  FileSpreadsheet,
  TicketCheck,
  Database,
  Loader2,
  Wifi,
  WifiOff,
  UploadCloud,
} from 'lucide-react';
import { DEPARTMENTS } from '../../config/festivalDefaults';
import {
  exportRegistrationsToExcel,
  filterRegistrationsByDateRange,
} from '../../lib/excelExport';
import {
  checkGoogleSheetsStatus,
  retryGoogleSheetsSync,
} from '../../lib/firestoreService';

const SYNC_BADGES = {
  synced: { label: 'Synced', cls: 'bg-emerald-100 text-emerald-800', icon: CheckCircle2 },
  pending: { label: 'Pending', cls: 'bg-amber-100 text-amber-800', icon: Clock },
  failed: { label: 'Failed', cls: 'bg-red-100 text-red-700', icon: AlertTriangle },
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

export default function AdminDataManagement({ registrations, events, settings }) {
  const [exportEvent, setExportEvent] = useState('');
  const [exportDept, setExportDept] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [syncFilter, setSyncFilter] = useState('');
  const [retryingId, setRetryingId] = useState(null);
  const [retryingAll, setRetryingAll] = useState(false);
  const [manualSyncing, setManualSyncing] = useState(false);
  const [connStatus, setConnStatus] = useState({ checking: true, configured: false, connected: false, mode: 'none', error: '' });
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const refreshConnectionStatus = useCallback(async () => {
    setConnStatus((prev) => ({ ...prev, checking: true }));
    try {
      const status = await checkGoogleSheetsStatus();
      setConnStatus({ checking: false, ...status });
    } catch (err) {
      setConnStatus({
        checking: false,
        configured: false,
        connected: false,
        mode: 'none',
        error: err?.message || 'Unable to check Google Sheets connection.',
      });
    }
  }, []);

  useEffect(() => {
    refreshConnectionStatus();
  }, [refreshConnectionStatus]);

  const stats = useMemo(() => {
    const total = registrations.length;
    const passes = registrations.filter((r) => r.passGenerated).length;
    const synced = registrations.filter((r) => r.sheetsSyncStatus === 'synced').length;
    const failed = registrations.filter((r) => r.sheetsSyncStatus === 'failed').length;
    const pending = total - synced - failed;

    let lastSyncedDate = null;
    for (const r of registrations) {
      if (r.sheetsSyncStatus === 'synced' && r.sheetsSyncedAt) {
        const d = toDateObj(r.sheetsSyncedAt);
        if (d && (!lastSyncedDate || d > lastSyncedDate)) {
          lastSyncedDate = d;
        }
      }
    }

    return { total, passes, synced, pending, failed, lastSyncedDate };
  }, [registrations]);

  const exportRows = useMemo(() => {
    let list = registrations;
    if (exportEvent) list = list.filter((r) => r.eventId === exportEvent);
    if (exportDept) list = list.filter((r) => r.department === exportDept);
    list = filterRegistrationsByDateRange(list, fromDate, toDate);
    return list;
  }, [registrations, exportEvent, exportDept, fromDate, toDate]);

  const tableRows = useMemo(() => {
    if (!syncFilter) return registrations;
    return registrations.filter((r) => (r.sheetsSyncStatus || 'pending') === syncFilter);
  }, [registrations, syncFilter]);

  const handleRetryOne = async (record) => {
    const registrationId = record.registrationId || record.id;
    setRetryingId(registrationId);
    setFeedback({ type: '', text: '' });
    try {
      const res = await retryGoogleSheetsSync([record]);
      if (res?.synced > 0 && res?.failed === 0) {
        setFeedback({ type: 'success', text: `Sync Successful: Google Sheets confirmed ${registrationId}.` });
      } else {
        const errText = res?.results?.[0]?.error || 'Sync failed — Google Sheets did not confirm the write.';
        setFeedback({ type: 'error', text: `${registrationId}: ${errText}` });
      }
      refreshConnectionStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not reach Google Sheets sync backend.',
      });
    } finally {
      setRetryingId(null);
    }
  };

  const handleRetryAllFailed = async () => {
    const targets = registrations.filter(
      (r) => r.sheetsSyncStatus === 'failed' || r.sheetsSyncStatus === 'pending' || !r.sheetsSyncStatus
    );

    if (targets.length === 0) {
      setFeedback({ type: 'info', text: 'No failed or pending registrations to retry.' });
      return;
    }

    setRetryingAll(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await retryGoogleSheetsSync(targets);
      if (res?.failed > 0 || !res?.synced) {
        setFeedback({
          type: 'error',
          text: `Processed ${res?.processed || 0}: ${res?.synced || 0} confirmed, ${res?.failed || 0} failed. Check connection status and row errors.`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Sync Successful: Google Sheets confirmed ${res.synced} of ${res.processed} record(s).`,
        });
      }
      refreshConnectionStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not reach Google Sheets sync backend.',
      });
    } finally {
      setRetryingAll(false);
    }
  };

  const handleManualSyncAll = async () => {
    if (registrations.length === 0) {
      setFeedback({ type: 'info', text: 'No registrations available to sync.' });
      return;
    }

    setManualSyncing(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await retryGoogleSheetsSync(registrations);
      if (res?.failed > 0 || !res?.synced) {
        setFeedback({
          type: 'error',
          text: `Manual sync finished with errors: ${res?.synced || 0} confirmed, ${res?.failed || 0} failed out of ${res?.processed || 0}.`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Sync Successful: Google Sheets confirmed all ${res.synced} registration(s) with no duplicates.`,
        });
      }
      refreshConnectionStatus();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Manual sync failed — Google Sheets backend is unreachable or unconfigured.',
      });
    } finally {
      setManualSyncing(false);
    }
  };

  const handleExport = () => {
    const parts = ['sankranti-registrations'];
    if (exportEvent) parts.push(exportEvent);
    if (exportDept) parts.push(exportDept.toLowerCase().replace(/[^a-z0-9]/g, ''));
    if (fromDate || toDate) parts.push(`${fromDate || 'start'}_to_${toDate || 'now'}`);
    exportRegistrationsToExcel(exportRows, parts.join('-'));
    setFeedback({ type: 'success', text: `Exported ${exportRows.length} rows to XLSX.` });
  };

  return (
    <div className="space-y-6">
      {/* Header + Google Sheet Direct Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900">Registration Data Management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor Firebase Firestore records, Digital Pass generation, Google Sheets synchronization, and custom Excel exports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {settings?.googleSheetUrl ? (
            <a
              href={settings.googleSheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Open Google Sheet
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">
              <FileSpreadsheet className="h-4 w-4" />
              Set Sheet URL in Settings
            </span>
          )}

          <button
            type="button"
            onClick={handleManualSyncAll}
            disabled={manualSyncing || retryingAll || registrations.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {manualSyncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
            Manual Sync All ({registrations.length})
          </button>

          <button
            type="button"
            onClick={handleRetryAllFailed}
            disabled={retryingAll || manualSyncing || (stats.failed === 0 && stats.pending === 0)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#042f8a] hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50"
          >
            {retryingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Retry Failed / Pending ({stats.failed + stats.pending})
          </button>
        </div>
      </div>

      {/* Live Google Sheets Connection Status Card */}
      <div
        className={`rounded-2xl border p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          connStatus.checking
            ? 'bg-slate-50 border-slate-200'
            : connStatus.connected
            ? 'bg-emerald-50/80 border-emerald-200'
            : !connStatus.configured
            ? 'bg-amber-50/90 border-amber-200'
            : 'bg-red-50/90 border-red-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              connStatus.checking
                ? 'bg-slate-200 text-slate-600'
                : connStatus.connected
                ? 'bg-emerald-600 text-white'
                : !connStatus.configured
                ? 'bg-amber-500 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {connStatus.checking ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : connStatus.connected ? (
              <Wifi className="h-5 w-5" />
            ) : (
              <WifiOff className="h-5 w-5" />
            )}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-slate-900">
                Google Sheets Status:{' '}
                {connStatus.checking
                  ? 'Checking…'
                  : connStatus.connected
                  ? 'Connected'
                  : !connStatus.configured
                  ? 'Not Configured'
                  : 'Connection Error'}
              </p>
              {connStatus.mode && connStatus.mode !== 'none' && (
                <span className="rounded-full bg-white/80 border border-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                  {connStatus.mode === 'service_account' ? 'Sheets API v4' : 'Apps Script Webhook'}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-700 mt-0.5">
              Last Successful Sync:{' '}
              <strong>
                {stats.lastSyncedDate
                  ? formatShortDate(stats.lastSyncedDate)
                  : 'Never'}
              </strong>
              {connStatus.connected && connStatus.sheetName && (
                <span className="ml-2 text-emerald-800">
                  · Tab: <strong>{connStatus.sheetName}</strong>
                  {connStatus.spreadsheetTitle ? ` (${connStatus.spreadsheetTitle})` : ''}
                </span>
              )}
            </p>
            {!connStatus.checking && !connStatus.connected && connStatus.error && (
              <p className="text-xs font-medium text-red-700 mt-1">{connStatus.error}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={refreshConnectionStatus}
          disabled={connStatus.checking}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${connStatus.checking ? 'animate-spin' : ''}`} />
          Test Connection
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Total Registrations', value: stats.total, icon: Database, color: 'text-sky-700 bg-sky-100' },
          { label: 'Passes Generated', value: stats.passes, icon: TicketCheck, color: 'text-indigo-700 bg-indigo-100' },
          { label: 'Sheets Synced', value: stats.synced, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-100' },
          { label: 'Sync Pending', value: stats.pending, icon: Clock, color: 'text-amber-700 bg-amber-100' },
          { label: 'Sync Failed', value: stats.failed, icon: AlertTriangle, color: 'text-red-700 bg-red-100' },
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

      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-sky-50 border-sky-200 text-sky-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Custom Excel Export Builder (All / Event / Department / Date Range) */}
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

      {/* Google Sheets Synchronization Monitor Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Google Sheets Synchronization Log</h3>
            <p className="text-[11px] text-slate-500">
              Primary source: Firebase Firestore · Reporting mirror: Google Sheets (Columns A–J)
            </p>
          </div>
          <select
            value={syncFilter}
            onChange={(e) => setSyncFilter(e.target.value)}
            aria-label="Filter sync status"
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium"
          >
            <option value="">All Sync Statuses</option>
            <option value="synced">Synced</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Reg ID</th>
                <th className="px-4 py-3 font-semibold">Participant</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Pass</th>
                <th className="px-4 py-3 font-semibold">Sheets Sync</th>
                <th className="px-4 py-3 font-semibold">Attempts / Error</th>
                <th className="px-4 py-3 font-semibold">Synced At</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                    No registration records match this sync status.
                  </td>
                </tr>
              ) : (
                tableRows.map((r) => {
                  const key = r.sheetsSyncStatus || 'pending';
                  const badge = SYNC_BADGES[key] || SYNC_BADGES.pending;
                  const BadgeIcon = badge.icon;
                  const id = r.registrationId || r.id;
                  return (
                    <tr key={id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono font-bold text-orange-700 whitespace-nowrap">{id}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.fullName}</p>
                        <p className="text-[10px] text-slate-500">{r.rollNumber} · {r.department}</p>
                      </td>
                      <td className="px-4 py-3 text-slate-700 max-w-[160px] truncate">{r.eventName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.passGenerated ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>
                          {r.passGenerated ? 'GENERATED' : 'PENDING'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                          <BadgeIcon className="h-3 w-3" />
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 max-w-[200px]">
                        <span className="font-mono text-slate-600">{r.sheetsSyncAttempts || 0}</span>
                        {r.sheetsSyncError && (
                          <p className="text-[10px] text-red-600 truncate" title={r.sheetsSyncError}>
                            {r.sheetsSyncError}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                        {formatShortDate(r.sheetsSyncedAt)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {key !== 'synced' && (
                          <button
                            type="button"
                            disabled={retryingId === id}
                            onClick={() => handleRetryOne(r)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-orange-100 hover:text-orange-700 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition-colors disabled:opacity-50"
                          >
                            {retryingId === id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            Retry
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-4 text-xs text-blue-950 leading-relaxed">
        <strong>Security Architecture:</strong> Google Sheets synchronization runs exclusively on the backend via Vercel Serverless Functions (<code className="font-mono">api/sheets-sync.js</code>, <code className="font-mono">api/sheets-status.js</code>) using either a Google Service Account (Sheets API v4) or a secret-protected Google Apps Script webhook (<code className="font-mono">google-sheets/Code.gs</code>). Zero credentials are exposed in frontend code. See <code className="font-mono">google-sheets/SETUP.md</code> for required Vercel environment variables and permissions.
      </div>
    </div>
  );
}
