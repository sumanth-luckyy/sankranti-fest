import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Download,
  CheckCircle2,
  Copy,
  Check,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  generatePassQRDataUrl,
  downloadPassPDF,
  formatRegistrationDate,
} from '../lib/passGenerator';
import { markPassGenerated } from '../lib/firestoreService';

export default function DigitalPass({ registration, settings, onRegisterAnother, isPreview = false }) {
  const [qrState, setQrState] = useState({ status: 'generating', url: '', error: '' });
  const [downloading, setDownloading] = useState(false);
  const [downloadFeedback, setDownloadFeedback] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);

  const buildQR = async () => {
    setQrState({ status: 'generating', url: '', error: '' });
    try {
      const url = await generatePassQRDataUrl(registration.registrationId);
      setQrState({ status: 'ready', url, error: '' });
      // Only persist pass generation confirmation for real saved registrations
      if (!isPreview) {
        markPassGenerated(registration.registrationId).catch(() => {});
      }
    } catch (err) {
      setQrState({
        status: 'error',
        url: '',
        error: err?.message || 'Unable to generate QR code for this pass.',
      });
    }
  };

  useEffect(() => {
    let active = true;
    setQrState({ status: 'generating', url: '', error: '' });
    generatePassQRDataUrl(registration.registrationId)
      .then((url) => {
        if (!active) return;
        setQrState({ status: 'ready', url, error: '' });
        if (!isPreview) {
          markPassGenerated(registration.registrationId).catch(() => {});
        }
      })
      .catch((err) => {
        if (!active) return;
        setQrState({
          status: 'error',
          url: '',
          error: err?.message || 'Unable to generate QR code for this pass.',
        });
      });
    return () => {
      active = false;
    };
  }, [registration.registrationId, isPreview]);

  const handleDownload = async () => {
    if (qrState.status !== 'ready') return;
    setDownloading(true);
    setDownloadFeedback({ type: '', text: '' });
    try {
      const info = await downloadPassPDF({ ...registration, isPreview }, settings);
      setDownloadFeedback({
        type: 'success',
        text: isPreview
          ? `Sample preview PDF downloaded (${info.filename}) — NOT a valid entry pass.`
          : `PDF pass downloaded (${info.filename}).`,
      });
    } catch (err) {
      setDownloadFeedback({
        type: 'error',
        text: err?.message || 'PDF download failed. Please try again.',
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(registration.registrationId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard unavailability
    }
  };

  const rawStatus = String(registration.status || 'confirmed').toLowerCase();
  const statusLabel = isPreview ? 'PREVIEW ONLY' : rawStatus.replace('_', ' ').toUpperCase();
  const syncStatus = String(registration.sheetsSyncStatus || 'pending').toLowerCase();

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="w-full"
    >
      {/* Honest confirmation status — clearly distinguishes Preview vs real saved registration */}
      <div className="mb-6 flex flex-col items-center text-center">
        {isPreview ? (
          <>
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
              Sample Pass Layout Preview — Not Saved
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Digital Pass Preview & PDF Test
            </h3>
            <p className="mt-1 text-xs sm:text-sm text-slate-600 max-w-lg">
              This is <strong>not a valid entry registration</strong> because Firebase (<code className="font-mono text-xs">.env.local</code>) is not configured yet. You can verify the QR rendering and PDF download below.
            </p>
          </>
        ) : qrState.status === 'ready' ? (
          <>
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.08 }}
              className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-600/30"
            >
              <CheckCircle2 className="h-8 w-8" />
            </motion.div>
            <h3 className="text-2xl font-extrabold text-slate-900">
              Registration & Pass Ready!
            </h3>
            <p className="mt-1 text-sm text-slate-600 max-w-lg">
              Your registration is saved securely in Firebase and your unique QR digital pass has been generated. Download the PDF below for gate check-in.
            </p>
          </>
        ) : qrState.status === 'generating' ? (
          <>
            <Loader2 className="h-10 w-10 text-orange-500 animate-spin mb-3" />
            <h3 className="text-xl font-bold text-slate-900">Generating Your Digital Pass...</h3>
            <p className="mt-1 text-sm text-slate-600">
              Registration saved! Encoding your unique QR verification code.
            </p>
          </>
        ) : (
          <>
            <AlertTriangle className="h-10 w-10 text-red-500 mb-3" />
            <h3 className="text-xl font-bold text-red-700">Pass QR Generation Failed</h3>
            <p className="mt-1 text-sm text-slate-600 max-w-md">
              Your registration ({registration.registrationId}) IS safely saved in Firebase, but QR rendering failed: {qrState.error}
            </p>
            <button
              type="button"
              onClick={buildQR}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-orange-500 hover:bg-orange-600 px-4 py-2 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Pass Generation
            </button>
          </>
        )}
      </div>

      {/* Premium Responsive Festival Digital Pass Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#042f8a] via-[#0b56cf] to-[#b45309] p-1 shadow-2xl">
        <div className="absolute inset-0 pass-shimmer pointer-events-none" />
        <div className="relative rounded-[22px] overflow-hidden bg-gradient-to-br from-[#041f5e] via-[#08358a] to-[#1246a0] grid md:grid-cols-[1.6fr_auto_1fr]">
          {/* Tricolor Top Ribbon */}
          <div className="col-span-full h-1.5 bg-gradient-to-r from-red-500 via-amber-300 to-purple-500" />

          {/* Left Participant Details */}
          <div className="p-6 sm:p-7 text-white">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 border border-white/20">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.22em] text-amber-200 font-semibold">
                    Official Digital Pass
                  </p>
                  <p className="font-display text-lg leading-none hero-title-cream mt-0.5">
                    {settings?.festivalName || 'Sankranti Fest'} {settings?.edition || '2027'}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold tracking-wide border ${
                  isPreview
                    ? 'bg-amber-400/25 border-amber-300/60 text-amber-200'
                    : rawStatus === 'cancelled'
                    ? 'bg-red-500/20 border-red-300/40 text-red-200'
                    : 'bg-emerald-400/20 border-emerald-300/40 text-emerald-200'
                }`}
              >
                {statusLabel}
              </span>
            </div>

            <div className="space-y-4">
              {/* Name + ID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-sky-200/80 font-semibold">
                    Participant Full Name
                  </p>
                  <p className="text-lg sm:text-xl font-bold text-white mt-0.5 break-words">
                    {registration.fullName}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-sky-200/80 font-semibold">
                    Registration ID
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="font-mono text-base sm:text-lg font-extrabold text-amber-300 tracking-wider">
                      {registration.registrationId}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      aria-label="Copy registration ID"
                      className="rounded-lg bg-white/10 hover:bg-white/20 p-1.5 text-white transition-colors"
                    >
                      {copied ? (
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Roll Number | Department | Academic Year */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-2xl bg-white/10 border border-white/15 p-3.5">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.16em] text-sky-200/80 font-semibold">
                    Roll Number
                  </p>
                  <p className="font-mono text-xs sm:text-sm font-bold text-white mt-0.5 break-all">
                    {registration.rollNumber || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] uppercase tracking-[0.16em] text-sky-200/80 font-semibold">
                    Department
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-white mt-0.5">
                    {registration.department || '—'}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[9px] uppercase tracking-[0.16em] text-sky-200/80 font-semibold">
                    Academic Year
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-white mt-0.5">
                    {registration.academicYear || '—'}
                  </p>
                </div>
              </div>

              {/* Event + Metadata */}
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-sky-200/80 font-semibold">
                  Selected Event
                </p>
                <p className="mt-0.5 text-base font-bold text-amber-200">
                  {registration.eventName}
                </p>
              </div>

              <div className="pt-3 border-t border-white/15 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-sky-100/90">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-amber-300" />
                  Issued: {formatRegistrationDate(registration)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-amber-300" />
                  {settings?.venue || 'College Grounds'}
                </span>
              </div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="hidden md:flex flex-col items-center justify-between py-2">
            <span className="w-5 h-5 -mt-5 rounded-full bg-cream-50/90" />
            <span className="w-px flex-1 border-l-2 border-dashed border-white/25 my-2" />
            <span className="w-5 h-5 -mb-5 rounded-full bg-cream-50/90" />
          </div>

          {/* Right QR Panel */}
          <div className="p-6 flex flex-col items-center justify-center bg-white/5 border-t md:border-t-0 border-dashed border-white/25">
            <div className="rounded-2xl bg-[#fffdf7] p-3 shadow-lg">
              {qrState.status === 'ready' && qrState.url ? (
                <img
                  src={qrState.url}
                  alt={`QR verification code for ${registration.registrationId}`}
                  className="w-36 h-36 sm:w-44 sm:h-44 block"
                />
              ) : qrState.status === 'error' ? (
                <div className="w-36 h-36 sm:w-44 sm:h-44 flex flex-col items-center justify-center text-red-600 text-xs text-center p-3">
                  <AlertTriangle className="h-7 w-7 mb-1.5" />
                  QR Unavailable
                </div>
              ) : (
                <div className="w-36 h-36 sm:w-44 sm:h-44 flex items-center justify-center rounded-xl bg-slate-100">
                  <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
                </div>
              )}
            </div>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-200">
              Scan at Entry Gate
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-sky-200/80 text-center">
              <ShieldCheck className="h-3 w-3 text-emerald-300" />
              Opens public verification link (ID only)
            </p>
            {syncStatus && (
              <span
                className={`mt-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-200'
                    : syncStatus === 'failed'
                    ? 'bg-amber-500/20 border-amber-300/40 text-amber-200'
                    : 'bg-white/10 border-white/15 text-sky-100'
                }`}
              >
                Sheet Sync: {syncStatus.toUpperCase()}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {downloadFeedback.text && (
        <div
          role={downloadFeedback.type === 'error' ? 'alert' : 'status'}
          className={`mt-4 rounded-xl px-4 py-2.5 text-center text-xs font-semibold ${
            downloadFeedback.type === 'error'
              ? 'bg-red-50 border border-red-200 text-red-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}
        >
          {downloadFeedback.text}
        </div>
      )}

      {/* Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading || qrState.status !== 'ready'}
          className="inline-flex items-center gap-2 rounded-full btn-sankranti-gold px-7 py-3 text-sm font-extrabold text-slate-950 transition-all disabled:opacity-55 disabled:cursor-not-allowed"
        >
          {downloading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Generating PDF...
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              Download PDF Pass
            </>
          )}
        </button>

        {onRegisterAnother && (
          <button
            type="button"
            onClick={onRegisterAnother}
            className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-50 border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-800 shadow-sm transition-colors"
          >
            {isPreview ? 'Back to Registration Form' : 'Register Another Event'}
          </button>
        )}
      </div>
    </motion.div>
  );
}
