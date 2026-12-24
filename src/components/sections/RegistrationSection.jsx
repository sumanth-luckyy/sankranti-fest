import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Loader2, Send, ShieldCheck, Ticket } from 'lucide-react';
import { ACADEMIC_YEARS, DEPARTMENTS } from '../../config/festivalDefaults';
import { isFirebaseConfigured, missingFirebaseVars } from '../../lib/firebase';
import { registerParticipant } from '../../lib/firestoreService';
import DigitalPass from '../DigitalPass';
import CinematicSection, { ScrollRevealHeader } from '../CinematicSection';

const INITIAL_FORM = {
  fullName: '',
  rollNumber: '',
  department: '',
  academicYear: '',
  phone: '',
  email: '',
  eventId: 'kite-flying',
};

export default function RegistrationSection({ events, settings, preselectedEventId, reducedMotion = false }) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirmedRegistration, setConfirmedRegistration] = useState(null);
  const [previewRegistration, setPreviewRegistration] = useState(null);
  const inFlightRef = useRef(false);

  const handlePreviewPass = () => {
    const selectedEvent = events.find((ev) => ev.id === form.eventId) || events[0];
    setPreviewRegistration({
      registrationId: 'PREVIEW-000000',
      fullName: form.fullName.trim() || 'Sample Participant',
      rollNumber: form.rollNumber.trim().toUpperCase() || 'PREVIEW-ROLL',
      department: form.department || 'CSE',
      academicYear: form.academicYear || '3rd Year',
      phone: form.phone.trim() || 'Not saved',
      email: form.email.trim() || 'preview@example.com',
      eventName: selectedEvent?.name || 'Kite Flying',
      status: 'preview',
      sheetsSyncStatus: 'not_synced',
      createdAtISO: new Date().toISOString(),
    });
  };

  useEffect(() => {
    if (preselectedEventId) {
      setForm((prev) => ({ ...prev, eventId: preselectedEventId }));
      setConfirmedRegistration(null);
      setErrors((prev) => ({ ...prev, eventId: '' }));
    }
  }, [preselectedEventId]);

  const validate = () => {
    const e = {};
    if (form.fullName.trim().length < 2) {
      e.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[A-Za-z0-9\-/]{3,25}$/.test(form.rollNumber.trim())) {
      e.rollNumber = 'Enter a valid college roll number (e.g., 24SV1A0512).';
    }
    if (!form.department) e.department = 'Please select your department.';
    if (!form.academicYear) e.academicYear = 'Please select your academic year.';
    const digitsOnly = form.phone.replace(/\D/g, '');
    if (digitsOnly.length < 10 || digitsOnly.length > 13) {
      e.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      e.email = 'Enter a valid email address.';
    }
    if (!form.eventId) e.eventId = 'Please choose an event to register.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (serverError) setServerError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (inFlightRef.current) return;
    setServerError('');
    if (!validate()) return;

    const selectedEvent = events.find((ev) => ev.id === form.eventId);
    if (!selectedEvent) {
      setErrors((prev) => ({ ...prev, eventId: 'Selected event is unavailable.' }));
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    try {
      const record = await registerParticipant(form, selectedEvent);
      setConfirmedRegistration(record);
      setForm(INITIAL_FORM);
    } catch (err) {
      setServerError(err?.message || 'Registration failed. Please check your connection and try again.');
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <CinematicSection
      id="register"
      reducedMotion={reducedMotion}
      className="py-24 sm:py-32 px-4 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-4xl">
        <ScrollRevealHeader
          badge="Claim Your Pass"
          title="Event Registration"
          subtitle="Complete the form below to reserve your spot and instantly receive your QR-enabled Digital Festival Pass."
        />

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.6 }}
          className="glass-panel rounded-[2rem] p-6 sm:p-10 shadow-2xl"
        >
          {/* Honest Firebase Configuration Notice if env vars are missing */}
          {!isFirebaseConfigured && (
            <div
              role="alert"
              className="mb-7 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:p-5 text-amber-950"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm leading-relaxed">
                  <p className="font-bold">Firebase backend configuration required</p>
                  <p className="mt-1 text-amber-900/90">
                    To prevent fake registrations, live submission is disabled until Firebase Firestore is configured. Add these keys in <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[12px]">.env.local</code> (local) or <strong>Vercel → Project Settings → Environment Variables</strong> (then redeploy):
                  </p>
                  <ul className="mt-2 grid sm:grid-cols-2 gap-1 font-mono text-[11px] text-amber-900">
                    {missingFirebaseVars.map((v) => (
                      <li key={v} className="truncate">• {v}</li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    onClick={handlePreviewPass}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-600 hover:bg-amber-700 px-4 py-1.5 text-xs font-bold text-white transition-colors"
                  >
                    Test QR & PDF Pass Layout (Preview Only)
                  </button>
                </div>
              </div>
            </div>
          )}

          {confirmedRegistration ? (
            <DigitalPass
              registration={confirmedRegistration}
              settings={settings}
              onRegisterAnother={() => setConfirmedRegistration(null)}
            />
          ) : previewRegistration ? (
            <DigitalPass
              registration={previewRegistration}
              settings={settings}
              isPreview={true}
              onRegisterAnother={() => setPreviewRegistration(null)}
            />
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow">
                    <Ticket className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Participant Details</h3>
                    <p className="text-xs text-slate-500">All fields are required for pass generation</p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Duplicate Guard Active
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-5">
                {/* Full Name */}
                <div>
                  <label htmlFor="fullName" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    value={form.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    placeholder="e.g., Sai Karthik Reddy"
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      errors.fullName
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  />
                  {errors.fullName && <p className="mt-1 text-xs font-medium text-red-600">{errors.fullName}</p>}
                </div>

                {/* Roll Number */}
                <div>
                  <label htmlFor="rollNumber" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Roll Number
                  </label>
                  <input
                    id="rollNumber"
                    type="text"
                    value={form.rollNumber}
                    onChange={(e) => handleChange('rollNumber', e.target.value.toUpperCase())}
                    placeholder="e.g., 24SV1A0512"
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm font-mono uppercase text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      errors.rollNumber
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  />
                  {errors.rollNumber && <p className="mt-1 text-xs font-medium text-red-600">{errors.rollNumber}</p>}
                </div>

                {/* Department */}
                <div>
                  <label htmlFor="department" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Department
                  </label>
                  <select
                    id="department"
                    value={form.department}
                    onChange={(e) => handleChange('department', e.target.value)}
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 transition-all ${
                      errors.department
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  >
                    <option value="">Select department</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                  {errors.department && <p className="mt-1 text-xs font-medium text-red-600">{errors.department}</p>}
                </div>

                {/* Academic Year */}
                <div>
                  <label htmlFor="academicYear" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Academic Year
                  </label>
                  <select
                    id="academicYear"
                    value={form.academicYear}
                    onChange={(e) => handleChange('academicYear', e.target.value)}
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm text-slate-900 focus:outline-none focus:ring-2 transition-all ${
                      errors.academicYear
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  >
                    <option value="">Select year</option>
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                  {errors.academicYear && <p className="mt-1 text-xs font-medium text-red-600">{errors.academicYear}</p>}
                </div>

                {/* Phone Number */}
                <div>
                  <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    autoComplete="tel"
                    value={form.phone}
                    onChange={(e) => handleChange('phone', e.target.value)}
                    placeholder="e.g., 9848012345"
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      errors.phone
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  />
                  {errors.phone && <p className="mt-1 text-xs font-medium text-red-600">{errors.phone}</p>}
                </div>

                {/* Email Address */}
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="you@college.edu.in"
                    className={`w-full rounded-xl border bg-white/90 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${
                      errors.email
                        ? 'border-red-400 focus:ring-red-200'
                        : 'border-slate-200 focus:border-orange-400 focus:ring-orange-200'
                    }`}
                  />
                  {errors.email && <p className="mt-1 text-xs font-medium text-red-600">{errors.email}</p>}
                </div>
              </div>

              {/* Selected Event — Locked strictly to Kite Flying */}
              <div>
                <label htmlFor="eventId" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
                  Event
                </label>
                <div className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-sm font-bold text-slate-900">
                  <span>{events[0]?.name || 'Kite Flying'}</span>
                  <span className="rounded-full bg-orange-500/15 border border-orange-300 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-orange-700 font-bold">
                    Official Event
                  </span>
                </div>
                <input type="hidden" id="eventId" value={form.eventId || 'kite-flying'} readOnly />
              </div>

              {/* Server Error Banner */}
              {serverError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                  {serverError}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting || !isFirebaseConfigured}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full btn-sankranti-gold px-6 py-4 text-base font-extrabold text-slate-950 transition-all disabled:opacity-55 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Confirming Registration...
                  </>
                ) : (
                  <>
                    <Send className="h-5 w-5" />
                    Complete Registration & Generate Pass
                  </>
                )}
              </button>
            </form>
          )}
        </motion.div>
      </div>
    </CinematicSection>
  );
}
