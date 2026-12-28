import React, { useState, useEffect, useCallback } from 'react';
import {
  Users, AlertTriangle, Activity, ArrowUpRight,
  ArrowDownRight, Clock, DollarSign, RefreshCw, Loader2, QrCode
} from 'lucide-react';
import adminService from '../services/adminService';
import fitnessService from '../services/fitnessService';

const formatCompactINR = (amount) => {
  const num = Number(amount) || 0;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(1)}k`;
  return `₹${num.toLocaleString('en-IN')}`;
};

const formatRelativeTime = (dateValue) => {
  if (!dateValue) return 'No visits yet';
  const diffMs = Date.now() - new Date(dateValue).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
};

const DashboardHome = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [renewingId, setRenewingId] = useState(null);
  const [qrInput, setQrInput] = useState('');
  const [checkInFeedback, setCheckInFeedback] = useState(null);
  const [checkingIn, setCheckingIn] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await adminService.getDashboardStats();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleQuickRenew = async (memberId) => {
    try {
      setRenewingId(memberId);
      await adminService.renewMember(memberId, { durationMonths: 1 });
      await loadStats();
    } catch (err) {
      alert(err.response?.data?.message || 'Renewal failed');
    } finally {
      setRenewingId(null);
    }
  };

  const handleQrCheckIn = async (e) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    try {
      setCheckingIn(true);
      setCheckInFeedback(null);
      const res = await fitnessService.checkIn({ qrCode: qrInput.trim(), method: 'qr' });
      setCheckInFeedback({ type: 'success', text: res.message || 'Check-in recorded!' });
      setQrInput('');
      await loadStats();
    } catch (err) {
      setCheckInFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Member not found for that QR/code.',
      });
    } finally {
      setCheckingIn(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-500 gap-2">
        <Loader2 className="animate-spin" size={20} /> Loading live gym metrics...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-6 rounded-2xl flex items-center justify-between">
        <span>{error}</span>
        <button onClick={loadStats} className="bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-bold">
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentCheckIns = data?.recentCheckIns || [];
  const urgentTasks = data?.urgentTasks || [];
  const expiringMembers = data?.expiringMembers || [];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* 1. HERO STATS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Monthly Revenue"
          value={formatCompactINR(stats.monthlyRevenue)}
          trend={`Total ${formatCompactINR(stats.totalRevenue)}`}
          trendUp={true}
          icon={<DollarSign className="text-white" />}
          color="from-green-600 to-green-900"
        />
        <StatCard
          title="Active Members"
          value={String(stats.activeMembers ?? 0)}
          trend={`${stats.totalMembers ?? 0} Total`}
          trendUp={true}
          icon={<Users className="text-white" />}
          color="from-blue-600 to-blue-900"
        />
        <StatCard
          title="Pending Dues"
          value={formatCompactINR(stats.pendingDuesAmount)}
          trend={`${stats.pendingDuesCount ?? 0} Pending`}
          trendUp={false}
          icon={<AlertTriangle className="text-white" />}
          color="from-red-600 to-red-900"
        />
        <StatCard
          title="New Leads & Staff"
          value={String(stats.newLeads ?? 0)}
          trend={`${stats.activeTrainers ?? 0} Active Trainers`}
          trendUp={true}
          icon={<Activity className="text-white" />}
          color="from-purple-600 to-purple-900"
        />
      </div>

      {/* QR / MEMBER CODE QUICK CHECK-IN */}
      <form
        onSubmit={handleQrCheckIn}
        className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col md:flex-row items-center gap-3"
      >
        <div className="flex items-center gap-2 text-white font-bold text-sm shrink-0">
          <QrCode size={18} className="text-red-500" /> Front-Desk QR Check-In
        </div>
        <input
          type="text"
          value={qrInput}
          onChange={(e) => setQrInput(e.target.value)}
          placeholder="Scan QR or enter Member Code (e.g. MEM-XXXX), phone, or email..."
          className="flex-1 w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2 text-sm text-white focus:border-red-600 outline-none"
        />
        <button
          type="submit"
          disabled={checkingIn}
          className="w-full md:w-auto bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-xl text-sm font-bold disabled:opacity-50"
        >
          {checkingIn ? 'Recording...' : 'Check In'}
        </button>
        {checkInFeedback && (
          <span
            className={`text-xs font-bold ${
              checkInFeedback.type === 'success' ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {checkInFeedback.text}
          </span>
        )}
      </form>

      {/* EXPIRING SOON ALERT */}
      <ExpiryWidget
        members={expiringMembers}
        renewingId={renewingId}
        onRenew={handleQuickRenew}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 2. RECENT FLOOR ACTIVITY */}
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Recent Floor Activity</h3>
              <p className="text-xs text-zinc-500">Latest member check-ins recorded in the system.</p>
            </div>
            <button
              type="button"
              onClick={loadStats}
              className="flex items-center gap-2 text-xs font-bold text-green-500 bg-green-500/10 hover:bg-green-500/20 px-3 py-1.5 rounded-full transition-colors"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {recentCheckIns.length === 0 ? (
            <div className="py-10 text-center text-zinc-500 text-sm">
              No member activity yet. Add a member or record a check-in from the Members tab.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-[10px] uppercase font-bold text-zinc-500 border-b border-zinc-800">
                  <tr>
                    <th className="pb-3 pl-4">Member</th>
                    <th className="pb-3">Last Visit</th>
                    <th className="pb-3">Plan</th>
                    <th className="pb-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50">
                  {recentCheckIns.map((m) => {
                    const isDanger = m.paymentStatus === 'Overdue' || m.membershipStatus === 'overdue' || m.membershipStatus === 'expired';
                    const isWarning = m.paymentStatus === 'Pending' || m.membershipStatus === 'pending';
                    return (
                      <CheckInRow
                        key={m._id}
                        name={m.name}
                        code={m.memberCode}
                        time={formatRelativeTime(m.lastVisit)}
                        plan={m.plan || 'Silver'}
                        status={isDanger ? 'Overdue' : isWarning ? 'Pending' : 'Active'}
                        warning={isWarning}
                        danger={isDanger}
                      />
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 3. URGENT TASKS */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col h-full">
          <h3 className="text-lg font-bold text-white mb-1">Attention Needed</h3>
          <p className="text-xs text-zinc-500 mb-4">
            {urgentTasks.length > 0
              ? `You have ${urgentTasks.length} item(s) requiring action.`
              : 'All equipment and accounts look healthy.'}
          </p>

          <div className="flex-1 space-y-3">
            {urgentTasks.length === 0 ? (
              <div className="py-8 text-center text-zinc-600 text-xs italic">
                No urgent alerts right now.
              </div>
            ) : (
              urgentTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  title={task.title}
                  tag={task.tag}
                  color={task.color}
                  time={formatRelativeTime(task.date)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// --- SUB COMPONENTS ---
const StatCard = ({ title, value, trend, trendUp, icon, color }) => (
  <div className={`relative overflow-hidden rounded-2xl p-6 bg-gradient-to-br ${color} border border-white/10 shadow-xl`}>
    <div className="relative z-10">
      <div className="flex justify-between items-start mb-4">
        <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">{icon}</div>
        <div className="flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full bg-black/20 text-white">
          {trendUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {trend}
        </div>
      </div>
      <h3 className="text-3xl font-black text-white tracking-tight">{value}</h3>
      <p className="text-xs font-bold text-white/70 uppercase tracking-wider mt-1">{title}</p>
    </div>
    <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
  </div>
);

const CheckInRow = ({ name, code, time, plan, status, warning, danger }) => (
  <tr className="group hover:bg-zinc-800/50 transition-colors">
    <td className="py-3 pl-4 flex items-center gap-3">
      <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-white uppercase">
        {name?.charAt(0) || 'M'}
      </div>
      <div>
        <span className="font-bold text-sm text-white block">{name}</span>
        {code && <span className="text-[10px] text-zinc-500 font-mono">{code}</span>}
      </div>
    </td>
    <td className="py-3 text-xs text-zinc-400 font-mono">
      <span className="flex items-center gap-1"><Clock size={10} /> {time}</span>
    </td>
    <td className="py-3 text-xs text-zinc-500">{plan}</td>
    <td className="py-3">
      <span className={`text-[10px] font-bold px-2 py-1 rounded border ${
        danger ? 'bg-red-500/10 text-red-500 border-red-500/20' :
        warning ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' :
        'bg-green-500/10 text-green-500 border-green-500/20'
      }`}>
        {status}
      </span>
    </td>
  </tr>
);

const TaskItem = ({ title, tag, color, time }) => (
  <div className="flex items-center gap-3 p-3 bg-zinc-950 rounded-xl border border-zinc-800">
    <div className={`w-1 self-stretch rounded-full ${color}`} />
    <div className="flex-1">
      <h4 className="text-sm font-bold text-zinc-200">{title}</h4>
      <div className="flex justify-between items-center mt-1">
        <span className="text-[10px] bg-zinc-900 text-zinc-500 px-1.5 py-0.5 rounded border border-zinc-800">{tag}</span>
        <span className="text-[10px] text-zinc-600">{time}</span>
      </div>
    </div>
  </div>
);

const ExpiryWidget = ({ members, renewingId, onRenew }) => {
  if (!members || members.length === 0) return null;

  return (
    <div className="bg-zinc-900 border border-red-900/30 p-5 rounded-2xl">
      <h3 className="text-red-400 font-bold flex items-center gap-2 mb-4">
        <AlertTriangle size={20} /> Membership Expiring Soon (7 Days)
      </h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {members.map((m) => (
          <div key={m._id} className="flex justify-between items-center bg-black/50 p-3 rounded-lg border border-zinc-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold uppercase text-white">
                {m.name?.charAt(0) || 'M'}
              </div>
              <div>
                <p className="text-sm font-bold text-white">{m.name}</p>
                <p className="text-xs text-zinc-500">Ends: {new Date(m.endDate).toLocaleDateString('en-IN')}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={renewingId === m._id}
              onClick={() => onRenew(m._id)}
              className="text-xs bg-red-600/20 text-red-400 px-3 py-1.5 rounded hover:bg-red-600 hover:text-white transition font-bold disabled:opacity-50"
            >
              {renewingId === m._id ? 'Renewing...' : 'Renew +1m'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardHome;
