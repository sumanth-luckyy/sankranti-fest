import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import {
  BarChart3,
  Users,
  QrCode,
  Database,
  FileSpreadsheet,
  CalendarClock,
  PhoneCall,
  UserCog,
  LogOut,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { auth } from '../../lib/firebase';
import {
  fetchEvents,
  fetchFestivalSettings,
  subscribeRegistrations,
} from '../../lib/firestoreService';
import { DEFAULT_FESTIVAL_SETTINGS } from '../../config/festivalDefaults';
import AdminOverview from './AdminOverview';
import AdminRegistrations from './AdminRegistrations';
import AdminQRScanner from './AdminQRScanner';
import AdminDataManagement from './AdminDataManagement';
import AdminExcelExport from './AdminExcelExport';
import AdminFestivalSettings from './AdminFestivalSettings';
import AdminContactSettings from './AdminContactSettings';
import AdminManagement from './AdminManagement';

const ALL_TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3, perm: 'overview' },
  { id: 'registrations', label: 'Registrations', icon: Users, perm: 'registrations' },
  { id: 'scanner', label: 'QR Verify', icon: QrCode, perm: 'scanner' },
  { id: 'data', label: 'Data Management', icon: Database, perm: 'data' },
  { id: 'exports', label: 'Excel Export', icon: FileSpreadsheet, perm: 'exports' },
  { id: 'festival', label: 'Festival Settings', icon: CalendarClock, perm: 'festivalSettings' },
  { id: 'contact', label: 'Contact Settings', icon: PhoneCall, perm: 'contactSettings' },
  { id: 'admins', label: 'Admin Management', icon: UserCog, superAdminOnly: true },
];

export default function AdminDashboard({ user, adminProfile }) {
  const isSuperAdmin = adminProfile?.role === 'super_admin';

  const visibleTabs = useMemo(() => {
    if (isSuperAdmin) return ALL_TABS;
    const perms = adminProfile?.permissions || {};
    return ALL_TABS.filter((t) => {
      if (t.superAdminOnly) return false;
      if (t.id === 'data') return Boolean(perms.registrations || perms.exports);
      return perms[t.perm] !== false && Boolean(perms[t.perm]);
    });
  }, [isSuperAdmin, adminProfile]);

  const [tab, setTab] = useState(() => visibleTabs[0]?.id || 'overview');
  const [registrations, setRegistrations] = useState([]);
  const [events, setEvents] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_FESTIVAL_SETTINGS);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === tab)) {
      setTab(visibleTabs[0].id);
    }
  }, [visibleTabs, tab]);

  const loadConfig = async () => {
    const [evs, cfg] = await Promise.all([
      fetchEvents({ includeInactive: false }),
      fetchFestivalSettings(),
    ]);
    setEvents(evs);
    setSettings(cfg);
  };

  useEffect(() => {
    loadConfig();
    const unsub = subscribeRegistrations(
      (rows) => setRegistrations(rows),
      (err) => setError(err?.message || 'Unable to read registrations.')
    );
    return () => unsub?.();
  }, []);

  const handleSignOut = async () => {
    if (auth) await signOut(auth);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-30 bg-[#041f5e] text-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-amber-300 text-slate-950 shadow">
              <ShieldCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-extrabold leading-tight">
                  {settings.festivalName} Admin
                </h1>
                <span className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider ${
                  isSuperAdmin ? 'bg-purple-400/25 text-purple-200 border border-purple-300/40' : 'bg-sky-400/25 text-sky-200 border border-sky-300/40'
                }`}>
                  {isSuperAdmin ? 'Super Admin' : 'Admin'}
                </span>
              </div>
              <p className="text-[11px] text-amber-200 truncate max-w-[220px] sm:max-w-xs">
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Live Site
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-500/85 hover:bg-red-500 px-3.5 py-2 text-xs font-bold text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* 8-Section Navigation Bar */}
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex gap-1 overflow-x-auto no-scrollbar">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-amber-400 text-amber-200'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {error && (
          <div role="alert" className="mb-5 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 font-medium">
            {error}
          </div>
        )}

        {tab === 'overview' && <AdminOverview registrations={registrations} events={events} />}
        {tab === 'registrations' && (
          <AdminRegistrations
            registrations={registrations}
            events={events}
            canDelete={isSuperAdmin || adminProfile?.permissions?.registrations !== false}
          />
        )}
        {tab === 'scanner' && <AdminQRScanner />}
        {tab === 'data' && (
          <AdminDataManagement registrations={registrations} events={events} />
        )}
        {tab === 'exports' && <AdminExcelExport registrations={registrations} />}
        {tab === 'festival' && <AdminFestivalSettings settings={settings} onRefresh={loadConfig} />}
        {tab === 'contact' && <AdminContactSettings settings={settings} onRefresh={loadConfig} />}
        {tab === 'admins' && isSuperAdmin && <AdminManagement currentAdmin={adminProfile} />}
      </main>
    </div>
  );
}
