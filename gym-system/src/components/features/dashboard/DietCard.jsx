// src/components/features/dashboard/DietCard.jsx
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Utensils, Check, Calendar, Lock, Clock, Loader2 } from 'lucide-react';
import Card from '../../common/Card';
import Badge from '../../common/Badge';
import fitnessService from '../../../services/fitnessService';

const getTodayKey = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const MacroBar = ({ label, current, total, color }) => {
  const percentage = total > 0 ? Math.min((current / total) * 100, 100) : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-zinc-400">{label}</span>
        <span className="text-white font-mono">
          {current}/{total}g
        </span>
      </div>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <motion.div
          initial={false}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className={`h-full rounded-full ${color}`}
        />
      </div>
    </div>
  );
};

const DietCard = ({ mode = 'compact' }) => {
  const todayKey = useMemo(() => getTodayKey(), []);
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [dietPlan, setDietPlan] = useState([]);
  const [completedIds, setCompletedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);

  const loadPlan = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fitnessService.getAssignedPlan(selectedDate);
      setDietPlan(data.dietPlan || []);
      setCompletedIds(data.completedDietIds || []);
    } catch (err) {
      console.error('Failed to load assigned diet plan:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    loadPlan();
  }, [loadPlan]);

  const handleToggle = async (itemId) => {
    const idStr = String(itemId);
    try {
      setTogglingId(idStr);
      // Optimistic update for snappy cut-mark animation
      setCompletedIds((prev) =>
        prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
      );
      const res = await fitnessService.toggleDietItem(selectedDate, idStr);
      if (res?.completedDietIds) {
        setCompletedIds(res.completedDietIds);
      }
    } catch (err) {
      console.error('Failed to tick diet item:', err);
      await loadPlan();
    } finally {
      setTogglingId(null);
    }
  };

  const completedSet = useMemo(() => new Set(completedIds.map(String)), [completedIds]);

  const macroSummary = useMemo(() => {
    return dietPlan.reduce(
      (acc, item) => {
        const done = completedSet.has(String(item._id));
        acc.totalCalories += item.calories || 0;
        acc.totalProtein += item.protein || 0;
        acc.totalCarbs += item.carbs || 0;
        acc.totalFats += item.fats || 0;
        if (done) {
          acc.doneCalories += item.calories || 0;
          acc.doneProtein += item.protein || 0;
          acc.doneCarbs += item.carbs || 0;
          acc.doneFats += item.fats || 0;
        }
        return acc;
      },
      {
        totalCalories: 0,
        totalProtein: 0,
        totalCarbs: 0,
        totalFats: 0,
        doneCalories: 0,
        doneProtein: 0,
        doneCarbs: 0,
        doneFats: 0,
      }
    );
  }, [dietPlan, completedSet]);

  const doneCount = dietPlan.filter((item) => completedSet.has(String(item._id))).length;
  const visibleItems = mode === 'full' ? dietPlan : dietPlan.slice(0, 4);

  return (
    <Card>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-zinc-800 rounded-lg text-red-500">
            <Utensils size={20} />
          </div>
          <div>
            <h3 className="font-bold text-white flex items-center gap-2">
              Nutrition Plan
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                <Lock size={10} /> Coach Plan
              </span>
            </h3>
            <p className="text-xs text-zinc-500">
              {doneCount} / {dietPlan.length} meals ticked
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mode === 'full' && (
            <div className="relative">
              <Calendar size={13} className="absolute left-2.5 top-2.5 text-zinc-400 pointer-events-none" />
              <input
                type="date"
                value={selectedDate}
                max={todayKey}
                onChange={(e) => {
                  setSelectedDate(e.target.value > todayKey ? todayKey : e.target.value);
                }}
                className="bg-zinc-950 border border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs font-bold text-white focus:border-red-600 outline-none"
              />
            </div>
          )}
          <Badge variant="warning">
            {macroSummary.doneCalories}/{macroSummary.totalCalories} Kcal
          </Badge>
        </div>
      </div>

      {/* Macro Bars */}
      {dietPlan.length > 0 && (
        <div className="space-y-3 mb-6">
          <MacroBar label="Protein" current={macroSummary.doneProtein} total={macroSummary.totalProtein} color="bg-red-500" />
          <MacroBar label="Carbs" current={macroSummary.doneCarbs} total={macroSummary.totalCarbs} color="bg-blue-500" />
          <MacroBar label="Fats" current={macroSummary.doneFats} total={macroSummary.totalFats} color="bg-yellow-500" />
        </div>
      )}

      {/* Admin-Assigned Diet Checklist with Animated Cut Mark */}
      {loading ? (
        <div className="py-10 flex justify-center text-zinc-500">
          <Loader2 size={18} className="animate-spin" />
        </div>
      ) : dietPlan.length === 0 ? (
        <div className="p-6 rounded-2xl bg-zinc-900/50 border border-zinc-800 text-center space-y-2">
          <Utensils size={24} className="mx-auto text-zinc-600" />
          <p className="text-sm font-bold text-zinc-300">No Diet Plan Assigned Yet</p>
          <p className="text-xs text-zinc-500">
            Your admin/coach will upload your daily diet chart. Once uploaded, you can tick each meal here daily.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visibleItems.map((item) => {
            const idStr = String(item._id);
            const isChecked = completedSet.has(idStr);

            return (
              <button
                key={idStr}
                type="button"
                disabled={togglingId === idStr}
                onClick={() => handleToggle(idStr)}
                className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3.5 ${
                  isChecked
                    ? 'bg-green-500/10 border-green-500/30'
                    : 'bg-zinc-950/70 border-zinc-800 hover:border-zinc-600'
                }`}
              >
                {/* Animated Checkbox */}
                <motion.div
                  animate={{ scale: isChecked ? [1, 1.2, 1] : 1 }}
                  transition={{ duration: 0.25 }}
                  className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center border shrink-0 transition-colors ${
                    isChecked
                      ? 'bg-green-500 border-green-500 text-black'
                      : 'border-zinc-600 bg-black'
                  }`}
                >
                  {isChecked && <Check size={14} strokeWidth={3} />}
                </motion.div>

                {/* Meal Info with Animated Cut-Mark Strikethrough */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-red-600/15 text-red-400 border border-red-600/25">
                      {item.mealTime}
                    </span>
                    {item.time && (
                      <span className="text-[10px] text-zinc-500 font-mono flex items-center gap-1">
                        <Clock size={10} /> {item.time}
                      </span>
                    )}
                  </div>

                  {/* Animated Cut-Mark Wrapper */}
                  <div className="relative inline-block max-w-full">
                    <span
                      className={`text-sm font-bold transition-colors duration-300 ${
                        isChecked ? 'text-zinc-500' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </span>
                    <motion.span
                      initial={false}
                      animate={{ scaleX: isChecked ? 1 : 0 }}
                      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                      style={{ originX: 0 }}
                      className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[2px] bg-red-500 rounded-full pointer-events-none"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 mt-1.5 text-[11px] text-zinc-500 font-mono">
                    {item.calories > 0 && <span>{item.calories} kcal</span>}
                    {item.protein > 0 && <span>• {item.protein}g P</span>}
                    {item.carbs > 0 && <span>• {item.carbs}g C</span>}
                    {item.fats > 0 && <span>• {item.fats}g F</span>}
                  </div>
                  {item.notes && <p className="text-[11px] text-zinc-500 mt-1 italic">{item.notes}</p>}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
};

export default DietCard;
