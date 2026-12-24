import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, XCircle, AlertTriangle, Loader2, ArrowLeft, ShieldCheck } from 'lucide-react';
import { verifyPublicPass } from '../lib/firestoreService';
import { DEFAULT_FESTIVAL_SETTINGS } from '../config/festivalDefaults';

export default function VerifyPassPage() {
  const { id } = useParams();
  const [state, setState] = useState({ status: 'loading', data: null, error: '' });

  useEffect(() => {
    let active = true;
    const rawId = String(id || '').trim().toUpperCase();

    if (!rawId || !/^SKT27-[A-Z0-9]{6}$/.test(rawId)) {
      setState({ status: 'not_found', data: null, error: '' });
      return;
    }

    verifyPublicPass(rawId)
      .then((res) => {
        if (!active) return;
        if (!res || !res.found) {
          setState({ status: 'not_found', data: null, error: '' });
        } else if (res.status === 'cancelled') {
          setState({ status: 'cancelled', data: res, error: '' });
        } else {
          setState({ status: 'valid', data: res, error: '' });
        }
      })
      .catch((err) => {
        if (!active) return;
        setState({
          status: 'error',
          data: null,
          error: err?.message || 'Unable to verify registration right now.',
        });
      });

    return () => {
      active = false;
    };
  }, [id]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-[#042f8a] via-[#0b56cf] to-[#fb923c] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-[#fffdf7]/95 backdrop-blur-xl p-7 sm:p-8 shadow-2xl border border-white/70 text-center">
        {/* Brand Header */}
        <div className="flex flex-col items-center mb-6">
          <svg width="42" height="46" viewBox="0 0 36 40" aria-hidden="true" className="mb-2 drop-shadow">
            <polygon points="18,2 33,16 18,16" fill="#f97316" />
            <polygon points="18,2 18,16 3,16" fill="#dc2626" />
            <polygon points="18,16 33,16 18,30" fill="#facc15" />
            <polygon points="18,16 18,30 3,16" fill="#9333ea" />
            <polygon points="18,2 33,16 18,30 3,16" fill="none" stroke="#fff7ed" strokeWidth="1.5" />
            <path d="M18 30 Q10 35 6 38" fill="none" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <p className="font-display text-2xl font-bold text-[#042f8a]">
            {DEFAULT_FESTIVAL_SETTINGS.festivalName} {DEFAULT_FESTIVAL_SETTINGS.edition}
          </p>
          <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500 font-semibold mt-0.5">
            Official Pass Verification
          </p>
        </div>

        {/* Loading */}
        {state.status === 'loading' && (
          <div className="py-10 flex flex-col items-center gap-3 text-slate-600">
            <Loader2 className="h-10 w-10 text-orange-500 animate-spin" />
            <p className="text-sm font-medium">Verifying registration against database...</p>
          </div>
        )}

        {/* Valid / Verified */}
        {state.status === 'valid' && state.data && (
          <div className="space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 border border-emerald-300 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
              VALID REGISTRATION
            </div>

            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-600/30">
              <CheckCircle2 className="h-10 w-10" />
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">Successfully Registered!</h1>
              <p className="mt-1 text-sm font-semibold text-orange-600">
                {DEFAULT_FESTIVAL_SETTINGS.festivalName} {DEFAULT_FESTIVAL_SETTINGS.edition}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Registration ID</span>
                <span className="font-mono font-extrabold text-[#042f8a]">{state.data.registrationId}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Event</span>
                <span className="font-bold text-slate-900">{state.data.eventName || 'Kite Flying'}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Status</span>
                <span className="rounded-full bg-emerald-100 text-emerald-800 px-3 py-0.5 text-xs font-extrabold uppercase">
                  {state.data.status === 'checked_in' ? 'VERIFIED · CHECKED IN' : 'VERIFIED'}
                </span>
              </div>
            </div>

            <p className="text-sm text-emerald-700 font-medium">
              Your registration is successfully confirmed.
            </p>
          </div>
        )}

        {/* Cancelled / Invalidated */}
        {state.status === 'cancelled' && state.data && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <AlertTriangle className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-amber-800">Registration Cancelled</h1>
            <p className="font-mono text-sm font-bold text-slate-700">{state.data.registrationId}</p>
            <p className="text-sm text-slate-600">
              This registration has been cancelled or invalidated by an authorized organizer. Please contact the festival desk for assistance.
            </p>
          </div>
        )}

        {/* Not Found / Invalid */}
        {state.status === 'not_found' && (
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
              <XCircle className="h-9 w-9" />
            </div>
            <h1 className="text-2xl font-extrabold text-red-700">Registration Not Found</h1>
            <p className="text-sm text-slate-600">
              This QR code is invalid or the registration could not be verified.
            </p>
            {id && <p className="font-mono text-xs text-slate-400 break-all">{id}</p>}
          </div>
        )}

        {/* Network/Backend Error */}
        {state.status === 'error' && (
          <div className="space-y-3 py-4">
            <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto" />
            <h1 className="text-xl font-bold text-slate-900">Verification Unavailable</h1>
            <p className="text-xs text-slate-600">{state.error}</p>
          </div>
        )}

        {/* Privacy note + Back home */}
        <div className="mt-7 pt-5 border-t border-slate-200 flex flex-col items-center gap-3">
          <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Private details (phone, email, roll number) are never shown publicly.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#042f8a] hover:bg-orange-600 px-5 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sankranti Fest
          </Link>
        </div>
      </div>
    </div>
  );
}
