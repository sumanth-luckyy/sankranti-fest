import { useState } from 'react';
import { Link } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { AlertTriangle, ArrowLeft, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { auth, isFirebaseConfigured, missingFirebaseVars } from '../../lib/firebase';

export default function AdminLogin({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase authentication is not configured yet.');
      return;
    }
    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await onSignedIn?.(cred.user);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Invalid admin email or password.');
      } else if (code === 'auth/unauthorized-domain') {
        setError(
          `This domain (${window.location.hostname}) is not authorized in Firebase Authentication → Settings → Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setError('Email/Password sign-in is disabled in Firebase Console → Authentication → Sign-in method.');
      } else if (code === 'auth/invalid-api-key') {
        setError('Invalid Firebase API key. Verify VITE_FIREBASE_API_KEY in Vercel Environment Variables and redeploy.');
      } else if (code === 'auth/network-request-failed') {
        setError('Network error reaching Firebase Authentication. Check your internet connection and try again.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many failed attempts. Please wait a few minutes and try again.');
      } else {
        setError(err?.message || 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#042f8a] via-[#0b56cf] to-[#ea580c] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-[#fffdf7]/95 backdrop-blur-xl p-8 shadow-2xl border border-white/60">
        <div className="flex items-center justify-between mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-orange-600 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Festival
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-orange-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin Only
          </span>
        </div>

        <div className="mb-7">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-orange-500 to-amber-400 text-white shadow-lg mb-4">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Organizer Console</h1>
          <p className="mt-1 text-sm text-slate-600">
            Sign in with your authorized Firebase admin account to manage registrations and scan passes.
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div role="alert" className="mb-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-[18px] w-[18px] text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Firebase environment variables missing</p>
                <p className="mt-1 text-amber-900">
                  Add these keys in <code className="bg-amber-100 px-1 rounded">.env.local</code> (local) or <strong>Vercel → Project Settings → Environment Variables</strong> (then redeploy):
                </p>
                <ul className="mt-1 font-mono text-[10px] space-y-0.5">
                  {missingFirebaseVars.map((v) => (
                    <li key={v}>• {v}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@college.edu.in"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wide text-slate-700 mb-1.5">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200"
            />
          </div>

          {error && (
            <div role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isFirebaseConfigured}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0c2340] to-[#1e4a7a] hover:from-orange-500 hover:to-amber-500 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition-all disabled:opacity-55"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              'Sign In to Dashboard'
            )}
          </button>
        </form>

        <p className="mt-6 text-[11px] text-slate-500 text-center leading-relaxed">
          Admin access is strictly verified against Firestore <code className="font-mono">admins/&#123;uid&#125;</code> security rules. No credentials are stored in frontend code.
        </p>
      </div>
    </div>
  );
}
