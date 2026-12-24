import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  Loader2,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { DEPARTMENTS } from '../../config/festivalDefaults';
import { exportRegistrationsToExcel } from '../../lib/excelExport';
import {
  deleteRegistrationRecord,
  deleteRegistrationRecords,
  updateRegistrationStatus,
} from '../../lib/firestoreService';

const STATUS_BADGES = {
  confirmed: 'bg-sky-100 text-sky-800',
  checked_in: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminRegistrations({ registrations, events, canDelete = true }) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // Selection & deletion state
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleteTarget, setDeleteTarget] = useState(null); // single record modal
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false); // bulk delete modal
  const [deleting, setDeleting] = useState(false);
  const selectAllRef = useRef(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return registrations.filter((r) => {
      if (eventFilter && r.eventId !== eventFilter) return false;
      if (deptFilter && r.department !== deptFilter) return false;
      if (statusFilter && r.status !== statusFilter) return false;
      if (q) {
        const hay = `${r.registrationId || ''} ${r.fullName || ''} ${r.rollNumber || ''} ${r.email || ''} ${r.phone || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [registrations, search, eventFilter, deptFilter, statusFilter]);

  // Keep selectedIds pruned if records are deleted externally or locally
  useEffect(() => {
    const existingIds = new Set(registrations.map((r) => r.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      let changed = false;
      const next = new Set();
      prev.forEach((id) => {
        if (existingIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed ? next : prev;
    });
  }, [registrations]);

  const filteredIds = useMemo(() => filtered.map((r) => r.id), [filtered]);
  const selectedVisibleCount = useMemo(
    () => filteredIds.filter((id) => selectedIds.has(id)).length,
    [filteredIds, selectedIds]
  );
  const allVisibleSelected = filteredIds.length > 0 && selectedVisibleCount === filteredIds.length;
  const someVisibleSelected = selectedVisibleCount > 0 && !allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  const selectedRecords = useMemo(
    () => registrations.filter((r) => selectedIds.has(r.id)),
    [registrations, selectedIds]
  );

  const toggleOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        filteredIds.forEach((id) => next.delete(id));
      } else {
        filteredIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleStatusChange = async (regId, newStatus) => {
    setUpdatingId(regId);
    setFeedback({ type: '', text: '' });
    try {
      await updateRegistrationStatus(regId, newStatus);
      if (selected?.id === regId || selected?.registrationId === regId) {
        setSelected((prev) => ({ ...prev, status: newStatus }));
      }
      setFeedback({ type: 'success', text: `Updated ${regId} to ${newStatus.replace('_', ' ')}.` });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to update status.' });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setFeedback({ type: '', text: '' });
    const regLabel = deleteTarget.registrationId || deleteTarget.id;
    const participantName = deleteTarget.fullName || 'Participant';

    try {
      await deleteRegistrationRecord(deleteTarget);
      setSelectedIds((prev) => {
        if (!prev.has(deleteTarget.id)) return prev;
        const next = new Set(prev);
        next.delete(deleteTarget.id);
        return next;
      });
      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        text: `Deleted registration ${regLabel} (${participantName}) permanently.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || `Failed to delete registration ${regLabel}. Please try again.`,
      });
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedRecords.length === 0 || deleting) return;
    setDeleting(true);
    setFeedback({ type: '', text: '' });

    try {
      const result = await deleteRegistrationRecords(selectedRecords);
      const deletedSet = new Set(result.deletedIds);

      if (selected && deletedSet.has(selected.id)) {
        setSelected(null);
      }
      setSelectedIds((prev) => {
        const next = new Set();
        prev.forEach((id) => {
          if (!deletedSet.has(id)) next.add(id);
        });
        return next;
      });

      setBulkDeleteOpen(false);
      if (result.failedCount > 0) {
        setFeedback({
          type: 'error',
          text: `Deleted ${result.deletedCount} registration(s), but ${result.failedCount} failed. ${result.error || ''}`.trim(),
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Successfully deleted ${result.deletedCount} selected registration(s) permanently.`,
        });
      }
    } catch (err) {
      setBulkDeleteOpen(false);
      setFeedback({
        type: 'error',
        text: err?.message || 'Failed to delete selected registrations. No remaining records were changed.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const totalColumns = canDelete ? 7 : 6;

  return (
    <div className="space-y-4">
      {/* Filters Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 shadow-sm flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, roll, ID, email..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-3 py-2.5 text-sm focus:bg-white focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter by event"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.name}
              </option>
            ))}
          </select>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            aria-label="Filter by department"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="confirmed">Confirmed</option>
            <option value="checked_in">Checked In</option>
            <option value="pending">Pending</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <button
            type="button"
            onClick={() => exportRegistrationsToExcel(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white transition-colors disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export Excel ({filtered.length})
          </button>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {canDelete && selectedIds.size > 0 && (
        <div className="rounded-2xl border border-red-200 bg-red-50/95 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-red-900">
            <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-red-600 px-2 text-[11px] font-bold text-white tabular-nums">
              {selectedIds.size}
            </span>
            <span>
              {selectedIds.size === 1
                ? '1 registration selected'
                : `${selectedIds.size} registrations selected`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={clearSelection}
              disabled={deleting}
              className="rounded-xl border border-red-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors disabled:opacity-50"
            >
              Clear Selection
            </button>
            <button
              type="button"
              onClick={() => setBulkDeleteOpen(true)}
              disabled={deleting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Bulk Delete ({selectedIds.size})
            </button>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback({ type: '', text: '' })}
            aria-label="Dismiss notification"
            className="rounded p-0.5 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
                {canDelete && (
                  <th className="w-10 px-4 py-3">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={toggleSelectAllVisible}
                      disabled={filtered.length === 0 || deleting}
                      aria-label="Select all visible registrations"
                      className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-400 cursor-pointer disabled:cursor-not-allowed"
                    />
                  </th>
                )}
                <th className="px-4 py-3 font-semibold">Reg ID</th>
                <th className="px-4 py-3 font-semibold">Participant</th>
                <th className="px-4 py-3 font-semibold">Dept / Year</th>
                <th className="px-4 py-3 font-semibold">Event</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={totalColumns} className="px-4 py-12 text-center text-slate-400">
                    No matching registrations found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const isChecked = selectedIds.has(r.id);
                  return (
                    <tr
                      key={r.id}
                      className={`transition-colors ${
                        isChecked ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      {canDelete && (
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleOne(r.id)}
                            disabled={deleting}
                            aria-label={`Select registration ${r.registrationId || r.id}`}
                            className="h-4 w-4 rounded border-slate-300 text-red-600 focus:ring-red-400 cursor-pointer"
                          />
                        </td>
                      )}
                      <td className="px-4 py-3 font-mono font-bold text-orange-700 whitespace-nowrap">
                        {r.registrationId || r.id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">{r.fullName}</p>
                        <p className="text-[11px] text-slate-500 font-mono">{r.rollNumber}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                        <span className="font-medium">{r.department}</span>
                        <span className="block text-[11px] text-slate-500">{r.academicYear}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-700 max-w-[200px] truncate">{r.eventName}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <select
                          value={r.status || 'confirmed'}
                          disabled={updatingId === r.id || deleting}
                          onChange={(e) => handleStatusChange(r.id, e.target.value)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-300 ${
                            STATUS_BADGES[r.status] || STATUS_BADGES.confirmed
                          }`}
                        >
                          <option value="confirmed">CONFIRMED</option>
                          <option value="checked_in">CHECKED IN</option>
                          <option value="pending">PENDING</option>
                          <option value="cancelled">CANCELLED</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelected(r)}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">View</span>
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => setDeleteTarget(r)}
                              aria-label={`Delete registration ${r.registrationId || r.id}`}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-50 hover:bg-red-600 text-red-700 hover:text-white border border-red-200 hover:border-red-600 px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Delete</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Participant Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="font-mono text-xs font-bold text-orange-600">{selected.registrationId}</p>
                <h3 className="text-xl font-extrabold text-slate-900">{selected.fullName}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close participant details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="space-y-2.5 text-sm border-y border-slate-100 py-4">
              {[
                ['Roll Number', selected.rollNumber],
                ['Department', selected.department],
                ['Academic Year', selected.academicYear],
                ['Phone', selected.phone],
                ['Email', selected.email],
                ['Event', selected.eventName],
                ['Status', String(selected.status || 'confirmed').replace('_', ' ').toUpperCase()],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="font-semibold text-slate-900 text-right break-all">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex gap-2">
              {selected.status !== 'checked_in' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange(selected.id, 'checked_in')}
                  className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 py-2.5 text-xs font-bold text-white"
                >
                  Mark Checked In
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 py-2.5 text-xs font-bold text-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Individual Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-single-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-red-100">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <Trash2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 id="delete-single-title" className="text-base sm:text-lg font-extrabold text-slate-900">
                  Delete Registration
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Are you sure you want to permanently delete this registration?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-3.5 text-xs sm:text-sm space-y-1.5">
              <div className="flex justify-between gap-3">
                <span className="text-red-700 font-medium">Participant</span>
                <span className="font-bold text-slate-900 text-right break-words">{deleteTarget.fullName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-red-700 font-medium">Registration ID</span>
                <span className="font-mono font-bold text-red-800">{deleteTarget.registrationId || deleteTarget.id}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-red-700 font-medium">Roll Number</span>
                <span className="font-mono font-semibold text-slate-800">{deleteTarget.rollNumber || '—'}</span>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-500">
              This action cannot be undone. The participant&apos;s QR pass will immediately show <strong>NOT FOUND</strong> and their record will be removed from exports and statistics.
            </p>

            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 py-2.5 text-xs sm:text-sm font-bold text-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmSingleDelete}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Confirm Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {bulkDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-bulk-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-red-100">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h3 id="delete-bulk-title" className="text-base sm:text-lg font-extrabold text-slate-900">
                  Bulk Delete ({selectedRecords.length})
                </h3>
                <p className="mt-1 text-xs sm:text-sm text-slate-600">
                  Are you sure you want to permanently delete <strong>{selectedRecords.length}</strong> selected registration{selectedRecords.length === 1 ? '' : 's'}?
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-2xl bg-red-50 border border-red-200 p-3.5 max-h-40 overflow-y-auto space-y-1.5 text-xs">
              {selectedRecords.slice(0, 8).map((r) => (
                <div key={r.id} className="flex justify-between gap-2">
                  <span className="font-semibold text-slate-900 truncate">{r.fullName}</span>
                  <span className="font-mono font-bold text-red-800 shrink-0">{r.registrationId || r.id}</span>
                </div>
              ))}
              {selectedRecords.length > 8 && (
                <p className="pt-1 text-[11px] font-medium text-red-700">
                  ...and {selectedRecords.length - 8} more registration(s)
                </p>
              )}
            </div>

            <p className="mt-3 text-[11px] text-slate-500">
              All selected records will be safely deleted in batches from Firebase Firestore. Their QR passes will return <strong>NOT FOUND</strong> and they will be removed from exports and statistics.
            </p>

            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setBulkDeleteOpen(false)}
                className="flex-1 rounded-xl bg-slate-100 hover:bg-slate-200 py-2.5 text-xs sm:text-sm font-bold text-slate-800 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmBulkDelete}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 hover:bg-red-700 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors disabled:opacity-60"
              >
                {deleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    Confirm Delete ({selectedRecords.length})
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
