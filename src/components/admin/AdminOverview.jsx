import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  Cell,
} from 'recharts';
import { Users, CheckCircle2, CalendarDays, Building2 } from 'lucide-react';

const CHART_COLORS = ['#f97316', '#0284c7', '#10b981', '#e11d48', '#8b5cf6', '#f59e0b'];

function getDateKey(ts) {
  if (!ts) return 'Unknown';
  const date = ts.toDate ? ts.toDate() : ts.seconds ? new Date(ts.seconds * 1000) : new Date(ts);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export default function AdminOverview({ registrations, events }) {
  const stats = useMemo(() => {
    const activeRegs = registrations.filter((r) => r.status !== 'cancelled');
    const checkedIn = registrations.filter((r) => r.status === 'checked_in').length;
    const departments = new Set(activeRegs.map((r) => r.department).filter(Boolean));

    const eventMap = {};
    events.forEach((ev) => {
      eventMap[ev.name] = 0;
    });
    activeRegs.forEach((r) => {
      const key = r.eventName || 'Other';
      eventMap[key] = (eventMap[key] || 0) + 1;
    });
    const eventData = Object.entries(eventMap)
      .map(([name, count]) => ({
        name: name.length > 18 ? `${name.slice(0, 17)}…` : name,
        fullName: name,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const deptMap = {};
    activeRegs.forEach((r) => {
      const key = r.department || 'Unspecified';
      deptMap[key] = (deptMap[key] || 0) + 1;
    });
    const deptData = Object.entries(deptMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const trendMap = {};
    activeRegs.forEach((r) => {
      const d = getDateKey(r.createdAt);
      if (d !== 'Unknown') trendMap[d] = (trendMap[d] || 0) + 1;
    });
    const trendData = Object.entries(trendMap).map(([date, count]) => ({ date, count }));

    return {
      total: activeRegs.length,
      cancelled: registrations.length - activeRegs.length,
      checkedIn,
      deptCount: departments.size,
      eventData,
      deptData,
      trendData,
    };
  }, [registrations, events]);

  const kpis = [
    {
      label: 'Total Registrations',
      value: stats.total,
      sub: stats.cancelled ? `${stats.cancelled} cancelled` : 'Active entries',
      icon: Users,
      gradient: 'from-orange-500 to-amber-400',
    },
    {
      label: 'Checked In',
      value: stats.checkedIn,
      sub: stats.total ? `${Math.round((stats.checkedIn / stats.total) * 100)}% verified` : '0% verified',
      icon: CheckCircle2,
      gradient: 'from-emerald-500 to-teal-400',
    },
    {
      label: 'Active Events',
      value: events.filter((e) => e.active !== false).length,
      sub: `${events.length} total configured`,
      icon: CalendarDays,
      gradient: 'from-sky-500 to-blue-600',
    },
    {
      label: 'Departments',
      value: stats.deptCount,
      sub: 'Represented on campus',
      icon: Building2,
      gradient: 'from-indigo-500 to-purple-500',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${kpi.gradient} text-white shadow`}>
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums">{kpi.value}</p>
              <p className="text-xs font-semibold text-slate-700 mt-0.5">{kpi.label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Registrations by Event</h3>
          <div className="h-64">
            {stats.eventData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.eventData} margin={{ top: 8, right: 12, left: -16, bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-18} textAnchor="end" interval={0} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v) => [v, 'Registrations']} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {stats.eventData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                No registration data yet.
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Top Departments</h3>
          <div className="h-64">
            {stats.deptData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={stats.deptData} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0284c7" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Department breakdown will appear once participants register.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registration Trend */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-4">Registration Trends</h3>
        <div className="h-56">
          {stats.trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.trendData} margin={{ top: 10, right: 16, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="count" stroke="#ea580c" strokeWidth={2.5} fill="url(#trendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              Daily trend chart will populate as registrations arrive.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
