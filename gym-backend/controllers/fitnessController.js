const WorkoutLog = require('../models/WorkoutLog');
const MealLog = require('../models/MealLog');
const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const MemberPlan = require('../models/MemberPlan');
const { DEFAULT_WORKOUT_SCHEDULE } = require('../models/MemberPlan');
const DailyProgress = require('../models/DailyProgress');

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const toDateKey = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDayNameFromKey = (dateKey) => {
  const d = new Date(`${dateKey}T00:00:00`);
  return DAY_NAMES[d.getDay()];
};

const findPlanForUser = async (user) => {
  const member = await Member.findOne({
    $or: [
      { user: user._id },
      ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
    ],
  }).select('_id');

  const planDoc = await MemberPlan.findOne({
    $or: [
      { user: user._id },
      ...(member ? [{ member: member._id }] : []),
    ],
  }).lean();

  const workoutSchedule =
    planDoc?.workoutSchedule && planDoc.workoutSchedule.length > 0
      ? planDoc.workoutSchedule
      : DEFAULT_WORKOUT_SCHEDULE.map((d) => ({ ...d, exercises: [] }));

  return {
    member,
    dietPlan: planDoc?.dietPlan || [],
    workoutSchedule,
    updatedAt: planDoc?.updatedAt || null,
  };
};

// =========================================================================
// ADMIN-ASSIGNED MEMBER PLAN + DATE-WISE PROGRESS TICKS
// =========================================================================

