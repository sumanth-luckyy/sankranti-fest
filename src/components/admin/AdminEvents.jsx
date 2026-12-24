import { useState } from 'react';
import { Plus, Trash2, Save, Database, Edit3, X } from 'lucide-react';
import { removeEvent, seedDefaultEvents, upsertEvent } from '../../lib/firestoreService';

const BLANK_EVENT = {
  id: '',
  name: '',
  category: 'Festival Event',
  shortTag: '',
  description: '',
  highlights: [],
  date: 'Schedule to be announced',
  time: 'Timings to be announced',
  venue: 'College Grounds (TBA)',
  participation: 'Details TBA',
  maxSlots: 100,
  image: '/assets/event-kite-flying.jpg',
  artwork: 'kite-battle',
  accent: 'from-orange-500 to-amber-400',
  order: 1,
  active: true,
};

export default function AdminEvents({ events, onRefresh }) {
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing.name.trim()) return;
    setSaving(true);
    setMessage('');
    try {
      await upsertEvent(editing);
      setMessage(`Saved "${editing.name}".`);
      setEditing(null);
      await onRefresh?.();
    } catch (err) {
      setMessage(err?.message || 'Could not save event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete "${ev.name}"? Existing registrations remain intact.`)) return;
    await removeEvent(ev.id);
    setMessage(`Removed "${ev.name}".`);
    await onRefresh?.();
  };

  const handleSeed = async () => {
    setSaving(true);
    try {
      await seedDefaultEvents();
      setMessage('Seeded default festival events to Firestore.');
      await onRefresh?.();
    } catch (err) {
      setMessage(err?.message || 'Could not seed events.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Manage Festival Events</h3>
          <p className="text-xs text-slate-500">Changes appear live on the public Events section & Registration form.</p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleSeed}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <Database className="h-3.5 w-3.5" />
            Seed Defaults
          </button>
          <button
            type="button"
            onClick={() => setEditing({ ...BLANK_EVENT, order: events.length + 1 })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-3.5 py-2 text-xs font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Event
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-medium text-emerald-800">
          {message}
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-orange-200 p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-bold text-slate-900">{editing.id ? 'Edit Event' : 'Create New Event'}</h4>
            <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-700">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3.5 text-sm">
            <input
              required
              placeholder="Event Name"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Category (e.g., Flagship Contest)"
              value={editing.category}
              onChange={(e) => setEditing({ ...editing, category: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Date"
              value={editing.date}
              onChange={(e) => setEditing({ ...editing, date: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Time"
              value={editing.time}
              onChange={(e) => setEditing({ ...editing, time: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Venue"
              value={editing.venue}
              onChange={(e) => setEditing({ ...editing, venue: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Participation Info"
              value={editing.participation}
              onChange={(e) => setEditing({ ...editing, participation: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Image URL (e.g. /assets/event-kite-flying.jpg)"
              value={editing.image || ''}
              onChange={(e) => setEditing({ ...editing, image: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <input
              placeholder="Highlights (comma-separated)"
              value={Array.isArray(editing.highlights) ? editing.highlights.join(', ') : editing.highlights || ''}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  highlights: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            />
            <select
              value={editing.artwork}
              onChange={(e) => setEditing({ ...editing, artwork: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5"
            >
              <option value="kite-battle">Artwork: Kite Flying</option>
              <option value="kite-design">Artwork: Patang Design</option>
              <option value="rangoli">Artwork: Rangoli / Muggulu</option>
              <option value="sunset-launch">Artwork: Sunset High-Fly</option>
              <option value="folk-music">Artwork: Folk & Dhol</option>
              <option value="harvest-pot">Artwork: Pongal & Harvest</option>
            </select>
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 px-2">
              <input
                type="checkbox"
                checked={editing.active !== false}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              Visible on public website
            </label>
          </div>
          <textarea
            rows={3}
            placeholder="Event description"
            value={editing.description}
            onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0c2340] hover:bg-orange-600 px-5 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Event'}
          </button>
        </form>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {events.map((ev) => (
          <div key={ev.id} className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-bold text-slate-900">{ev.name}</h4>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${ev.active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {ev.active !== false ? 'ACTIVE' : 'HIDDEN'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{ev.date} · {ev.time}</p>
              <p className="text-xs text-slate-600 mt-2 line-clamp-2">{ev.description}</p>
            </div>
            <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditing({ ...ev })}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(ev)}
                className="inline-flex items-center gap-1 rounded-lg bg-red-50 hover:bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
