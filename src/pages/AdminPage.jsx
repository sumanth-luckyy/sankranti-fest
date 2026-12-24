import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { Link } from 'react-router-dom';
import { Loader2, ShieldOff, ArrowLeft } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { getAdminProfile } from '../lib/firestoreService';
import AdminLogin from '../components/admin/AdminLogin';
import AdminDashboard from '../components/admin/AdminDashboard';

export default function AdminPage() {
  const [checking, setChecking] = useState(isFirebaseConfigured);
  const [user, setUser] = useState(null);
  const [adminProfile, setAdminProfile] = useState(null);

  const verifyUser = async (firebaseUser) => {
    if (!firebaseUser) {
      setUser(null);
      setAdminProfile(null);
      setChecking(false);
      return;
    }
    setChecking(true);
    const profile = await getAdminProfile(firebaseUser.uid);
    setUser(firebaseUser);
    setAdminProfile(profile);
    setChecking(false);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setChecking(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => verifyUser(u));
    return () => unsub?.();
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#041f5e] text-white gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-amber-300" />
        <p className="text-sm font-medium text-sky-100">Verifying admin authorization...</p>
      </div>
    );
  }

  if (!user) {
    return <AdminLogin onSignedIn={verifyUser} />;
  }

  if (!adminProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#041f5e] to-[#312e81] px-4">
        <div className="max-w-md w-full rounded-3xl bg-white p-8 text-center shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <ShieldOff className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Access Denied</h1>
          <p className="mt-2 text-sm text-slate-600">
            The account <strong>{user.email}</strong> is signed in but is not an active admin in Firestore (<code className="font-mono text-xs">admins/{user.uid}</code>).
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={() => signOut(auth)}
              className="rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-sm font-bold text-white"
            >
              Sign Out
            </button>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-800"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <AdminDashboard user={user} adminProfile={adminProfile} />;
}
