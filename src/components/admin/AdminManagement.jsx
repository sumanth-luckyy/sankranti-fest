import { useEffect, useState } from 'react';
import { UserPlus, Shield, ShieldCheck, Trash2, Loader2, CheckCircle2, AlertTriangle, Copy, Check } from 'lucide-react';
import {
  createAdminAccount,
  removeAdminAccount,
  subscribeAdmins,
  updateAdminAccount,
} from '../../lib/firestoreService';

const PERMISSION_KEYS = [
  ['overview', 'Dashboard Overview'],
  ['registrations', 'Registrations'],
  ['scanner', 'QR Verification'],
  ['sheets', 'Google Sheets Sync'],
  ['exports', 'Excel Export'],
  ['festivalSettings', 'Festival Settings'],
  ['contactSettings', 'Contact Settings'],
];

const DEFAULT_PERMS = {
  overview: true,
  registrations: true,
  scanner: true,
  sheets: false,
  exports: false,
  festivalSettings: false,
  contactSettings: false,
};

export default function AdminManagement({ currentAdmin }) {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('admin');
  const [permissions, setPermissions] = useState(DEFAULT_PERMS);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '', link: '' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const unsub = subscribeAdmins(
      (rows) => {
        setAdmins(rows);
        setLoading(false);
      },
      (err) => {
        setError(err?.message || 'Unable to load admin roster.');
        setLoading(false);
      }
    );
    return () => unsub?.();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '', link: '' });
    setSubmitting(true);
    try {
      const res = await createAdminAccount({ name, email, role, permissions });
      setFeedback({
        type: 'success',
        text: `Added ${email} as ${role === 'super_admin' ? 'Super Admin' : 'Admin'}. Share the one-time password setup link securely below (no password is stored in Firestore).`,
        link: res?.passwordSetupLink || '',
      });
      setName('');
      setEmail('');
      setRole('admin');
      setPermissions(DEFAULT_PERMS);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err?.message || 'Could not create admin account. Ensure Cloud Functions (createAdminUser) are deployed.',
        link: '',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (target) => {
    setFeedback({ type: '', text: '', link: '' });
    try {
      await updateAdminAccount({ uid: target.uid, active: !target.active });
      setFeedback({
        type: 'success',
        text: `${target.email || target.uid} is now ${!target.active ? 'active' : 'deactivated'}.`,
        link: '',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Update failed.', link: '' });
    }
  };

  const handleRemove = async (target) => {
    if (!window.confirm(`Remove admin access for ${target.email || target.uid}?`)) return;
    setFeedback({ type: '', text: '', link: '' });
    try {
      await removeAdminAccount(target.uid);
      setFeedback({ type: 'success', text: `Removed admin access for ${target.email || target.uid}.`, link: '' });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Remove failed.', link: '' });
    }
  };

  const copyLink = async (link) => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="space-y-6">
      {/* Add New Admin Form (via secure backend Cloud Function) */}
      <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-slate-200/80 p-6 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow">
            <UserPlus className="h-5 w-5" />
          </span>
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Admin Management (Super Admin Only)</h2>
            <p className="text-xs text-slate-500">
              Create authorized admin accounts securely via Firebase Admin SDK. Passwords are never stored in Firestore.
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <input
            type="text"
            required
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <input
            type="email"
            required
            placeholder="admin@college.ac.in"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium"
          >
            <option value="admin">Role: Admin (Custom Permissions)</option>
            <option value="super_admin">Role: Super Admin (Full Access)</option>
          </select>
        </div>

        {role === 'admin' && (
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2.5">
              Assigned Permissions
            </p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {PERMISSION_KEYS.map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(permissions[key])}
                    onChange={(e) => setPermissions({ ...permissions, [key]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        )}

        {feedback.text && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-xl border px-4 py-3 text-xs space-y-2 ${
              feedback.type === 'error'
                ? 'bg-red-50 border-red-200 text-red-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            <div className="flex items-start gap-2 font-medium">
              {feedback.type === 'error' ? (
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
            {feedback.link && (
              <div className="flex items-center gap-2 rounded-lg bg-white p-2 border border-emerald-200">
                <span className="font-mono text-[10px] truncate flex-1 text-slate-700">{feedback.link}</span>
                <button
                  type="button"
                  onClick={() => copyLink(feedback.link)}
                  className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shrink-0"
                >
                  {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy Link'}
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#042f8a] hover:bg-orange-600 px-5 py-3 text-sm font-bold text-white transition-colors disabled:opacity-60"
        >
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
          {submitting ? 'Creating Admin...' : 'Add Admin Account'}
        </button>
      </form>

      {/* Existing Admins List */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Authorized Admins ({admins.length})</h3>
        </div>

        {error && <p className="p-4 text-xs text-red-600">{error}</p>}
        {loading ? (
          <div className="p-8 text-center text-slate-400 text-xs">Loading admins...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Name / Email</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {admins.map((a) => {
                  const isOwner = a.protected === true || !('role' in a);
                  const isSelf = a.uid === currentAdmin?.uid;
                  const roleLabel = isOwner || a.role === 'super_admin' ? 'SUPER ADMIN' : 'ADMIN';
                  return (
                    <tr key={a.uid} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {a.name || (isOwner ? 'Primary Owner' : 'Admin')}
                          {isSelf && <span className="ml-1.5 text-[10px] text-orange-600 font-bold">(You)</span>}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">{a.email || a.uid}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          roleLabel === 'SUPER ADMIN' ? 'bg-purple-100 text-purple-800' : 'bg-sky-100 text-sky-800'
                        }`}>
                          {roleLabel === 'SUPER ADMIN' ? <ShieldCheck className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                          {roleLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          a.active !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {a.active !== false ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {isOwner ? (
                          <span className="text-[10px] font-semibold text-slate-400">Protected Owner</span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            {!isSelf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleActive(a)}
                                  className="rounded-lg bg-slate-100 hover:bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                                >
                                  {a.active !== false ? 'Deactivate' : 'Activate'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemove(a)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 hover:bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Remove
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
