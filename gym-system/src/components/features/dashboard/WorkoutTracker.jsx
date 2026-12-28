// src/components/features/dashboard/WorkoutTracker.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check, Dumbbell, Lock, Loader2, Flame, BookOpen, ChevronDown, ChevronUp
} from 'lucide-react';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import fitnessService from '../../../services/fitnessService';
import { getDayUtilizationGuide, getExerciseGuideSteps } from '../../../utils/workoutGuides';

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const JS_DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const WorkoutTracker = ({ mode = 'compact' }) => {
  const todayKey = useMemo(() => getTodayKey(), []);
  const todayDayName = useMemo(() => JS_DAY_NAMES[new Date().getDay()], []);

  const [selectedDay, setSelectedDay] = useState(todayDayName);
  const [workoutSchedule, setWorkoutSchedule] = useState([]);
  const [completedIds, setCompletedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [expandedExerciseId, setExpandedExerciseId] = useState(null);
  const [showDayGuide, setShowDayGuide] = useState(mode === 'full');

  const loadPlan = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fitnessService.getAssignedPlan(todayKey);
      setWorkoutSchedule(data.workoutSchedule || []);
      setCompletedIds(data.completedExerciseIds || []);
    } catch (err) {
      console.error('Failed to load workout split:', err);
    } finally {
      setLoading(false);
    }
  }, [todayKey]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const activeDayPlan = useMemo(() => {
    return (
      workoutSchedule.find((d) => d.day === selectedDay) || {
        day: selectedDay,
        focus: 'Rest Day',
        exercises: [],
      }
    );
  }, [workoutSchedule, selectedDay]);

  const dayGuide = useMemo(
    () => getDayUtilizationGuide(activeDayPlan.focus),
    [activeDayPlan.focus]
  );

  const isViewingToday = selectedDay === todayDayName;
  const completedSet = useMemo(() => new Set(completedIds.map(String)), [completedIds]);

  const handleToggleExercise = async (exerciseId) => {
    if (!isViewingToday) return;
    const idStr = String(exerciseId);
    try {
      setTogglingId(idStr);
      setCompletedIds((prev) =>
        prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
      );
      const res = await fitnessService.toggleWorkoutExercise(todayKey, idStr);
      if (res?.completedExerciseIds) {
        setCompletedIds(res.completedExerciseIds);
      }
    } catch (err) {
      console.error('Failed to toggle exercise:', err);
      await loadPlan();
    } finally {
      setTogglingId(null);
    }
  };

  const exercises = activeDayPlan.exercises || [];
  const completedCount = exercises.filter((ex) => completedSet.has(String(ex._id))).length;

  return (
    <Card className="h-full relative overflow-hidden">
      <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

      {/* Header */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="brand">
              {isViewingToday ? `Today • ${selectedDay}` : selectedDay}
            </Badge>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
              <Lock size={10} /> Coach Split
            </span>
          </div>
          <h3 className="text-2xl font-black italic text-white uppercase flex items-center gap-2">
            <Flame size={22} className="text-red-500" />
            {activeDayPlan.focus || 'Rest Day'}
          </h3>
          <p className="text-xs text-zinc-400 mt-1">
            {exercises.length === 0
              ? 'Recovery & mobility day — no exercises scheduled.'
              : isViewingToday
              ? `${completedCount} of ${exercises.length} exercises completed today`
              : `${exercises.length} exercise(s) scheduled for ${selectedDay}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowDayGuide((v) => !v)}
          className="self-start px-3 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 flex items-center gap-1.5 transition-colors"
        >
          <BookOpen size={14} className="text-red-500" />
          5-Step Day Guide
          {showDayGuide ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {/* Day-Wise Split Tabs (Mon - Sun) */}
      <div className="relative z-10 flex gap-2 overflow-x-auto pb-3 mb-5">
        {WEEK_DAYS.map((day) => {
          const dayInfo = workoutSchedule.find((d) => d.day === day);
          const isToday = day === todayDayName;
          const isSelected = day === selectedDay;
          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                setSelectedDay(day);
                setExpandedExerciseId(null);
              }}
              className={`shrink-0 px-3.5 py-2 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'bg-red-600 border-red-500 text-white shadow-lg shadow-red-900/30'
                  : isToday
                  ? 'bg-zinc-900 border-red-500/50 text-white'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white'
              }`}
            >
              <div className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5">
                {day.slice(0, 3)}
                {isToday && (
                  <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-red-500'}`} />
                )}
              </div>
              <div
                className={`text-[10px] truncate max-w-[92px] mt-0.5 ${
                  isSelected ? 'text-white/85' : 'text-zinc-500'
                }`}
              >
                {dayInfo?.focus || 'Rest Day'}
              </div>
            </button>
          );
        })}
      </div>

      {/* 5-POINT DAY UTILIZATION GUIDE */}
      <AnimatePresence initial={false}>
        {showDayGuide && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 overflow-hidden mb-5"
          >
            <div className="p-4 rounded-2xl bg-zinc-950 border border-red-600/25 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                  <BookOpen size={14} /> {dayGuide.title}
                </h4>
                <span className="text-[10px] font-bold uppercase text-zinc-500">5 Key Steps</span>
              </div>
              <ol className="space-y-2">
                {dayGuide.steps.slice(0, 5).map((step, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-xs text-zinc-300 leading-relaxed">
                    <span className="w-5 h-5 rounded-full bg-red-600/20 text-red-400 border border-red-600/30 font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Exercise Checklist with 5-Point Exercise Guides */}
      {loading ? (
        <div className="py-12 flex justify-center text-zinc-500">
          <Loader2 className="animate-spin" />
        </div>
      ) : exercises.length === 0 ? (
        <div className="py-10 text-center text-zinc-500 text-sm space-y-2 bg-zinc-950/60 border border-zinc-800 rounded-2xl p-6">
          <Dumbbell size={28} className="mx-auto text-zinc-700" />
          <p className="font-bold text-zinc-300">{activeDayPlan.focus || 'Rest Day'}</p>
          <p className="text-xs text-zinc-500">
            No exercises assigned for {selectedDay}. Follow the 5-step guide above or check another day.
          </p>
        </div>
      ) : (
        <div className="space-y-3 relative z-10">
          {(mode === 'full' ? exercises : exercises.slice(0, 6)).map((ex, i) => {
            const idStr = String(ex._id);
            const isChecked = isViewingToday && completedSet.has(idStr);
            const isGuideOpen = expandedExerciseId === idStr;
            const exerciseSteps = getExerciseGuideSteps(ex.name);

            return (
              <div
                key={idStr}
                className={`rounded-xl border transition-all overflow-hidden ${
                  isChecked
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-3 p-3.5">
                  <button
                    type="button"
                    disabled={!isViewingToday || togglingId === idStr}
                    onClick={() => handleToggleExercise(idStr)}
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold border shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-green-500 text-black border-green-500'
                        : isViewingToday
                        ? 'border-zinc-600 text-zinc-400 hover:border-white'
                        : 'border-zinc-700 text-zinc-500 cursor-default'
                    }`}
                    title={isViewingToday ? 'Mark exercise done' : 'Switch to Today to tick'}
                  >
                    {isChecked ? <Check size={14} strokeWidth={3} /> : i + 1}
                  </button>

                  <div
                    className={`flex-1 min-w-0 ${isViewingToday ? 'cursor-pointer' : ''}`}
                    onClick={() => isViewingToday && handleToggleExercise(idStr)}
                  >
                    <div className="relative inline-block max-w-full">
                      <span className={`font-bold text-sm transition-colors ${isChecked ? 'text-zinc-500' : 'text-white'}`}>
                        {ex.name}
                      </span>
                      <motion.span
                        initial={false}
                        animate={{ scaleX: isChecked ? 1 : 0 }}
                        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        style={{ originX: 0 }}
                        className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-green-400 rounded-full pointer-events-none"
                      />
                    </div>
                    {ex.notes && <p className="text-[11px] text-zinc-500 mt-0.5">{ex.notes}</p>}
                  </div>

                  <span className="text-xs font-mono bg-black/50 border border-zinc-800 px-2.5 py-1 rounded-lg text-zinc-300 shrink-0">
                    {ex.sets}
                  </span>

                  <button
                    type="button"
                    onClick={() => setExpandedExerciseId(isGuideOpen ? null : idStr)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors ${
                      isGuideOpen
                        ? 'bg-red-600 border-red-500 text-white'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600'
                    }`}
                    title="How to perform this exercise (5 steps)"
                  >
                    <BookOpen size={12} /> Steps
                  </button>
                </div>

                {/* Expandable 5-Point Exercise Execution Guide */}
                <AnimatePresence initial={false}>
                  {isGuideOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden border-t border-zinc-800/80 bg-black/50"
                    >
                      <div className="p-4 space-y-2.5">
                        <p className="text-[11px] font-black uppercase tracking-wider text-red-400">
                          How to Perform {ex.name} (5 Steps)
                        </p>
                        <ol className="space-y-1.5">
                          {exerciseSteps.slice(0, 5).map((step, idx) => (
                            <li key={idx} className="flex items-start gap-2 text-xs text-zinc-300 leading-relaxed">
                              <span className="text-red-500 font-black font-mono shrink-0">
                                {idx + 1}.
                              </span>
                              <span>{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {!isViewingToday && (
            <p className="text-[11px] text-zinc-500 text-center pt-1">
              Previewing {selectedDay}&apos;s split — switch to Today ({todayDayName}) to tick completed exercises.
            </p>
          )}
        </div>
      )}
    </Card>
  );
};

export default WorkoutTracker;
