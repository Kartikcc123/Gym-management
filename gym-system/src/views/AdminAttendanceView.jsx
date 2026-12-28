import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Search, QrCode, CheckCircle, XCircle, Clock, Calendar,
  RefreshCw, Loader2, X, Printer, BadgeCheck, AlertCircle, UserCheck
} from 'lucide-react';
import fitnessService from '../services/fitnessService';

const getTodayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const AdminAttendanceView = () => {
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | present | absent | paid | unpaid
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [markingId, setMarkingId] = useState(null);
  const [showCounterQr, setShowCounterQr] = useState(false);

  const [data, setData] = useState({
    date: getTodayDateString(),
    counterQrValue: 'IRONFORGE:COUNTER:MAIN',
    summary: {
      totalMembers: 0,
      presentCount: 0,
      absentCount: 0,
      paidCount: 0,
      unpaidCount: 0,
    },
    members: [],
  });

  const fetchAdminAttendance = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fitnessService.getAdminAttendance(selectedDate);
      setData({
        date: res.date || selectedDate,
        counterQrValue: res.counterQrValue || 'IRONFORGE:COUNTER:MAIN',
        summary: res.summary || {
          totalMembers: 0,
          presentCount: 0,
          absentCount: 0,
          paidCount: 0,
          unpaidCount: 0,
        },
        members: res.members || [],
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance data.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    fetchAdminAttendance();
  }, [fetchAdminAttendance]);

  const filteredMembers = useMemo(() => {
    return (data.members || []).filter((m) => {
      if (filter === 'present' && !m.isPresent) return false;
      if (filter === 'absent' && m.isPresent) return false;
      if (filter === 'paid' && !m.isPaid) return false;
      if (filter === 'unpaid' && m.isPaid) return false;

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          (m.name || '').toLowerCase().includes(q) ||
          (m.memberCode || '').toLowerCase().includes(q) ||
          (m.plan || '').toLowerCase().includes(q) ||
          (m.email || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.members, filter, search]);

  const handleManualMarkPresent = async (member) => {
    try {
      setMarkingId(member._id);
      if (member.memberId) {
        await fitnessService.checkIn({ memberId: member.memberId, method: 'manual' });
      } else if (member.userId) {
        await fitnessService.checkIn({
          qrCode: `IRONFORGE:MEMBER:${member.userId}`,
          method: 'manual',
        });
      }
      await fetchAdminAttendance();
    } catch (err) {
      alert(err.response?.data?.message || 'Could not mark attendance');
    } finally {
      setMarkingId(null);
    }
  };

  const isTodaySelected = selectedDate === getTodayDateString();

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* HEADER */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">Member Attendance</h2>
          <p className="text-sm text-zinc-400">
            Live attendance board synced with the counter QR scanner.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Date Picker */}
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-2.5 text-zinc-400 pointer-events-none" />
            <input
              type="date"
              value={selectedDate}
              max={getTodayDateString()}
              onChange={(e) => {
                const maxDate = getTodayDateString();
                setSelectedDate(e.target.value > maxDate ? maxDate : e.target.value);
              }}
              className="bg-zinc-900 border border-zinc-800 text-xs font-bold text-white rounded-xl pl-9 pr-3 py-2 outline-none focus:border-red-600"
            />
          </div>

          <button
            type="button"
            onClick={fetchAdminAttendance}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>

          <button
            type="button"
            onClick={() => setShowCounterQr(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-900/25 transition-colors"
          >
            <QrCode size={15} /> Counter QR Code
          </button>
        </div>
      </div>

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <SummaryTile label="Total Members" value={data.summary.totalMembers} accent="text-white" />
        <SummaryTile label="Present" value={data.summary.presentCount} accent="text-green-400" />
        <SummaryTile label="Absent" value={data.summary.absentCount} accent="text-zinc-400" />
        <SummaryTile
          label="Paid / Unpaid"
          value={`${data.summary.paidCount} / ${data.summary.unpaidCount}`}
          accent="text-red-400"
        />
      </div>

      {/* FILTERS & SEARCH */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-zinc-900 border border-zinc-800 p-3 rounded-2xl">
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: `All (${data.summary.totalMembers})` },
            { id: 'present', label: `Present (${data.summary.presentCount})` },
            { id: 'absent', label: `Absent (${data.summary.absentCount})` },
            { id: 'paid', label: `Paid (${data.summary.paidCount})` },
            { id: 'unpaid', label: `Unpaid (${data.summary.unpaidCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                filter === tab.id
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search size={15} className="absolute left-3 top-2.5 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search member, plan, code..."
            className="w-full bg-zinc-950 border border-zinc-800 text-sm text-white rounded-xl pl-9 pr-4 py-2 focus:border-red-600 outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* ALL MEMBER CARDS GRID */}
      {loading ? (
        <div className="py-20 flex justify-center text-zinc-500">
          <Loader2 className="animate-spin" size={24} />
        </div>
      ) : filteredMembers.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500 text-sm">
          No member cards match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredMembers.map((member) => (
            <MemberAttendanceCard
              key={member._id}
              member={member}
              canMarkToday={isTodaySelected && !member.isPresent}
              isMarking={markingId === member._id}
              onMarkPresent={() => handleManualMarkPresent(member)}
            />
          ))}
        </div>
      )}

      {/* COUNTER QR CODE MODAL */}
      {showCounterQr && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-sm w-full p-6 text-center relative shadow-2xl space-y-5">
            <button
              type="button"
              onClick={() => setShowCounterQr(false)}
              className="absolute right-4 top-4 p-2 rounded-full bg-zinc-800 text-zinc-400 hover:text-white"
            >
              <X size={18} />
            </button>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-red-500">
                Reception Counter Check-In
              </p>
              <h3 className="text-xl font-black italic uppercase text-white mt-1">
                IronForge Counter QR
              </h3>
              <p className="text-xs text-zinc-400 mt-1">
                Members scan this QR from their mobile app scanner to mark attendance.
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl inline-flex items-center justify-center shadow-xl">
              <QRCodeSVG value={data.counterQrValue} size={210} level="H" />
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-xs font-mono text-zinc-300">
              {data.counterQrValue}
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="w-full bg-white text-black hover:bg-zinc-200 font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <Printer size={16} /> Print Counter QR
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SummaryTile = ({ label, value, accent }) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
    <p className="text-[11px] uppercase font-bold tracking-wider text-zinc-500">{label}</p>
    <p className={`text-2xl font-black mt-1 ${accent}`}>{value}</p>
  </div>
);

const MemberAttendanceCard = ({ member, canMarkToday, isMarking, onMarkPresent }) => {
  const initials = (member.name || 'M')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const planBadgeStyles = {
    Platinum: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    Gold: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
    Silver: 'bg-zinc-700/40 text-zinc-300 border-zinc-600/40',
    'Personal Training': 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    None: 'bg-zinc-800 text-zinc-500 border-zinc-700',
  };

  return (
    <div
      className={`rounded-2xl border p-5 flex flex-col justify-between transition-all ${
        member.isPresent
          ? 'bg-zinc-900 border-green-500/40 shadow-[0_0_20px_rgba(34,197,94,0.08)]'
          : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
      }`}
    >
      {/* Top Row: Profile Photo + Name + Attendance Indicator */}
      <div>
        <div className="flex items-center gap-3.5 mb-4">
          <div className="relative shrink-0">
            {member.photo ? (
              <img
                src={member.photo}
                alt={member.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-zinc-700"
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-950 border-2 border-zinc-700 flex items-center justify-center text-lg font-black text-white">
                {initials}
              </div>
            )}
            <span
              title={member.isPresent ? 'Present' : 'Absent'}
              className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-zinc-900 ${
                member.isPresent ? 'bg-green-500' : 'bg-zinc-600'
              }`}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-white truncate">{member.name}</h3>
            <p className="text-[11px] text-zinc-500 font-mono truncate">
              {member.memberCode}
            </p>
          </div>
        </div>

        {/* Plan & Paid Status Row */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-2.5">
            <p className="text-[10px] uppercase font-bold text-zinc-500 mb-1">Plan</p>
            <span
              className={`inline-block text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                planBadgeStyles[member.plan] || planBadgeStyles.None
              }`}
            >
              {member.plan && member.plan !== 'None' ? member.plan : 'No Plan'}
            </span>
          </div>

          <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-2.5">
            <p className="text-[10px] uppercase font-bold text-zinc-500 mb-1">Fee Status</p>
            {member.isPaid ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-green-500/15 text-green-400 border border-green-500/30">
                <BadgeCheck size={12} /> Paid
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-500/15 text-red-400 border border-red-500/30">
                <AlertCircle size={12} /> Unpaid
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Attendance Status / Manual Mark */}
      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
        {member.isPresent ? (
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-green-400">
              <CheckCircle size={14} /> Present
            </span>
            <span className="text-[11px] text-zinc-400 font-mono flex items-center gap-1">
              <Clock size={11} />
              {member.checkInTime
                ? new Date(member.checkInTime).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '--:--'}
            </span>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500">
              <XCircle size={14} /> Absent
            </span>
            {canMarkToday && (
              <button
                type="button"
                disabled={isMarking}
                onClick={onMarkPresent}
                className="text-[11px] font-bold bg-zinc-800 hover:bg-green-600 text-zinc-200 hover:text-white px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50"
              >
                <UserCheck size={12} /> {isMarking ? 'Saving...' : 'Mark Present'}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default AdminAttendanceView;
