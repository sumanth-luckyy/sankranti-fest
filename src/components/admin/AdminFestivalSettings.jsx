import { useState } from 'react';
import { Save, CalendarClock, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import { buildKolkataISO, formatEventDisplayDate } from '../../config/festivalDefaults';
import { enforceSingleKiteFlyingEvent, saveFestivalSettings } from '../../lib/firestoreService';
import CountdownTimer from '../CountdownTimer';

export default function AdminFestivalSettings({ settings, onRefresh }) {
  const [form, setForm] = useState({
    festivalName: settings.festivalName || 'Sankranti Fest',
    edition: settings.edition || '2027',
    tagline: settings.tagline || 'Fly High. Celebrate Higher.',
    eventDate: settings.eventDate || '2027-01-14',
    eventTime: settings.eventTime || '09:00',
    timezone: 'Asia/Kolkata',
    venue: settings.venue || 'College Grounds',
    googleSheetUrl: settings.googleSheetUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const previewISO = buildKolkataISO(form.eventDate, form.eventTime);
  const displayDate = formatEventDisplayDate(form.eventDate, form.eventTime);

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.eventDate)) {
      setFeedback({ type: 'error', text: 'Please select a valid Event Date (YYYY-MM-DD).' });
      return;
    }
    if (!/^\d{2}:\d{2}$/.test(form.eventTime)) {
      setFeedback({ type: 'error', text: 'Please select a valid Event Time (HH:MM).' });
      return;
    }
    const iso = buildKolkataISO(form.eventDate, form.eventTime);
    if (!iso || Number.isNaN(new Date(iso).getTime())) {
      setFeedback({ type: 'error', text: 'Invalid date or time combination.' });
      return;
    }
    if (form.googleSheetUrl.trim()) {
      try {
        new URL(form.googleSheetUrl.trim());
      } catch {
        setFeedback({ type: 'error', text: 'Google Sheets Report URL must be a valid https:// URL.' });
        return;
      }
    }

    setSaving(true);
    try {
      await saveFestivalSettings({
        festivalName: form.festivalName.trim() || 'Sankranti Fest',
        edition: form.edition.trim() || '2027',
        tagline: form.tagline.trim(),
        eventDate: form.eventDate,
        eventTime: form.eventTime,
        timezone: 'Asia/Kolkata',
        eventDateISO: iso,
        eventDateLabel: displayDate.dateLabel,
        eventDayLabel: displayDate.dayLabel,
        venue: form.venue.trim() || 'College Grounds',
        googleSheetUrl: form.googleSheetUrl.trim(),
      });
      setFeedback({
        type: 'success',
        text: 'Festival countdown & event settings saved! Public website updates automatically.',
      });
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to save festival settings.' });
    } finally {
      setSaving(false);
    }
  };

  const handleCleanupEvents = async () => {
    if (
      !window.confirm(
        'Remove all obsolete events (Cultural Events, Food Stalls, Competitions) from the events collection and keep ONLY Kite Flying? Existing participant registrations will NOT be deleted.'
      )
    ) {
      return;
    }
    setCleaning(true);
    setFeedback({ type: '', text: '' });
    try {
      const res = await enforceSingleKiteFlyingEvent();
      setFeedback({
        type: 'success',
        text: `Events synchronized: removed ${res.removed} obsolete event(s). Only Kite Flying is active. All participant records are intact.`,
      });
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not update events collection.' });
    } finally {
      setCleaning(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow">
              <CalendarClock className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Festival Settings & Countdown</h2>
              <p className="text-xs text-slate-500">Changes save to Firestore and update the live public countdown instantly.</p>
            </div>
          </div>
          <span className="rounded-full bg-blue-50 border border-blue-200 px-3 py-1 text-[11px] font-bold text-blue-800">
            Time Zone: Asia/Kolkata (IST)
          </span>
        </div>

        {/* Live Countdown Preview */}
        <div className="rounded-2xl bg-gradient-to-r from-[#042f8a] via-[#0b56cf] to-[#d97706] p-5 text-white">
          <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200 mb-2">
            Live Countdown Preview ({displayDate.dateLabel} · {form.eventTime} IST)
          </p>
          <CountdownTimer eventDateISO={previewISO} />
        </div>

        {feedback.text && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {feedback.type === 'error' ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="fs-name" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Festival Name
            </label>
            <input
              id="fs-name"
              type="text"
              value={form.festivalName}
              onChange={(e) => setForm({ ...form, festivalName: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="fs-edition" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Edition / Year
            </label>
            <input
              id="fs-edition"
              type="text"
              value={form.edition}
              onChange={(e) => setForm({ ...form, edition: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="fs-venue" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Event Location / Venue
            </label>
            <input
              id="fs-venue"
              type="text"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="fs-date" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Event Date
            </label>
            <input
              id="fs-date"
              type="date"
              required
              value={form.eventDate}
              onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="fs-time" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Event Time (24-hr IST)
            </label>
            <input
              id="fs-time"
              type="time"
              required
              value={form.eventTime}
              onChange={(e) => setForm({ ...form, eventTime: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label htmlFor="fs-tz" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Time Zone
            </label>
            <input
              id="fs-tz"
              type="text"
              value="Asia/Kolkata"
              readOnly
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="fs-tagline" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Tagline
            </label>
            <input
              id="fs-tagline"
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="fs-sheet" className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              Google Sheets Report URL (Admin access link only)
            </label>
            <input
              id="fs-sheet"
              type="url"
              placeholder="https://docs.google.com/spreadsheets/d/..."
              value={form.googleSheetUrl}
              onChange={(e) => setForm({ ...form, googleSheetUrl: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#042f8a] hover:bg-orange-600 px-6 py-3 text-sm font-bold text-white transition-colors disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving Changes...' : 'Save Changes'}
        </button>
      </form>

      {/* Single-Event Database Sync Utility */}
      <div className="rounded-2xl bg-white border border-amber-200 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Active Event: Kite Flying Only</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Safely remove any obsolete events (Cultural Events, Food Stalls, Competitions) from Firestore <code className="font-mono">events</code> collection without deleting existing participant records.
          </p>
        </div>
        <button
          type="button"
          onClick={handleCleanupEvents}
          disabled={cleaning}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2.5 text-xs font-bold text-slate-950 shrink-0 disabled:opacity-60"
        >
          <Trash2 className="h-4 w-4" />
          {cleaning ? 'Updating...' : 'Clean Obsolete Events'}
        </button>
      </div>
    </div>
  );
}
