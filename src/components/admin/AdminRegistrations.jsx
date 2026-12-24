import { useMemo, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
import { DEPARTMENTS } from '../../config/festivalDefaults';
import { exportRegistrationsToExcel } from '../../lib/excelExport';
import { updateRegistrationStatus } from '../../lib/firestoreService';

const STATUS_BADGES = {
  confirmed: 'bg-sky-100 text-sky-800',
  checked_in: 'bg-emerald-100 text-emerald-800',
  pending: 'bg-amber-100 text-amber-800',
  cancelled: 'bg-red-100 text-red-700',
};

export default function AdminRegistrations({ registrations, events }) {
  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState('');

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

  const handleStatusChange = async (regId, newStatus) => {
    setUpdatingId(regId);
    setFeedback('');
    try {
      await updateRegistrationStatus(regId, newStatus);
      if (selected?.registrationId === regId) {
        setSelected((prev) => ({ ...prev, status: newStatus }));
      }
      setFeedback(`Updated ${regId} to ${newStatus.replace('_', ' ')}.`);
    } catch (err) {
      setFeedback(err?.message || 'Failed to update status.');
    } finally {
      setUpdatingId(null);
    }
  };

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

      {feedback && (
        <div className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2 text-xs font-medium text-sky-900">
          {feedback}
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-500">
              <tr>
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
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-400">
                    No matching registrations found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/80 transition-colors">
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
                        disabled={updatingId === r.id}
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
                      <button
                        type="button"
                        onClick={() => setSelected(r)}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))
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
    </div>
  );
}
