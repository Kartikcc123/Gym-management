const crypto = require('crypto');
const Attendance = require('../models/Attendance');
const Member = require('../models/Member');
const User = require('../models/User');
const WorkoutLog = require('../models/WorkoutLog');

const COUNTER_QR_PREFIX = 'IRONFORGE:COUNTER:';
const DEFAULT_COUNTER_QR = process.env.GYM_COUNTER_QR_CODE || 'IRONFORGE:COUNTER:MAIN';

const toDateKey = (date = new Date()) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const ensureMemberForUser = async (user) => {
  if (!user) return null;
  let member = await Member.findOne({
    $or: [
      { user: user._id },
      ...(user.email ? [{ email: user.email.toLowerCase() }] : []),
    ],
  });

  if (!member) {
    const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const isSubActive = user.subscription?.status === 'active' && user.subscription?.plan !== 'None';
    const plan = isSubActive
      ? user.subscription.plan
      : user.membershipPlan && user.membershipPlan !== 'None'
      ? user.membershipPlan
      : 'None';
    const endDate = user.subscription?.endDate
      ? new Date(user.subscription.endDate)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

    member = await Member.create({
      memberCode: `MEM-${codeSuffix}`,
      user: user._id,
      name: user.name,
      email: user.email || '',
      phone: user.profile?.phone || '',
      photo: user.profile?.avatar || '',
      plan,
      membershipStatus: isSubActive ? 'active' : 'pending',
      paymentStatus: isSubActive ? 'Paid' : 'Pending',
      startDate: user.subscription?.startDate || new Date(),
      endDate,
      lastVisit: new Date(),
    });
  } else if (!member.user) {
    member.user = user._id;
    await member.save();
  }

  return member;
};