// @desc    Get logged-in member's admin-assigned Diet & Workout plan + ticks for a date
// @route   GET /api/v1/fitness/plan?date=YYYY-MM-DD
// @access  Private
const getAssignedPlan = async (req, res) => {
  try {
    const todayKey = toDateKey(new Date());
    const requestedDate =
      req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : todayKey;
    const dateKey = requestedDate > todayKey ? todayKey : requestedDate;

    const [{ dietPlan, workoutSchedule, updatedAt }, progress] = await Promise.all([
      findPlanForUser(req.user),
      DailyProgress.findOne({ user: req.user._id, dateKey }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      dateKey,
      dayName: getDayNameFromKey(dateKey),
      dietPlan,
      workoutSchedule,
      completedDietIds: progress?.completedDietIds || [],
      completedExerciseIds: progress?.completedExerciseIds || [],
      planUpdatedAt: updatedAt,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Tick / untick a diet item for a specific date (Member only ticks; cannot modify diet)
// @route   PUT /api/v1/fitness/diet/toggle
// @access  Private
const toggleDietItem = async (req, res) => {
  try {
    const todayKey = toDateKey(new Date());
    const dateKey =
      req.body.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateKey)
        ? req.body.dateKey
        : todayKey;

    if (dateKey > todayKey) {
      return res.status(400).json({ message: 'Cannot tick diet items for upcoming dates.' });
    }

    const dietItemId = String(req.body.dietItemId || '').trim();
    if (!dietItemId) {
      return res.status(400).json({ message: 'dietItemId is required.' });
    }

    let progress = await DailyProgress.findOne({ user: req.user._id, dateKey });
    if (!progress) {
      progress = await DailyProgress.create({
        user: req.user._id,
        dateKey,
        completedDietIds: [dietItemId],
        completedExerciseIds: [],
      });
    } else {
      const exists = progress.completedDietIds.includes(dietItemId);
      if (exists) {
        progress.completedDietIds = progress.completedDietIds.filter((id) => id !== dietItemId);
      } else {
        progress.completedDietIds.push(dietItemId);
      }
      await progress.save();
    }

    return res.status(200).json({
      success: true,
      dateKey,
      completedDietIds: progress.completedDietIds,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Tick / untick a workout exercise for a specific date
// @route   PUT /api/v1/fitness/workout/toggle
// @access  Private
const toggleWorkoutExercise = async (req, res) => {
  try {
    const todayKey = toDateKey(new Date());
    const dateKey =
      req.body.dateKey && /^\d{4}-\d{2}-\d{2}$/.test(req.body.dateKey)
        ? req.body.dateKey
        : todayKey;

    if (dateKey > todayKey) {
      return res.status(400).json({ message: 'Cannot tick exercises for upcoming dates.' });
    }

    const exerciseId = String(req.body.exerciseId || '').trim();
    if (!exerciseId) {
      return res.status(400).json({ message: 'exerciseId is required.' });
    }

    let progress = await DailyProgress.findOne({ user: req.user._id, dateKey });
    if (!progress) {
      progress = await DailyProgress.create({
        user: req.user._id,
        dateKey,
        completedDietIds: [],
        completedExerciseIds: [exerciseId],
      });
    } else {
      const exists = progress.completedExerciseIds.includes(exerciseId);
      if (exists) {
        progress.completedExerciseIds = progress.completedExerciseIds.filter((id) => id !== exerciseId);
      } else {
        progress.completedExerciseIds.push(exerciseId);
      }
      await progress.save();
    }

    return res.status(200).json({
      success: true,
      dateKey,
      completedExerciseIds: progress.completedExerciseIds,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// =========================================================================
// WEEKLY & MONTHLY SUMMARIZE REPORT
// =========================================================================

// @desc    Get full member summarize report (weekly or monthly)
// @route   GET /api/v1/fitness/report?period=weekly|monthly
// @access  Private
const getMemberReport = async (req, res) => {
  try {
    const period = req.query.period === 'monthly' ? 'monthly' : 'weekly';
    const today = new Date();
    const todayKey = toDateKey(today);

    // Build list of dateKeys in period (up to today)
    const dateKeys = [];
    if (period === 'weekly') {
      for (let i = 6; i >= 0; i -= 1) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        dateKeys.push(toDateKey(d));
      }
    } else {
      // Monthly: 1st of current month through today
      const year = today.getFullYear();
      const month = today.getMonth();
      const currentDay = today.getDate();
      for (let day = 1; day <= currentDay; day += 1) {
        dateKeys.push(toDateKey(new Date(year, month, day)));
      }
    }

    const { member, dietPlan, workoutSchedule } = await findPlanForUser(req.user);

    const ownerAttFilter = member
      ? { $or: [{ user: req.user._id }, { member: member._id }] }
      : { user: req.user._id };

    const [attendanceLogs, progressLogs] = await Promise.all([
      Attendance.find({ ...ownerAttFilter, dateKey: { $in: dateKeys } }).lean(),
      DailyProgress.find({ user: req.user._id, dateKey: { $in: dateKeys } }).lean(),
    ]);

    const attByDay = new Map();
    attendanceLogs.forEach((a) => {
      if (a.dateKey) attByDay.set(a.dateKey, a);
    });

    const progByDay = new Map();
    progressLogs.forEach((p) => {
      progByDay.set(p.dateKey, p);
    });

    const dietById = new Map(dietPlan.map((item) => [String(item._id), item]));
    const scheduleByDayName = new Map(workoutSchedule.map((d) => [d.day, d]));

    let daysPresent = 0;
    let totalDietExpected = 0;
    let totalDietCompleted = 0;
    let totalCaloriesConsumed = 0;
    let totalProteinConsumed = 0;
    let totalWorkoutsExpected = 0;
    let totalWorkoutsCompleted = 0;
    let activeWorkoutDays = 0;

    const dailyBreakdown = dateKeys.map((dk) => {
      const dayName = getDayNameFromKey(dk);
      const att = attByDay.get(dk);
      const prog = progByDay.get(dk);

      const isPresent = Boolean(att);
      if (isPresent) daysPresent += 1;

      const dietTotal = dietPlan.length;
      const validDietDoneIds = (prog?.completedDietIds || []).filter((id) => dietById.has(String(id)));
      const dietDone = validDietDoneIds.length;

      totalDietExpected += dietTotal;
      totalDietCompleted += dietDone;

      validDietDoneIds.forEach((id) => {
        const item = dietById.get(String(id));
        if (item) {
          totalCaloriesConsumed += item.calories || 0;
          totalProteinConsumed += item.protein || 0;
        }
      });

      const daySchedule = scheduleByDayName.get(dayName) || { focus: 'Rest Day', exercises: [] };
      const exIdSet = new Set((daySchedule.exercises || []).map((e) => String(e._id)));
      const workoutTotal = exIdSet.size;
      const workoutDone = (prog?.completedExerciseIds || []).filter((id) => exIdSet.has(String(id))).length;

      totalWorkoutsExpected += workoutTotal;
      totalWorkoutsCompleted += workoutDone;
      if (workoutDone > 0) activeWorkoutDays += 1;

      return {
        dateKey: dk,
        dayName,
        isPresent,
        checkInTime: att?.checkInTime || null,
        dietDone,
        dietTotal,
        workoutFocus: daySchedule.focus || 'Rest Day',
        workoutDone,
        workoutTotal,
      };
    });

    const totalDays = dateKeys.length;
    const attendanceRate = totalDays > 0 ? Math.round((daysPresent / totalDays) * 100) : 0;
    const dietAdherenceRate = totalDietExpected > 0 ? Math.round((totalDietCompleted / totalDietExpected) * 100) : 0;
    const workoutAdherenceRate =
      totalWorkoutsExpected > 0 ? Math.round((totalWorkoutsCompleted / totalWorkoutsExpected) * 100) : 0;

    const avgCaloriesPerDay = totalDays > 0 ? Math.round(totalCaloriesConsumed / totalDays) : 0;
    const avgProteinPerDay = totalDays > 0 ? Math.round(totalProteinConsumed / totalDays) : 0;

    const height = Number(req.user?.profile?.height || 0);
    const weight = Number(req.user?.profile?.weight || 0);
    const bmi = height > 0 && weight > 0 ? Number((weight / ((height / 100) ** 2)).toFixed(1)) : null;

    return res.status(200).json({
      success: true,
      period,
      range: {
        start: dateKeys[0],
        end: todayKey,
        totalDays,
      },
      summary: {
        daysPresent,
        daysAbsent: totalDays - daysPresent,
        attendanceRate,
        dietCompleted: totalDietCompleted,
        dietExpected: totalDietExpected,
        dietAdherenceRate,
        avgCaloriesPerDay,
        avgProteinPerDay,
        workoutsCompleted: totalWorkoutsCompleted,
        workoutsExpected: totalWorkoutsExpected,
        workoutAdherenceRate,
        activeWorkoutDays,
      },
      profile: {
        name: req.user.name,
        plan: req.user.subscription?.plan || req.user.membershipPlan || 'None',
        status: req.user.subscription?.status || 'inactive',
        endDate: req.user.subscription?.endDate || null,
        weight: weight || null,
        height: height || null,
        bmi,
        goal: req.user.profile?.goal || 'General Fitness',
      },
      dailyBreakdown: dailyBreakdown.reverse(), // newest first for readability
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// =========================================================================
// LEGACY / QUICK SUMMARY STATS
// =========================================================================
const getMemberStats = async (req, res) => {
  try {
    const todayKey = toDateKey(new Date());
    const startOfMonthKey = `${todayKey.slice(0, 7)}-01`;

    const [{ member, dietPlan, workoutSchedule }, todayProgress] = await Promise.all([
      findPlanForUser(req.user),
      DailyProgress.findOne({ user: req.user._id, dateKey: todayKey }).lean(),
    ]);

    const ownerAttFilter = member
      ? { $or: [{ user: req.user._id }, { member: member._id }] }
      : { user: req.user._id };

    const checkInsThisMonth = await Attendance.countDocuments({
      ...ownerAttFilter,
      dateKey: { $gte: startOfMonthKey },
    });

    const dietById = new Map(dietPlan.map((d) => [String(d._id), d]));
    const caloriesTarget = dietPlan.reduce((sum, d) => sum + (d.calories || 0), 0) || 2400;
    const caloriesToday = (todayProgress?.completedDietIds || []).reduce(
      (sum, id) => sum + (dietById.get(String(id))?.calories || 0),
      0
    );

    const todayName = getDayNameFromKey(todayKey);
    const todayWorkout = workoutSchedule.find((d) => d.day === todayName);
    const validExIds = new Set((todayWorkout?.exercises || []).map((e) => String(e._id)));
    const completedWorkouts = (todayProgress?.completedExerciseIds || []).filter((id) =>
      validExIds.has(String(id))
    ).length;

    return res.status(200).json({
      success: true,
      stats: {
        checkInsThisMonth,
        completedWorkouts,
        totalWorkouts: validExIds.size,
        todayFocus: todayWorkout?.focus || 'Rest Day',
        caloriesToday,
        caloriesTarget,
        weight: req.user?.profile?.weight || null,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// Keep legacy workout/meal handlers exported cleanly for backwards compatibility
const getWorkouts = async (req, res) => {
  const workouts = await WorkoutLog.find({ user: req.user._id }).sort({ createdAt: 1 });
  return res.status(200).json({ success: true, workouts });
};
const addWorkout = async (req, res) => {
  const workout = await WorkoutLog.create({ user: req.user._id, ...req.body });
  return res.status(201).json({ success: true, workout });
};
const toggleWorkout = async (req, res) => {
  const w = await WorkoutLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!w) return res.status(404).json({ message: 'Not found' });
  w.completed = !w.completed;
  await w.save();
  return res.status(200).json({ success: true, workout: w });
};
const deleteWorkout = async (req, res) => {
  await WorkoutLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  return res.status(200).json({ success: true });
};
const getTodayMeals = async (req, res) => {
  const meals = await MealLog.find({ user: req.user._id }).sort({ loggedDate: -1 }).limit(20);
  return res.status(200).json({ success: true, meals });
};
const addMeal = async (req, res) => {
  const meal = await MealLog.create({ user: req.user._id, ...req.body });
  return res.status(201).json({ success: true, meal });
};
const deleteMeal = async (req, res) => {
  await MealLog.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  return res.status(200).json({ success: true });
};

module.exports = {
  getAssignedPlan,
  toggleDietItem,
  toggleWorkoutExercise,
  getMemberReport,
  getMemberStats,
  getWorkouts,
  addWorkout,
  toggleWorkout,
  deleteWorkout,
  getTodayMeals,
  addMeal,
  deleteMeal,
};
