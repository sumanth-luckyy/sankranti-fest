import { useState } from 'react';
import { Save, PhoneCall, CheckCircle2, AlertTriangle } from 'lucide-react';
import { saveFestivalSettings } from '../../lib/firestoreService';

function isValidUrl(str) {
  if (!str) return true;
  try {
    const u = new URL(str);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export default function AdminContactSettings({ settings, onRefresh }) {
  const [form, setForm] = useState({
    collegeName: settings.collegeName || '',
    collegeShort: settings.collegeShort || '',
    organizerName: settings.organizerName || '',
    contactPerson: settings.contactPerson || '',
    primaryPhone: settings.primaryPhone || '',
    secondaryPhone: settings.secondaryPhone || '',
    email: settings.email || '',
    officeHours: settings.officeHours || '',
    address: settings.address || '',
    mapUrl: settings.mapUrl || '',
    instagramUrl: settings.instagramUrl || '',
    youtubeUrl: settings.youtubeUrl || '',
    otherSocialLabel: settings.otherSocialLabel || '',
    otherSocialUrl: settings.otherSocialUrl || '',
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });

    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid Email Address.' });
      return;
    }
    const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
    if (form.primaryPhone.trim() && !phoneRegex.test(form.primaryPhone.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid Primary Phone Number.' });
      return;
    }
    if (form.secondaryPhone.trim() && !phoneRegex.test(form.secondaryPhone.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid Secondary Phone Number.' });
      return;
    }
    for (const [label, val] of [
      ['Google Maps Link', form.mapUrl.trim()],
      ['Instagram URL', form.instagramUrl.trim()],
      ['YouTube URL', form.youtubeUrl.trim()],
      ['Other Social Media URL', form.otherSocialUrl.trim()],
    ]) {
      if (!isValidUrl(val)) {
        setFeedback({ type: 'error', text: `${label} must be a valid https:// URL.` });
        return;
      }
    }

    setSaving(true);
    try {
      await saveFestivalSettings({
        collegeName: form.collegeName.trim(),
        collegeShort: form.collegeShort.trim(),
        organizerName: form.organizerName.trim(),
        contactPerson: form.contactPerson.trim(),
        primaryPhone: form.primaryPhone.trim(),
        secondaryPhone: form.secondaryPhone.trim(),
        email: form.email.trim(),
        officeHours: form.officeHours.trim(),
        address: form.address.trim(),
        mapUrl: form.mapUrl.trim(),
        instagramUrl: form.instagramUrl.trim(),
        youtubeUrl: form.youtubeUrl.trim(),
        otherSocialLabel: form.otherSocialLabel.trim(),
        otherSocialUrl: form.otherSocialUrl.trim(),
      });
      setFeedback({
        type: 'success',
        text: 'Contact & website information saved! Public Contact section and footer updated live.',
      });
      await onRefresh?.();
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Could not save contact details.' });
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ['collegeName', 'College Name', 'text', 'Rama Chandra College of Engineering'],
    ['collegeShort', 'College Short Name', 'text', 'Rama Chandra College'],
    ['organizerName', 'Event Organizer Name', 'text', 'e.g., Cultural & Heritage Council'],
    ['contactPerson', 'Contact Person', 'text', 'e.g., Faculty / Student Coordinator'],
    ['primaryPhone', 'Primary Phone Number', 'tel', '+91 98XXXXXXXX'],
    ['secondaryPhone', 'Secondary Phone Number (Optional)', 'tel', 'Leave blank if unused'],
    ['email', 'Email Address', 'email', 'sankranti@college.ac.in'],
    ['officeHours', 'Office Hours (Optional)', 'text', 'e.g., Mon – Sat, 9:30 AM – 4:30 PM'],
    ['address', 'College Address', 'text', 'Full campus address'],
    ['mapUrl', 'Google Maps Location / Link', 'url', 'https://maps.google.com/?q=...'],
    ['instagramUrl', 'Instagram URL (Optional)', 'url', 'https://instagram.com/...'],
    ['youtubeUrl', 'YouTube URL (Optional)', 'url', 'https://youtube.com/...'],
    ['otherSocialLabel', 'Other Social Label (Optional)', 'text', 'e.g., X / LinkedIn / Website'],
    ['otherSocialUrl', 'Other Social URL (Optional)', 'url', 'https://...'],
  ];

  return (
    <form onSubmit={handleSave} className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow">
          <PhoneCall className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Contact & Website Information Settings</h2>
          <p className="text-xs text-slate-500">All optional fields may remain empty. Changes reflect live across the public Contact section & footer.</p>
        </div>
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

      <div className="grid sm:grid-cols-2 gap-4">
        {fields.map(([key, label, type, placeholder]) => (
          <div key={key}>
            <label htmlFor={`cs-${key}`} className="block text-[11px] font-semibold uppercase tracking-wide text-slate-600 mb-1">
              {label}
            </label>
            <input
              id={`cs-${key}`}
              type={type}
              placeholder={placeholder}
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
        className="inline-flex items-center gap-2 rounded-xl bg-[#042f8a] hover:bg-orange-600 px-6 py-3 text-sm font-bold text-white transition-colors disabled:opacity-60"
      >
        <Save className="h-4 w-4" />
        {saving ? 'Saving...' : 'Save Contact Details'}
      </button>
    </form>
  );
}
