import { useState } from 'react';
import { Save } from 'lucide-react';
import { saveFestivalSettings } from '../../lib/firestoreService';

export default function AdminSettings({ settings, onRefresh }) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await saveFestivalSettings(form);
      setMsg('Festival settings updated successfully.');
      await onRefresh?.();
    } catch (err) {
      setMsg(err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ['festivalName', 'Festival Name'],
    ['edition', 'Edition / Year'],
    ['tagline', 'Tagline'],
    ['eventDateISO', 'Countdown Target ISO Date (e.g., 2027-01-14T09:00:00+05:30)'],
    ['collegeName', 'College Name'],
    ['collegeShort', 'College Short Name'],
    ['venue', 'Event Venue'],
    ['city', 'City / State'],
    ['organizerName', 'Organizer Committee'],
    ['facultyCoordinator', 'Faculty Coordinator'],
    ['studentCoordinator', 'Student Coordinator'],
    ['contactEmail', 'Contact Email'],
    ['contactPhone', 'Primary Phone'],
    ['altPhone', 'Alternate Phone'],
    ['officeHours', 'Office Hours'],
    ['mapUrl', 'Google Maps URL'],
    ['googleSheetUrl', 'Google Sheets Report URL (Admin link only)'],
  ];

  return (
    <form onSubmit={handleSave} className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-5">
      <div>
        <h3 className="text-lg font-bold text-slate-900">Festival & Contact Configuration</h3>
        <p className="text-xs text-slate-500">Updates live countdown date, college details, and contact cards across the site.</p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-medium text-emerald-800">
          {msg}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-4">
        {fields.map(([key, label]) => (
          <div key={key}>
            <label htmlFor={`set-${key}`} className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              {label}
            </label>
            <input
              id={`set-${key}`}
              type="text"
              value={form[key] || ''}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-[#0c2340] hover:bg-orange-600 px-6 py-3 text-sm font-bold text-white transition-colors"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Configuration'}
      </button>
    </form>
  );
}