// @desc    Member scans gym counter QR code to mark today's attendance
// @route   POST /api/v1/attendance/scan
// @access  Private (logged-in member)
const scanCounterQr = async (req, res) => {
  try {
    const rawCode = String(req.body?.code || req.body?.qrCode || '').trim();
    const normalized = rawCode.toUpperCase();

    const expectedUpper = DEFAULT_COUNTER_QR.toUpperCase();
    const isValidCounterQr =
      normalized === expectedUpper ||
      normalized.startsWith(COUNTER_QR_PREFIX) ||
      normalized === 'MAIN-COUNTER' ||
      normalized === 'IRONFORGE-COUNTER';

    if (!isValidCounterQr) {
      return res.status(400).json({
        message: 'Invalid gym counter QR code. Please scan the official QR displayed at the reception counter.',
      });
    }

    const counterId = normalized.startsWith(COUNTER_QR_PREFIX)
      ? normalized.replace(COUNTER_QR_PREFIX, '') || 'MAIN'
      : 'MAIN';

    const now = new Date();
    const dateKey = toDateKey(now);
    const member = await ensureMemberForUser(req.user);

    // Check if already marked today
    const existingToday = await Attendance.findOne({
      $or: [
        { user: req.user._id, dateKey },
        ...(member ? [{ member: member._id, dateKey }] : []),
      ],
    });

    if (existingToday) {
      return res.status(409).json({
        success: false,
        alreadyCheckedIn: true,
        message: `Attendance already marked for today at ${new Date(existingToday.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}. Same ID cannot scan again today.`,
        attendance: existingToday,
      });
    }

    if (member) {
      member.lastVisit = now;
      await member.save();
    }

    const derivedCode =
      member?.memberCode || `IF-${String(req.user._id).slice(-6).toUpperCase()}`;

    const attendance = await Attendance.create({
      user: req.user._id,
      member: member?._id,
      memberName: req.user.name,
      memberCode: derivedCode,
      dateKey,
      counterId,
      method: 'counter_qr',
      checkInTime: now,
    });

    return res.status(201).json({
      success: true,
      alreadyCheckedIn: false,
      message: 'Attendance marked successfully! Welcome to IronForge.',
      attendance,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        alreadyCheckedIn: true,
        message: 'Attendance already marked for today. Same ID cannot scan again today.',
      });
    }
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Front-desk QR / Member Code check-in OR self check-in
// @route   POST /api/v1/attendance/checkin
// @access  Private
const checkIn = async (req, res) => {
  try {
    const { qrCode, memberCode, memberId, method = 'qr' } = req.body || {};
    const rawCode = (qrCode || memberCode || '').trim();

    let targetUser = null;
    let targetMember = null;

    if (memberId) {
      targetMember = await Member.findById(memberId);
      if (!targetMember) {
        return res.status(404).json({ message: 'Member not found.' });
      }
      if (targetMember.user) {
        targetUser = await User.findById(targetMember.user).select('name email subscription membershipPlan');
      }
    } else if (rawCode) {
      if (rawCode.startsWith('IRONFORGE:MEMBER:')) {
        const userId = rawCode.replace('IRONFORGE:MEMBER:', '').trim();
        targetUser = await User.findById(userId).select('name email subscription membershipPlan');
        if (targetUser) {
          targetMember = await ensureMemberForUser(targetUser);
        }
      } else {
        targetMember = await Member.findOne({
          $or: [
            { memberCode: new RegExp(`^${rawCode}$`, 'i') },
            { phone: rawCode },
            { email: rawCode.toLowerCase() },
          ],
        });
        if (targetMember?.user) {
          targetUser = await User.findById(targetMember.user).select('name email subscription membershipPlan');
        }
      }

      if (!targetUser && !targetMember) {
        return res.status(404).json({ message: 'No member found for that QR / Member Code.' });
      }
    } else {
      targetUser = req.user;
      targetMember = await ensureMemberForUser(req.user);
    }

    const now = new Date();
    const dateKey = toDateKey(now);

    if (targetMember) {
      targetMember.lastVisit = now;
      await targetMember.save();
    }

    // Avoid duplicate entry on same day
    const existing = await Attendance.findOne({
      dateKey,
      $or: [
        ...(targetMember ? [{ member: targetMember._id }] : []),
        ...(targetUser ? [{ user: targetUser._id }] : []),
      ],
    });

    if (existing) {
      return res.status(409).json({
        success: false,
        alreadyCheckedIn: true,
        message: `${existing.memberName} has already marked attendance today. Same ID cannot check in again on the same day.`,
        attendance: existing,
      });
    }

    const derivedCode =
      targetMember?.memberCode ||
      (targetUser?._id ? `IF-${String(targetUser._id).slice(-6).toUpperCase()}` : '');

    const record = await Attendance.create({
      user: targetUser?._id || targetMember?.user,
      member: targetMember?._id,
      memberName: targetMember?.name || targetUser?.name || 'Member',
      memberCode: derivedCode,
      dateKey,
      counterId: 'FRONT-DESK',
      method: memberId ? 'manual' : rawCode ? method : 'self',
      checkInTime: now,
    });

    return res.status(201).json({
      success: true,
      alreadyCheckedIn: false,
      message: `Check-in recorded for ${record.memberName}`,
      attendance: record,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get logged-in member's attendance calendar & streak
// @route   GET /api/v1/attendance/my?month=YYYY-MM
// @access  Private
const getMyAttendance = async (req, res) => {
  try {
    const member = await Member.findOne({ user: req.user._id }).select('_id');

    const ownerFilter = member
      ? { $or: [{ user: req.user._id }, { member: member._id }] }
      : { user: req.user._id };

    const monthParam = req.query.month; // Optional YYYY-MM
    const query = { ...ownerFilter };

    if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
      query.dateKey = { $regex: `^${monthParam}-` };
    }

    const [monthLogs, allLogs, recentWorkouts] = await Promise.all([
      Attendance.find(query).sort({ checkInTime: -1 }),
      Attendance.find(ownerFilter).select('dateKey checkInTime').sort({ dateKey: -1 }).limit(90),
      WorkoutLog.find({ user: req.user._id, completed: true })
        .select('name sets muscleGroup completedAt')
        .sort({ completedAt: -1 })
        .limit(60),
    ]);

    // Compute unique present days & current streak
    const uniqueDays = Array.from(new Set(allLogs.map((l) => l.dateKey).filter(Boolean))).sort().reverse();
    let currentStreak = 0;
    const cursor = new Date();
    const todayKey = toDateKey(cursor);
    const yesterday = new Date(cursor);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = toDateKey(yesterday);

    if (uniqueDays.includes(todayKey) || uniqueDays.includes(yesterdayKey)) {
      const checkDate = uniqueDays.includes(todayKey) ? new Date(cursor) : new Date(yesterday);
      const daySet = new Set(uniqueDays);
      while (daySet.has(toDateKey(checkDate))) {
        currentStreak += 1;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    }

    // Group completed workouts by YYYY-MM-DD so clicking a calendar day shows them too
    const workoutsByDay = {};
    recentWorkouts.forEach((w) => {
      if (!w.completedAt) return;
      const key = toDateKey(w.completedAt);
      if (!workoutsByDay[key]) workoutsByDay[key] = [];
      workoutsByDay[key].push({
        name: w.name,
        sets: w.sets,
        muscleGroup: w.muscleGroup,
      });
    });

    const todayDateKey = toDateKey(new Date());
    const checkedInToday = uniqueDays.includes(todayDateKey);

    return res.status(200).json({
      success: true,
      checkedInToday,
      checkInsThisMonth: monthLogs.length,
      totalCheckIns: uniqueDays.length,
      currentStreak,
      logs: monthLogs,
      workoutsByDay,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get all members with their attendance status for a date (Admin Attendance Tab)
// @route   GET /api/v1/attendance/admin?date=YYYY-MM-DD
// @access  Private (admin, manager, receptionist)
const getAdminAttendance = async (req, res) => {
  try {
    const dateKey =
      req.query.date && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : toDateKey(new Date());

    const [members, userMembers, dayLogs] = await Promise.all([
      Member.find().populate('user', 'name email profile subscription membershipPlan status').sort({ name: 1 }),
      User.find({ role: 'member' }).select('name email profile subscription membershipPlan status createdAt'),
      Attendance.find({ dateKey }).sort({ checkInTime: -1 }),
    ]);

    // Map today's attendance by memberId and userId
    const attendanceByMemberId = new Map();
    const attendanceByUserId = new Map();
    dayLogs.forEach((log) => {
      if (log.member) attendanceByMemberId.set(String(log.member), log);
      if (log.user) attendanceByUserId.set(String(log.user), log);
    });

    const seenUserIds = new Set();
    const seenEmails = new Set();

    const cards = members.map((m) => {
      const linkedUser = m.user;
      if (linkedUser?._id) seenUserIds.add(String(linkedUser._id));
      if (m.email) seenEmails.add(m.email.toLowerCase());

      const att =
        attendanceByMemberId.get(String(m._id)) ||
        (linkedUser?._id ? attendanceByUserId.get(String(linkedUser._id)) : null);

      const isPaid =
        m.paymentStatus === 'Paid' ||
        (linkedUser?.subscription?.status === 'active' && linkedUser?.subscription?.plan !== 'None');

      return {
        _id: m._id,
        memberId: m._id,
        userId: linkedUser?._id || null,
        memberCode: m.memberCode || `MEM-${String(m._id).slice(-4).toUpperCase()}`,
        name: m.name || linkedUser?.name || 'Member',
        email: m.email || linkedUser?.email || '',
        phone: m.phone || linkedUser?.profile?.phone || '',
        photo: m.photo || linkedUser?.profile?.avatar || '',
        plan: m.plan && m.plan !== 'None' ? m.plan : linkedUser?.subscription?.plan || 'None',
        isPaid,
        paymentStatus: isPaid ? 'Paid' : m.paymentStatus || 'Unpaid',
        isPresent: Boolean(att),
        checkInTime: att?.checkInTime || null,
        method: att?.method || null,
        counterId: att?.counterId || null,
      };
    });

    // Include registered Users (role: member) that don't yet have a Member document
    userMembers.forEach((u) => {
      if (seenUserIds.has(String(u._id))) return;
      if (u.email && seenEmails.has(u.email.toLowerCase())) return;

      const att = attendanceByUserId.get(String(u._id));
      const isPaid = u.subscription?.status === 'active' && u.subscription?.plan !== 'None';
      const plan = isPaid
        ? u.subscription.plan
        : u.membershipPlan && u.membershipPlan !== 'None'
        ? u.membershipPlan
        : 'None';

      cards.push({
        _id: u._id,
        memberId: null,
        userId: u._id,
        memberCode: `IF-${String(u._id).slice(-6).toUpperCase()}`,
        name: u.name,
        email: u.email,
        phone: u.profile?.phone || '',
        photo: u.profile?.avatar || '',
        plan,
        isPaid,
        paymentStatus: isPaid ? 'Paid' : 'Unpaid',
        isPresent: Boolean(att),
        checkInTime: att?.checkInTime || null,
        method: att?.method || null,
        counterId: att?.counterId || null,
      });
    });

    // Sort: present first, then alphabetically
    cards.sort((a, b) => {
      if (a.isPresent !== b.isPresent) return a.isPresent ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    const presentCount = cards.filter((c) => c.isPresent).length;
    const paidCount = cards.filter((c) => c.isPaid).length;

    return res.status(200).json({
      success: true,
      date: dateKey,
      counterQrValue: DEFAULT_COUNTER_QR,
      summary: {
        totalMembers: cards.length,
        presentCount,
        absentCount: cards.length - presentCount,
        paidCount,
        unpaidCount: cards.length - paidCount,
      },
      members: cards,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get today's check-ins
// @route   GET /api/v1/attendance/today
// @access  Private (admin, manager, receptionist)
const getTodayAttendance = async (req, res) => {
  try {
    const dateKey = toDateKey(new Date());
    const logs = await Attendance.find({ dateKey })
      .sort({ checkInTime: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      date: dateKey,
      count: logs.length,
      logs,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  scanCounterQr,
  checkIn,
  getMyAttendance,
  getAdminAttendance,
  getTodayAttendance,
};
