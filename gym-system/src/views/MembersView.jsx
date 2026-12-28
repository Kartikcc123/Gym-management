import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, UserPlus, AlertCircle, X, Loader2, Trash2,
  Utensils, Dumbbell, User, Plus, Save, CheckCircle, Phone, Mail, Calendar
} from 'lucide-react';
import adminService from '../services/adminService';

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

const MembersView = () => {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [members, setMembers] = useState([]);
  const [counts, setCounts] = useState({ all: 0, active: 0, defaulters: 0, ptClients: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Slide-out Member Detail + Diet/Workout Sidebar
  const [selectedMember, setSelectedMember] = useState(null);
  const [drawerTab, setDrawerTab] = useState('info'); // 'info' | 'diet' | 'workout'
  const [planLoading, setPlanLoading] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planFeedback, setPlanFeedback] = useState(null);

  // Diet editor state
  const [dietPlan, setDietPlan] = useState([]);
  const [newMeal, setNewMeal] = useState({
    mealTime: 'Breakfast',
    time: '08:00 AM',
    title: '',
    calories: '',
    protein: '',
    carbs: '',
    fats: '',
    notes: '',
  });

  // Workout editor state
  const [workoutSchedule, setWorkoutSchedule] = useState([]);
  const [selectedWorkoutDay, setSelectedWorkoutDay] = useState('Monday');
  const [newExercise, setNewExercise] = useState({ name: '', sets: '4x10', notes: '' });

  // Add Member modal state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    plan: 'Gold',
    durationMonths: 1,
    paymentStatus: 'Paid',
    paymentMethod: 'upi',
  });

  const fetchMembers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getMembers({ filter, search });
      setMembers(data.members || []);
      if (data.counts) setCounts(data.counts);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load members.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchMembers();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchMembers]);

  const openMemberSidebar = async (member, initialTab = 'info') => {
    setSelectedMember(member);
    setDrawerTab(initialTab);
    setPlanFeedback(null);
    setPlanLoading(true);
    try {
      const data = await adminService.getMemberPlan(member._id);
      setDietPlan(data.dietPlan || []);
      setWorkoutSchedule(data.workoutSchedule || []);
    } catch (err) {
      console.error('Failed to load member plan:', err);
      setDietPlan([]);
      setWorkoutSchedule([]);
    } finally {
      setPlanLoading(false);
    }
  };

  // --- Member CRUD ---
  const handleCreateMember = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminService.createMember(formData);
      setShowAddModal(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        plan: 'Gold',
        durationMonths: 1,
        paymentStatus: 'Paid',
        paymentMethod: 'upi',
      });
      await fetchMembers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Remove member "${member.name}" from directory?`)) return;
    try {
      await adminService.deleteMember(member._id);
      if (selectedMember?._id === member._id) setSelectedMember(null);
      await fetchMembers();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  // --- Diet Plan Editor Handlers ---
  const handleAddDietRow = (e) => {
    e.preventDefault();
    if (!newMeal.title.trim()) return;
    setDietPlan((prev) => [
      ...prev,
      {
        mealTime: newMeal.mealTime,
        time: newMeal.time,
        title: newMeal.title.trim(),
        calories: Number(newMeal.calories) || 0,
        protein: Number(newMeal.protein) || 0,
        carbs: Number(newMeal.carbs) || 0,
        fats: Number(newMeal.fats) || 0,
        notes: newMeal.notes.trim(),
      },
    ]);
    setNewMeal({
      mealTime: 'Lunch',
      time: '',
      title: '',
      calories: '',
      protein: '',
      carbs: '',
      fats: '',
      notes: '',
    });
    setPlanFeedback(null);
  };

  const handleRemoveDietRow = (index) => {
    setDietPlan((prev) => prev.filter((_, idx) => idx !== index));
    setPlanFeedback(null);
  };

  const handleSaveDiet = async () => {
    if (!selectedMember) return;
    try {
      setSavingPlan(true);
      setPlanFeedback(null);
      const res = await adminService.updateMemberDiet(selectedMember._id, dietPlan);
      setDietPlan(res.dietPlan || []);
      setPlanFeedback({ type: 'success', text: 'Diet plan saved! Member sees this immediately.' });
      await fetchMembers();
    } catch (err) {
      setPlanFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save diet plan.' });
    } finally {
      setSavingPlan(false);
    }
  };

  // --- Workout Plan Editor Handlers ---
  const currentDayObj = workoutSchedule.find((d) => d.day === selectedWorkoutDay) || {
    day: selectedWorkoutDay,
    focus: 'Rest Day',
    exercises: [],
  };

  const handleDayFocusChange = (focusText) => {
    setWorkoutSchedule((prev) =>
      prev.map((d) => (d.day === selectedWorkoutDay ? { ...d, focus: focusText } : d))
    );
    setPlanFeedback(null);
  };

  const handleAddExercise = (e) => {
    e.preventDefault();
    if (!newExercise.name.trim()) return;
    setWorkoutSchedule((prev) =>
      prev.map((d) =>
        d.day === selectedWorkoutDay
          ? {
              ...d,
              exercises: [
                ...(d.exercises || []),
                {
                  name: newExercise.name.trim(),
                  sets: newExercise.sets.trim() || '3x10',
                  notes: newExercise.notes.trim(),
                },
              ],
            }
          : d
      )
    );
    setNewExercise({ name: '', sets: '4x10', notes: '' });
    setPlanFeedback(null);
  };

  const handleRemoveExercise = (idx) => {
    setWorkoutSchedule((prev) =>
      prev.map((d) =>
        d.day === selectedWorkoutDay
          ? { ...d, exercises: (d.exercises || []).filter((_, i) => i !== idx) }
          : d
      )
    );
    setPlanFeedback(null);
  };

  const handleSaveWorkout = async () => {
    if (!selectedMember) return;
    try {
      setSavingPlan(true);
      setPlanFeedback(null);
      const res = await adminService.updateMemberWorkout(selectedMember._id, workoutSchedule);
      setWorkoutSchedule(res.workoutSchedule || []);
      setPlanFeedback({ type: 'success', text: 'Weekly workout split saved for this member!' });
      await fetchMembers();
    } catch (err) {
      setPlanFeedback({ type: 'error', text: err.response?.data?.message || 'Failed to save workout plan.' });
    } finally {
      setSavingPlan(false);
    }
  };

  const TabBtn = ({ value, label, count }) => {
    const active = filter === value;
    return (
      <button
        type="button"
        onClick={() => setFilter(value)}
        className={`px-4 py-2 text-sm font-bold rounded-lg transition-all ${
          active
            ? 'bg-zinc-800 text-white shadow-sm'
            : 'text-zinc-500 hover:text-white hover:bg-zinc-900'
        }`}
      >
        {label}{' '}
        <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full ${active ? 'bg-zinc-950 text-white' : 'bg-zinc-800'}`}>
          {count}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* 1. CONTROLS BAR */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-zinc-900 border border-zinc-800 p-2 rounded-2xl">
        <div className="flex flex-wrap gap-1 p-1">
          <TabBtn value="All" label="All Members" count={counts.all} />
          <TabBtn value="Active" label="Active" count={counts.active} />
          <TabBtn value="Defaulters" label="Defaulters" count={counts.defaulters} />
          <TabBtn value="PT Clients" label="PT Clients" count={counts.ptClients} />
        </div>

        <div className="flex gap-2 w-full md:w-auto px-2">
          <div className="relative flex-1 md:w-64">
            <Search size={16} className="absolute left-3 top-2.5 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, ID..."
              className="w-full bg-zinc-950 border border-zinc-800 text-sm text-white rounded-xl pl-10 pr-4 py-2 focus:border-red-600 outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-red-900/20"
          >
            <UserPlus size={16} /> <span className="hidden md:inline">Add New</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* 2. ALL MEMBER CARDS GRID */}
      {loading ? (
        <div className="py-20 flex justify-center text-zinc-500">
          <Loader2 className="animate-spin" size={24} />
        </div>
      ) : members.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500 text-sm">
          No members found. Click <span className="text-white font-bold">Add New</span> to create a member.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {members.map((member) => {
            const danger =
              member.paymentStatus === 'Overdue' ||
              member.membershipStatus === 'overdue' ||
              member.membershipStatus === 'expired';
            const initials = (member.name || 'M')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={member._id}
                onClick={() => openMemberSidebar(member, 'info')}
                className="bg-zinc-900 border border-zinc-800 hover:border-red-600/60 rounded-2xl p-5 cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between group"
              >
                <div>
                  {/* Photo + Name */}
                  <div className="flex items-center gap-3.5 mb-4">
                    {member.photo ? (
                      <img
                        src={member.photo}
                        alt={member.name}
                        className="w-13 h-13 rounded-2xl object-cover border-2 border-zinc-700"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-zinc-800 to-zinc-950 border border-zinc-700 flex items-center justify-center text-base font-black text-white shrink-0">
                        {initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-white text-base truncate group-hover:text-red-400 transition-colors">
                        {member.name}
                      </h3>
                      <p className="text-[11px] text-zinc-500 font-mono truncate">
                        {member.memberCode || 'MEM'} {member.phone ? `• ${member.phone}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Plan & Payment Status */}
                  <div className="grid grid-cols-2 gap-2 mb-4 text-xs">
                    <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-2.5">
                      <p className="text-[10px] uppercase text-zinc-500 font-bold">Plan</p>
                      <p className="text-zinc-200 font-bold mt-0.5 truncate">{member.plan || 'None'}</p>
                    </div>
                    <div className="bg-zinc-950 border border-zinc-800/80 rounded-xl p-2.5">
                      <p className="text-[10px] uppercase text-zinc-500 font-bold">Payment</p>
                      <span
                        className={`inline-flex items-center gap-1 mt-0.5 text-[11px] font-bold ${
                          danger
                            ? 'text-red-400'
                            : member.paymentStatus === 'Pending'
                            ? 'text-yellow-400'
                            : 'text-green-400'
                        }`}
                      >
                        {danger && <AlertCircle size={11} />}
                        {member.paymentStatus || 'Paid'}
                      </span>
                    </div>
                  </div>

                  {/* Assigned Plan Pills */}
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400 mb-4">
                    <span className="inline-flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                      <Utensils size={11} className="text-red-500" /> {member.dietCount || 0} meals
                    </span>
                    <span className="inline-flex items-center gap-1 bg-zinc-950 border border-zinc-800 px-2.5 py-1 rounded-lg">
                      <Dumbbell size={11} className="text-blue-400" /> {member.workoutExerciseCount || 0} exercises
                    </span>
                  </div>
                </div>

                {/* Quick Diet / Workout Triggers */}
                <div className="pt-3 border-t border-zinc-800/70 flex gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openMemberSidebar(member, 'diet');
                    }}
                    className="flex-1 py-2 rounded-xl bg-zinc-950 hover:bg-red-600/20 border border-zinc-800 hover:border-red-600/40 text-xs font-bold text-zinc-300 hover:text-red-400 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Utensils size={13} /> Diet
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openMemberSidebar(member, 'workout');
                    }}
                    className="flex-1 py-2 rounded-xl bg-zinc-950 hover:bg-blue-600/20 border border-zinc-800 hover:border-blue-600/40 text-xs font-bold text-zinc-300 hover:text-blue-400 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Dumbbell size={13} /> Workout
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. MEMBER DETAIL + DIET / WORKOUT SLIDE-OUT SIDEBAR */}
      <AnimatePresence>
        {selectedMember && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              onClick={() => setSelectedMember(null)}
              className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="fixed top-0 right-0 z-50 h-[100dvh] w-full max-w-xl bg-zinc-950 border-l border-zinc-800 shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-6 pb-4 shrink-0 border-b border-zinc-800">
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-red-600/20 border border-red-600/40 text-red-400 flex items-center justify-center font-black text-lg uppercase">
                      {selectedMember.name?.charAt(0) || 'M'}
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-white leading-tight">{selectedMember.name}</h3>
                      <p className="text-xs text-zinc-500 font-mono">
                        {selectedMember.memberCode} • {selectedMember.plan} Plan
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedMember(null)}
                    className="p-2 rounded-full bg-zinc-900 text-zinc-400 hover:text-white"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Info / Diet / Workout Switcher Buttons */}
                <div className="grid grid-cols-3 gap-2 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('info');
                      setPlanFeedback(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      drawerTab === 'info' ? 'bg-zinc-800 text-white shadow' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <User size={14} /> Member Info
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('diet');
                      setPlanFeedback(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      drawerTab === 'diet' ? 'bg-red-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Utensils size={14} /> Diet Plan
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerTab('workout');
                      setPlanFeedback(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                      drawerTab === 'workout' ? 'bg-blue-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Dumbbell size={14} /> Workout Plan
                  </button>
                </div>
              </div>

              {/* Drawer Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y p-6 space-y-5">
                {planFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                      planFeedback.type === 'success'
                        ? 'bg-green-900/20 border-green-500/40 text-green-400'
                        : 'bg-red-900/20 border-red-500/40 text-red-400'
                    }`}
                  >
                    {planFeedback.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                    <span>{planFeedback.text}</span>
                  </div>
                )}

                {planLoading ? (
                  <div className="py-16 flex justify-center text-zinc-500">
                    <Loader2 className="animate-spin" />
                  </div>
                ) : drawerTab === 'info' ? (
                  /* --- TAB 1: MEMBER INFO --- */
                  <div className="space-y-5">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3 text-sm">
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500 flex items-center gap-2"><Phone size={14} /> Phone</span>
                        <span className="text-white font-medium">{selectedMember.phone || 'Not provided'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500 flex items-center gap-2"><Mail size={14} /> Email</span>
                        <span className="text-white font-medium">{selectedMember.email || 'Not provided'}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500 flex items-center gap-2"><Calendar size={14} /> Expiry Date</span>
                        <span className="text-white font-medium">{formatDate(selectedMember.endDate)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Last Visit</span>
                        <span className="text-white font-medium">{formatDate(selectedMember.lastVisit)}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-zinc-500">Payment Status</span>
                        <span
                          className={`font-bold text-xs px-2.5 py-1 rounded-full border ${
                            selectedMember.paymentStatus === 'Paid'
                              ? 'bg-green-500/15 text-green-400 border-green-500/30'
                              : 'bg-red-500/15 text-red-400 border-red-500/30'
                          }`}
                        >
                          {selectedMember.paymentStatus}
                        </span>
                      </div>
                    </div>

                    {/* Quick Jump Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setDrawerTab('diet')}
                        className="p-4 rounded-2xl bg-red-600/10 border border-red-600/30 hover:bg-red-600/20 text-left transition-colors"
                      >
                        <Utensils className="text-red-500 mb-2" size={20} />
                        <p className="text-sm font-bold text-white">Manage Diet</p>
                        <p className="text-xs text-zinc-400">{dietPlan.length} daily meal(s) set</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDrawerTab('workout')}
                        className="p-4 rounded-2xl bg-blue-600/10 border border-blue-600/30 hover:bg-blue-600/20 text-left transition-colors"
                      >
                        <Dumbbell className="text-blue-400 mb-2" size={20} />
                        <p className="text-sm font-bold text-white">Manage Workout</p>
                        <p className="text-xs text-zinc-400">7-day split schedule</p>
                      </button>
                    </div>

                    {/* Admin Member Actions */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(selectedMember)}
                        className="w-full py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-red-600/20 border border-zinc-800 hover:border-red-600/40 text-xs font-bold text-zinc-400 hover:text-red-400 flex items-center justify-center gap-1.5"
                      >
                        <Trash2 size={14} /> Delete Member
                      </button>
                    </div>
                  </div>
                ) : drawerTab === 'diet' ? (
                  /* --- TAB 2: ADMIN DIET EDITOR --- */
                  <div className="space-y-5">
                    <form onSubmit={handleAddDietRow} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Add Meal to Member&apos;s Daily Diet</p>
                      <div className="grid grid-cols-2 gap-2.5">
                        <select
                          value={newMeal.mealTime}
                          onChange={(e) => setNewMeal({ ...newMeal, mealTime: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white"
                        >
                          <option value="Early Morning">Early Morning</option>
                          <option value="Breakfast">Breakfast</option>
                          <option value="Mid-Morning">Mid-Morning</option>
                          <option value="Lunch">Lunch</option>
                          <option value="Pre-Workout">Pre-Workout</option>
                          <option value="Post-Workout">Post-Workout</option>
                          <option value="Dinner">Dinner</option>
                          <option value="Before Bed">Before Bed</option>
                        </select>
                        <input
                          type="text"
                          placeholder="Time (e.g. 8:00 AM)"
                          value={newMeal.time}
                          onChange={(e) => setNewMeal({ ...newMeal, time: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-red-600 outline-none"
                        />
                      </div>

                      <input
                        type="text"
                        required
                        placeholder="Meal details (e.g. 60g Oats + 4 Egg Whites + 1 Banana)"
                        value={newMeal.title}
                        onChange={(e) => setNewMeal({ ...newMeal, title: e.target.value })}
                        className="w-full bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-red-600 outline-none"
                      />

                      <div className="grid grid-cols-4 gap-2">
                        <input
                          type="number"
                          min="0"
                          placeholder="Kcal"
                          value={newMeal.calories}
                          onChange={(e) => setNewMeal({ ...newMeal, calories: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Prot (g)"
                          value={newMeal.protein}
                          onChange={(e) => setNewMeal({ ...newMeal, protein: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Carbs (g)"
                          value={newMeal.carbs}
                          onChange={(e) => setNewMeal({ ...newMeal, carbs: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min="0"
                          placeholder="Fats (g)"
                          value={newMeal.fats}
                          onChange={(e) => setNewMeal({ ...newMeal, fats: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-white"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Plus size={14} /> Add Meal to List
                      </button>
                    </form>

                    {/* Current Diet List */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                        Assigned Diet Items ({dietPlan.length})
                      </p>
                      {dietPlan.length === 0 ? (
                        <p className="text-xs text-zinc-500 italic py-4 text-center bg-zinc-900/50 rounded-xl border border-zinc-800">
                          No meals added yet. Add meals above and click Save Diet Plan.
                        </p>
                      ) : (
                        dietPlan.map((item, idx) => (
                          <div
                            key={item._id || idx}
                            className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-red-600/20 text-red-400">
                                  {item.mealTime}
                                </span>
                                {item.time && <span className="text-[10px] text-zinc-500 font-mono">{item.time}</span>}
                              </div>
                              <p className="text-sm font-bold text-white">{item.title}</p>
                              <p className="text-[11px] text-zinc-500 font-mono mt-1">
                                {item.calories || 0} kcal • {item.protein || 0}g P • {item.carbs || 0}g C • {item.fats || 0}g F
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveDietRow(idx)}
                              className="text-zinc-600 hover:text-red-500 p-1"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={savingPlan}
                      onClick={handleSaveDiet}
                      className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {savingPlan ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {savingPlan ? 'Saving Diet...' : 'Save Diet Plan'}
                    </button>
                  </div>
                ) : (
                  /* --- TAB 3: ADMIN DAY-WISE WORKOUT EDITOR --- */
                  <div className="space-y-5">
                    {/* Day Selector */}
                    <div className="flex gap-1.5 overflow-x-auto pb-1">
                      {WEEK_DAYS.map((day) => {
                        const dObj = workoutSchedule.find((w) => w.day === day);
                        const active = selectedWorkoutDay === day;
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => setSelectedWorkoutDay(day)}
                            className={`shrink-0 px-3 py-2 rounded-xl border text-left transition-all ${
                              active
                                ? 'bg-blue-600 border-blue-500 text-white'
                                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <div className="text-[11px] font-black uppercase">{day.slice(0, 3)}</div>
                            <div className={`text-[9px] truncate max-w-[64px] ${active ? 'text-white/80' : 'text-zinc-500'}`}>
                              {dObj?.focus || 'Rest'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Day Focus Name (e.g. Leg Day, Back Day) */}
                    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-2">
                      <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
                        {selectedWorkoutDay} Focus (e.g. Leg Day, Back Day, Push Day, Rest Day)
                      </label>
                      <input
                        type="text"
                        value={currentDayObj.focus || ''}
                        onChange={(e) => handleDayFocusChange(e.target.value)}
                        placeholder="e.g. Leg Day"
                        className="w-full bg-black border border-zinc-800 rounded-lg px-3 py-2.5 text-sm font-bold text-white focus:border-blue-500 outline-none"
                      />
                    </div>

                    {/* Add Exercise Form */}
                    <form onSubmit={handleAddExercise} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                        Add Exercise to {selectedWorkoutDay}
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          required
                          placeholder="Exercise (e.g. Barbell Squat)"
                          value={newExercise.name}
                          onChange={(e) => setNewExercise({ ...newExercise, name: e.target.value })}
                          className="col-span-2 bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                        />
                        <input
                          type="text"
                          placeholder="Sets (4x10)"
                          value={newExercise.sets}
                          onChange={(e) => setNewExercise({ ...newExercise, sets: e.target.value })}
                          className="bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Notes (optional, e.g. 90s rest)"
                        value={newExercise.notes}
                        onChange={(e) => setNewExercise({ ...newExercise, notes: e.target.value })}
                        className="w-full bg-black border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-blue-500 outline-none"
                      />
                      <button
                        type="submit"
                        className="w-full py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Plus size={14} /> Add Exercise
                      </button>
                    </form>

                    {/* Exercise List for Selected Day */}
                    <div className="space-y-2">
                      <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                        {selectedWorkoutDay} Exercises ({currentDayObj.exercises?.length || 0})
                      </p>
                      {(currentDayObj.exercises || []).length === 0 ? (
                        <p className="text-xs text-zinc-500 italic py-4 text-center bg-zinc-900/50 rounded-xl border border-zinc-800">
                          No exercises for {selectedWorkoutDay} yet.
                        </p>
                      ) : (
                        currentDayObj.exercises.map((ex, idx) => (
                          <div
                            key={ex._id || idx}
                            className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-bold text-white">{ex.name}</p>
                              <p className="text-[11px] text-zinc-500 font-mono">
                                {ex.sets} {ex.notes ? `• ${ex.notes}` : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveExercise(idx)}
                              className="text-zinc-600 hover:text-red-500 p-1"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={savingPlan}
                      onClick={handleSaveWorkout}
                      className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {savingPlan ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                      {savingPlan ? 'Saving Workout Split...' : 'Save Weekly Workout Plan'}
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ADD MEMBER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-white"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-white mb-6">Add New Member</h2>

            <form onSubmit={handleCreateMember} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Phone</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Plan</label>
                  <select
                    value={formData.plan}
                    onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Silver">Silver (₹2,999/mo)</option>
                    <option value="Gold">Gold (₹4,999/mo)</option>
                    <option value="Platinum">Platinum (₹7,999/mo)</option>
                    <option value="Personal Training">Personal Training</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Duration (Months)</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={formData.durationMonths}
                    onChange={(e) => setFormData({ ...formData, durationMonths: Number(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Payment Status</label>
                  <select
                    value={formData.paymentStatus}
                    onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Paid">Paid</option>
                    <option value="Pending">Pending</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="netbanking">Net Banking</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Creating Member...' : 'Create Member'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MembersView;
