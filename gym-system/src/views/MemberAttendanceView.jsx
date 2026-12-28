import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronLeft, ChevronRight, CalendarCheck, Flame, Clock,
  MapPin, ScanLine, X, CheckCircle, XCircle, Dumbbell, Loader2
} from 'lucide-react';
import useAuth from '../hooks/useAuth';
import fitnessService from '../services/fitnessService';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toDateKey = (year, monthIndex, day) => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const getTodayKey = () => {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
};

const formatMethodLabel = (method) => {
  const map = {
    counter_qr: 'Counter QR Scan',
    qr: 'Front-Desk QR Scan',
    manual: 'Front-Desk Check-In',
    self: 'Member App Check-In',
  };
  return map[method] || 'Gym Check-In';
};

const MemberAttendanceView = ({ onOpenScanner, refreshTrigger = 0 }) => {
  const { user } = useAuth();
  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => getTodayKey(), []);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed
  const [loading, setLoading] = useState(true);
  const [attendanceData, setAttendanceData] = useState({
    checkedInToday: false,
    checkInsThisMonth: 0,
    totalCheckIns: 0,
    currentStreak: 0,
    logs: [],
    workoutsByDay: {},
  });

  // Slide-out Day Detail Sidebar state
  const [selectedDayKey, setSelectedDayKey] = useState(null);

  const monthParam = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fitnessService.getMyAttendance(monthParam);
      setAttendanceData({
        checkedInToday: Boolean(data.checkedInToday),
        checkInsThisMonth: data.checkInsThisMonth || 0,
        totalCheckIns: data.totalCheckIns || 0,
        currentStreak: data.currentStreak || 0,
        logs: data.logs || [],
        workoutsByDay: data.workoutsByDay || {},
      });
    } catch (err) {
      console.error('Failed to load attendance:', err);
    } finally {
      setLoading(false);
    }
  }, [monthParam]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance, refreshTrigger]);

  // Index logs by dateKey (YYYY-MM-DD)
  const logsByDay = useMemo(() => {
    const map = {};
    (attendanceData.logs || []).forEach((log) => {
      const key =
        log.dateKey ||
        (log.checkInTime
          ? (() => {
              const d = new Date(log.checkInTime);
              return toDateKey(d.getFullYear(), d.getMonth(), d.getDate());
            })()
          : null);
      if (!key) return;
      if (!map[key]) map[key] = [];
      map[key].push(log);
    });
    return map;
  }, [attendanceData.logs]);

  // Build calendar cells
  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const isAtCurrentMonth =
    viewYear > today.getFullYear() ||
    (viewYear === today.getFullYear() && viewMonth >= today.getMonth());

  const handleNextMonth = () => {
    if (isAtCurrentMonth) return;
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Selected day detail computation
  const selectedDayLogs = selectedDayKey ? logsByDay[selectedDayKey] || [] : [];
  const selectedDayWorkouts = selectedDayKey ? attendanceData.workoutsByDay[selectedDayKey] || [] : [];
  const selectedDayIsPresent = selectedDayLogs.length > 0;
  const selectedDayIsFuture = selectedDayKey ? selectedDayKey > todayKey : false;
  const selectedDayFormatted = selectedDayKey
    ? new Date(`${selectedDayKey}T00:00:00`).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      })
    : '';

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* HEADER + SCAN BUTTON */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black italic uppercase text-white tracking-tight">
            My <span className="text-red-600">Attendance</span>
          </h2>
          <p className="text-sm text-zinc-400">
            Tap any date on the calendar to view check-in details.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenScanner}
          className="bg-red-600 hover:bg-red-700 text-white px-5 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-[0_0_20px_rgba(220,38,38,0.35)] transition-all"
        >
          <ScanLine size={18} />
          {attendanceData.checkedInToday ? 'Checked In Today' : 'Scan Counter QR'}
        </button>
      </div>

      {/* SUMMARY METRICS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 bg-green-500/10 text-green-500 rounded-xl">
            <CalendarCheck size={22} />
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase font-bold">This Month</p>
            <p className="text-2xl font-black text-white">{attendanceData.checkInsThisMonth} Days</p>
          </div>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className="p-3 bg-red-500/10 text-red-500 rounded-xl">
            <Flame size={22} />
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase font-bold">Current Streak</p>
            <p className="text-2xl font-black text-white">{attendanceData.currentStreak} Days</p>
          </div>
        </div>

        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-5 flex items-center gap-4">
          <div className={`p-3 rounded-xl ${attendanceData.checkedInToday ? 'bg-green-500/10 text-green-500' : 'bg-zinc-800 text-zinc-400'}`}>
            <CheckCircle size={22} />
          </div>
          <div>
            <p className="text-xs text-zinc-500 uppercase font-bold">Today&apos;s Status</p>
            <p className={`text-lg font-black uppercase ${attendanceData.checkedInToday ? 'text-green-400' : 'text-zinc-300'}`}>
              {attendanceData.checkedInToday ? 'Present' : 'Not Checked In'}
            </p>
          </div>
        </div>
      </div>

      {/* CALENDAR CARD */}
      <div className="bg-zinc-900/60 border border-zinc-800 rounded-3xl p-5 md:p-7">
        {/* Month Controls */}
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors"
            aria-label="Previous Month"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="text-center">
            <h3 className="text-lg md:text-xl font-black uppercase italic text-white">
              {monthLabel}
            </h3>
            {loading && (
              <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 mt-0.5">
                <Loader2 size={11} className="animate-spin" /> Syncing...
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isAtCurrentMonth}
            onClick={handleNextMonth}
            className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700 transition-colors disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-zinc-400 disabled:hover:border-zinc-800"
            aria-label="Next Month"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-2 mb-3">
          {WEEKDAYS.map((day) => (
            <div key={day} className="text-center text-[11px] font-bold uppercase tracking-wider text-zinc-500 py-1">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayOfMonth }).map((_, idx) => (
            <div key={`empty-${idx}`} className="aspect-square" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const dayNum = idx + 1;
            const dateKey = toDateKey(viewYear, viewMonth, dayNum);
            const isPresent = Boolean(logsByDay[dateKey]?.length);
            const isToday = dateKey === todayKey;
            const isPast = dateKey < todayKey;
            const isFuture = dateKey > todayKey;
            const isSelected = selectedDayKey === dateKey;

            return (
              <button
                key={dateKey}
                type="button"
                disabled={isFuture}
                onClick={() => {
                  if (!isFuture) setSelectedDayKey(dateKey);
                }}
                className={`aspect-square rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all relative ${
                  isFuture
                    ? 'bg-zinc-950/30 border-zinc-900 text-zinc-700 opacity-40 cursor-not-allowed'
                    : isSelected
                    ? 'bg-red-600/20 border-red-500 text-white scale-[1.03] shadow-lg shadow-red-900/20'
                    : isToday
                    ? 'bg-zinc-800/80 border-red-500/60 text-white'
                    : isPresent
                    ? 'bg-green-500/10 border-green-500/25 text-white hover:border-green-400/60'
                    : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400 hover:border-zinc-700 hover:text-white'
                }`}
              >
                <span className={`text-sm font-bold ${isToday ? 'text-red-400 font-black' : ''}`}>
                  {dayNum}
                </span>

                {/* Attendance Status Dot */}
                <span
                  className={`w-2 h-2 rounded-full transition-transform ${
                    isPresent
                      ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.85)]'
                      : isPast
                      ? 'bg-zinc-700'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-6 pt-4 border-t border-zinc-800 flex flex-wrap items-center gap-5 text-xs text-zinc-400">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.85)]" />
            <span>Present</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
            <span>No Check-In</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-md border border-red-500/70 bg-zinc-800" />
            <span>Today</span>
          </div>
        </div>
      </div>

      {/* GRADUAL SLIDE-OUT DAY DETAIL SIDEBAR */}
      <AnimatePresence>
        {selectedDayKey && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              onClick={() => setSelectedDayKey(null)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            />

            {/* Slide-Out Drawer */}
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 right-0 z-[65] h-[100dvh] w-full max-w-md bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-6 shrink-0 border-b border-zinc-800 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-red-500 mb-1">
                    Daily Attendance Detail
                  </p>
                  <h3 className="text-xl font-black text-white leading-tight">
                    {selectedDayFormatted}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDayKey(null)}
                  className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-6 pb-24 space-y-6">
                {/* Status Banner */}
                <div
                  className={`p-5 rounded-2xl border flex items-center gap-4 ${
                    selectedDayIsPresent
                      ? 'bg-green-500/10 border-green-500/30'
                      : selectedDayIsFuture
                      ? 'bg-zinc-900 border-zinc-800'
                      : 'bg-red-500/10 border-red-500/25'
                  }`}
                >
                  <div
                    className={`p-3 rounded-xl ${
                      selectedDayIsPresent
                        ? 'bg-green-500/20 text-green-400'
                        : selectedDayIsFuture
                        ? 'bg-zinc-800 text-zinc-400'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {selectedDayIsPresent ? (
                      <CheckCircle size={26} />
                    ) : (
                      <XCircle size={26} />
                    )}
                  </div>
                  <div>
                    <p className="text-xs uppercase font-bold tracking-wider text-zinc-400">
                      Attendance Status
                    </p>
                    <p
                      className={`text-xl font-black uppercase ${
                        selectedDayIsPresent
                          ? 'text-green-400'
                          : selectedDayIsFuture
                          ? 'text-zinc-300'
                          : 'text-red-400'
                      }`}
                    >
                      {selectedDayIsPresent
                        ? 'Present'
                        : selectedDayIsFuture
                        ? 'Upcoming Day'
                        : 'Absent'}
                    </p>
                  </div>
                </div>

                {/* Check-in Records */}
                {selectedDayIsPresent ? (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                      Check-In Session(s)
                    </h4>
                    {selectedDayLogs.map((log) => (
                      <div
                        key={log._id}
                        className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2 text-sm font-bold text-white">
                            <Clock size={15} className="text-green-400" />
                            {new Date(log.checkInTime).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/25">
                            Verified
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
                          <div>
                            <p className="text-[10px] uppercase text-zinc-500 font-bold">Method</p>
                            <p className="text-zinc-200 font-medium mt-0.5">
                              {formatMethodLabel(log.method)}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase text-zinc-500 font-bold">Counter / Desk</p>
                            <p className="text-zinc-200 font-medium mt-0.5 flex items-center gap-1">
                              <MapPin size={11} className="text-red-500" /> {log.counterId || 'MAIN'}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-zinc-900/60 border border-zinc-800 text-sm text-zinc-400 space-y-4">
                    <p>
                      {selectedDayKey === todayKey
                        ? 'You have not scanned in at the gym counter yet today.'
                        : selectedDayIsFuture
                        ? 'This date is in the future. Stay consistent and scan in when you arrive!'
                        : 'No gym check-in was recorded on this day.'}
                    </p>
                    {selectedDayKey === todayKey && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDayKey(null);
                          onOpenScanner();
                        }}
                        className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2"
                      >
                        <ScanLine size={15} /> Scan Counter QR Now
                      </button>
                    )}
                  </div>
                )}

                {/* Member Plan Summary */}
                <div className="p-4 rounded-2xl bg-zinc-900/50 border border-zinc-800 space-y-2 text-xs">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                    Membership Info
                  </p>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Member</span>
                    <span className="text-white font-bold">{user?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Active Plan</span>
                    <span className="text-red-400 font-bold">
                      {user?.subscription?.plan || user?.plan || 'None'}
                    </span>
                  </div>
                </div>

                {/* Workouts Completed That Day */}
                {selectedDayWorkouts.length > 0 && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1.5">
                      <Dumbbell size={13} className="text-red-500" /> Workouts Completed
                    </h4>
                    {selectedDayWorkouts.map((w, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-bold text-white">{w.name}</p>
                          <p className="text-zinc-500">{w.muscleGroup}</p>
                        </div>
                        <span className="font-mono bg-black px-2 py-1 rounded text-zinc-300">
                          {w.sets}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default MemberAttendanceView;
