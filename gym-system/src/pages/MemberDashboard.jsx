import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  QrCode,
  Utensils,
  Dumbbell,
  BarChart3,
  Calendar,
  CreditCard,
  User,
  CheckCircle2,
  Circle,
  Flame,
} from 'lucide-react';
import toast from 'react-hot-toast';
import DashboardLayout from '../components/layout/DashboardLayout';
import AnimatedCounter from '../components/ui/Animatedcounter'
import { SkeletonCard } from '../components/ui/skeleton'
import fitnessService from '../services/fitnessService';
import paymentService from '../services/paymentService';
import userService from '../services/userService';
import useAuth from '../hooks/useAuth';

const NAV = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'plan', label: 'Diet & Workout', icon: Dumbbell },
  { id: 'attendance', label: 'Attendance & QR', icon: QrCode },
  { id: 'report', label: 'Progress Report', icon: BarChart3 },
  { id: 'classes', label: 'Group Classes', icon: Calendar },
  { id: 'payments', label: 'Billing & Plan', icon: CreditCard },
  { id: 'profile', label: 'Profile Settings', icon: User },
];

const todayIso = () => new Date().toISOString().slice(0, 10);

const MemberDashboard = () => {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState(null);
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [planData, setPlanData] = useState({ dietPlan: [], workoutSchedule: [], completedDietIds: [], completedExerciseIds: [] });
  const [attendance, setAttendance] = useState({ checkedInToday: false, currentStreak: 0, checkInsThisMonth: 0, logs: [] });
  const [qrInput, setQrInput] = useState('IRONPULSE:COUNTER:MAIN');
  const [reportPeriod, setReportPeriod] = useState('weekly');
  const [report, setReport] = useState(null);
  const [classes, setClasses] = useState([]);
  const [payments, setPayments] = useState([]);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    age: user?.profile?.age || '',
    height: user?.profile?.height || '',
    weight: user?.profile?.weight || '',
    goal: user?.profile?.goal || 'General Fitness',
    phone: user?.profile?.phone || '',
  });

  const loadPlan = useCallback(async (date) => {
    try {
      const res = await fitnessService.getAssignedPlan(date);
      setPlanData(res);
    } catch {
      toast.error('Could not load plan');
    }
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, att, cls, pays] = await Promise.all([
        fitnessService.getMemberStats(),
        fitnessService.getMyAttendance(),
        fitnessService.getClasses(),
        paymentService.getMyPayments(),
      ]);
      setStats(s);
      setAttendance(att);
      setClasses(cls);
      setPayments(pays.payments || []);
    } catch {
      toast.error('Failed to sync dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadPlan(selectedDate);
  }, [selectedDate, loadPlan]);

  useEffect(() => {
    if (tab === 'report') {
      fitnessService.getMemberReport(reportPeriod).then(setReport).catch(() => {});
    }
  }, [tab, reportPeriod]);

  const handleScanQr = async (e) => {
    e.preventDefault();
    try {
      const res = await fitnessService.scanCounterQr(qrInput);
      toast.success(res.message);
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed');
    }
  };

  const handleToggleDiet = async (dietItemId) => {
    try {
      const res = await fitnessService.toggleDietItem(selectedDate, dietItemId);
      setPlanData((prev) => ({ ...prev, completedDietIds: res.completedDietIds }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update meal');
    }
  };

  const handleToggleExercise = async (exerciseId) => {
    try {
      const res = await fitnessService.toggleWorkoutExercise(selectedDate, exerciseId);
      setPlanData((prev) => ({ ...prev, completedExerciseIds: res.completedExerciseIds }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update exercise');
    }
  };

  const handleBookClass = async (cls) => {
    try {
      const updated = cls.isBooked
        ? await fitnessService.cancelClassBooking(cls._id)
        : await fitnessService.bookClass(cls._id);
      setClasses((prev) => prev.map((c) => (c._id === cls._id ? updated : c)));
      toast.success(cls.isBooked ? 'Booking cancelled' : 'Spot reserved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const res = await userService.updateProfile({
        name: profileForm.name,
        profile: {
          age: profileForm.age,
          height: profileForm.height,
          weight: profileForm.weight,
          goal: profileForm.goal,
          phone: profileForm.phone,
        },
      });
      setUser(res.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const daysLeft = user?.subscription?.endDate
    ? Math.max(0, Math.ceil((new Date(user.subscription.endDate) - new Date()) / (1000 * 60 * 60 * 24)))
    : 0;

  const daySchedule =
    planData.workoutSchedule?.find((d) => d.day === planData.dayName) || { focus: 'Rest Day', exercises: [] };

  return (
    <DashboardLayout
      title="Member Performance Hub"
      subtitle={`Welcome back, ${user?.name || 'Athlete'}`}
      navItems={NAV}
      activeTab={tab}
      setActiveTab={setTab}
    >
      {tab === 'overview' && (
        <div className="space-y-6">
          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Active Plan</p>
                <p className="text-2xl font-black text-white mt-1">{user?.plan || 'No Active Plan'}</p>
                <p className="text-xs text-[#D5F34B] mt-1">
                  {user?.subscription?.status === 'active' ? `${daysLeft} days remaining` : 'Subscribe to unlock'}
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Current Streak</p>
                <p className="text-2xl font-black text-white mt-1 flex items-center gap-2">
                  <AnimatedCounter target={attendance.currentStreak || 0} suffix=" days" />
                  <Flame className="w-5 h-5 text-[#D5F34B]" />
                </p>
                <p className="text-xs text-slate-400 mt-1">{attendance.checkInsThisMonth} check-ins this month</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Today’s Focus</p>
                <p className="text-xl font-bold text-white mt-1">{stats?.todayFocus || 'Rest Day'}</p>
                <p className="text-xs text-[#D5F34B] mt-1">
                  {stats?.completedWorkouts || 0}/{stats?.totalWorkouts || 0} exercises done
                </p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Calories Logged Today</p>
                <p className="text-2xl font-black text-white mt-1">
                  <AnimatedCounter target={stats?.caloriesToday || 0} />
                  <span className="text-xs font-normal text-slate-400"> / {stats?.caloriesTarget || 2400} kcal</span>
                </p>
              </div>
            </div>
          )}

          {/* Quick Counter Check-In Banner */}
          <div className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">Reception Counter Check-In</h2>
              <p className="text-xs text-slate-400 mt-1">
                {attendance.checkedInToday
                  ? 'You have already checked in today. Keep pushing!'
                  : 'Scan or enter the counter QR code to log today’s visit.'}
              </p>
            </div>
            {!attendance.checkedInToday && (
              <button
                onClick={() => setTab('attendance')}
                className="px-5 py-2.5 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-xs font-bold text-black transition-colors"
              >
                Mark Attendance
              </button>
            )}
          </div>
        </div>
      )}

      {tab === 'plan' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">Assigned Diet & Workout ({planData.dayName})</h2>
              <p className="text-xs text-slate-400">Tick completed meals & exercises for any date up to today.</p>
            </div>
            <input
              type="date"
              max={todayIso()}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Diet */}
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#D5F34B] font-bold text-sm">
                <Utensils className="w-4 h-4" /> Diet Plan
              </div>
              {planData.dietPlan.length === 0 ? (
                <p className="text-sm text-slate-400 py-6">No diet plan assigned by your coach yet.</p>
              ) : (
                planData.dietPlan.map((item) => {
                  const done = planData.completedDietIds.includes(String(item._id));
                  return (
                    <button
                      key={item._id}
                      onClick={() => handleToggleDiet(item._id)}
                      className={`w-full text-left p-4 rounded-xl border flex items-start gap-3 transition ${
                        done ? 'bg-[#D5F34B]/10 border-[#D5F34B]/40' : 'bg-white/5 border-white/10 hover:border-white/20'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#D5F34B] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1">
                        <div className="flex justify-between">
                          <span className="text-xs font-bold text-[#D5F34B]">{item.mealTime} · {item.time}</span>
                          <span className="text-xs text-slate-400">{item.calories} kcal · {item.protein}g P</span>
                        </div>
                        <p className={`text-sm font-semibold mt-0.5 ${done ? 'line-through text-slate-400' : 'text-white'}`}>
                          {item.title}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Workout */}
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#D5F34B] font-bold text-sm">
                  <Dumbbell className="w-4 h-4" /> {daySchedule.focus}
                </span>
              </div>
              {(daySchedule.exercises || []).length === 0 ? (
                <p className="text-sm text-slate-400 py-6">Rest day or no exercises assigned for {planData.dayName}.</p>
              ) : (
                daySchedule.exercises.map((ex) => {
                  const done = planData.completedExerciseIds.includes(String(ex._id));
                  return (
                    <button
                      key={ex._id}
                      onClick={() => handleToggleExercise(ex._id)}
                      className={`w-full text-left p-4 rounded-xl border flex items-center justify-between transition ${
                        done ? 'bg-[#D5F34B]/10 border-[#D5F34B]/40' : 'bg-white/5 border-white/10 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {done ? (
                          <CheckCircle2 className="w-5 h-5 text-[#D5F34B]" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-500" />
                        )}
                        <div>
                          <p className={`text-sm font-semibold ${done ? 'line-through text-slate-400' : 'text-white'}`}>
                            {ex.name}
                          </p>
                          {ex.notes && <p className="text-xs text-slate-400">{ex.notes}</p>}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-white/10 text-xs font-bold text-white">{ex.sets}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <form onSubmit={handleScanQr} className="glass-card rounded-2xl p-6 space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <QrCode className="w-5 h-5 text-[#D5F34B]" /> Scan Counter QR Code
            </h2>
            <p className="text-xs text-slate-400">Enter or scan the reception code (default: IRONPULSE:COUNTER:MAIN)</p>
            <input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <button
              disabled={attendance.checkedInToday}
              className="w-full py-3 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-sm font-bold text-black transition-colors disabled:opacity-50"
            >
              {attendance.checkedInToday ? 'Already Checked In Today' : 'Confirm Check-In'}
            </button>
          </form>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Recent Attendance History</h3>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {(attendance.logs || []).map((log) => (
                <div key={log._id} className="flex justify-between items-center p-3 rounded-xl bg-white/5 text-xs">
                  <span className="font-semibold text-white">{log.dateKey}</span>
                  <span className="text-slate-400">
                    {new Date(log.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#D5F34B]/15 text-[#D5F34B] uppercase">{log.method}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'report' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">Adherence Summary Report</h2>
            <div className="flex gap-2">
              {['weekly', 'monthly'].map((p) => (
                <button
                  key={p}
                  onClick={() => setReportPeriod(p)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-colors ${
                    reportPeriod === p ? 'bg-[#D5F34B] text-black' : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {report && (
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Attendance Rate</p>
                <p className="text-3xl font-black text-white mt-1">{report.summary.attendanceRate}%</p>
                <p className="text-xs text-slate-400 mt-1">{report.summary.daysPresent} present days</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Diet Adherence</p>
                <p className="text-3xl font-black text-white mt-1">{report.summary.dietAdherenceRate}%</p>
                <p className="text-xs text-slate-400 mt-1">Avg {report.summary.avgCaloriesPerDay} kcal/day</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <p className="text-xs text-slate-400">Workout Adherence</p>
                <p className="text-3xl font-black text-white mt-1">{report.summary.workoutAdherenceRate}%</p>
                <p className="text-xs text-slate-400 mt-1">{report.summary.workoutsCompleted} exercises done</p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'classes' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {classes.map((cls) => (
            <div key={cls._id} className="glass-card rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-[#D5F34B]">{cls.category}</span>
                <h3 className="text-lg font-bold text-white mt-1">{cls.title}</h3>
                <p className="text-xs text-slate-400">Instructor: {cls.instructor}</p>
                <p className="text-xs text-slate-300 mt-2">
                  {new Date(cls.scheduleTime).toLocaleString('en-IN')} · {cls.spotsLeft} spots left
                </p>
              </div>
              <button
                onClick={() => handleBookClass(cls)}
                className={`mt-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  cls.isBooked ? 'bg-[#D5F34B]/15 text-[#D5F34B] border border-[#D5F34B]/40' : 'bg-[#D5F34B] hover:bg-[#C6E63B] text-black'
                }`}
              >
                {cls.isBooked ? 'Booked (Cancel)' : 'Book Class'}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Current Subscription</p>
              <h2 className="text-2xl font-black text-white">{user?.plan || 'None'}</h2>
            </div>
            <Link
              to="/plans"
              className="px-5 py-2.5 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-xs font-bold text-black transition-colors"
            >
              Upgrade / Renew Plan
            </Link>
          </div>
          <div className="glass-card rounded-2xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th className="p-4">Invoice</th>
                  <th className="p-4">Plan</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Method</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="p-4 font-mono text-white">{p.invoiceId}</td>
                    <td className="p-4 text-slate-200">{p.plan}</td>
                    <td className="p-4 font-bold text-[#D5F34B]">₹{p.amount}</td>
                    <td className="p-4 uppercase text-slate-300">{p.method}</td>
                    <td className="p-4 text-slate-400">{new Date(p.createdAt).toLocaleDateString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="glass-card rounded-2xl p-6 max-w-xl space-y-4">
          <h2 className="text-lg font-bold text-white">Fitness Profile & Metrics</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              placeholder="Full Name"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <input
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              placeholder="Phone"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <input
              type="number"
              value={profileForm.age}
              onChange={(e) => setProfileForm({ ...profileForm, age: e.target.value })}
              placeholder="Age"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <input
              type="number"
              value={profileForm.height}
              onChange={(e) => setProfileForm({ ...profileForm, height: e.target.value })}
              placeholder="Height (cm)"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <input
              type="number"
              value={profileForm.weight}
              onChange={(e) => setProfileForm({ ...profileForm, weight: e.target.value })}
              placeholder="Weight (kg)"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
            <input
              value={profileForm.goal}
              onChange={(e) => setProfileForm({ ...profileForm, goal: e.target.value })}
              placeholder="Fitness Goal"
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-sm text-white focus:border-[#D5F34B] outline-none"
            />
          </div>
          <button className="px-6 py-3 rounded-xl bg-[#D5F34B] hover:bg-[#C6E63B] text-sm font-bold text-black transition-colors">
            Save Profile
          </button>
        </form>
      )}
    </DashboardLayout>
  );
};

export default MemberDashboard;
