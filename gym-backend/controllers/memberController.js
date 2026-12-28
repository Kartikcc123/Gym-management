const crypto = require('crypto');
const Member = require('../models/Member');
const User = require('../models/User');
const Payment = require('../models/Payment');
const MemberPlan = require('../models/MemberPlan');
const { DEFAULT_WORKOUT_SCHEDULE, WEEK_DAYS } = require('../models/MemberPlan');
const { PLAN_CATALOG } = require('./paymentController');
const { logAdminAction } = require('../middleware/logger');

const normalizeWorkoutSchedule = (schedule = []) => {
  const byDay = new Map();
  schedule.forEach((entry) => {
    if (entry && WEEK_DAYS.includes(entry.day)) {
      byDay.set(entry.day, {
        day: entry.day,
        focus: (entry.focus || 'Rest Day').trim(),
        exercises: (entry.exercises || [])
          .filter((ex) => ex && ex.name && ex.name.trim())
          .map((ex) => ({
            ...(ex._id ? { _id: ex._id } : {}),
            name: ex.name.trim(),
            sets: (ex.sets || '3x10').trim(),
            notes: (ex.notes || '').trim(),
          })),
      });
    }
  });

  return DEFAULT_WORKOUT_SCHEDULE.map((def) => byDay.get(def.day) || { ...def, exercises: [] });
};

// Resolve Member document by either Member._id or User._id (auto-creating Member if needed for registered user)
const resolveMemberDoc = async (id) => {
  let member = await Member.findById(id).populate('user', 'name email profile subscription membershipPlan status');
  if (member) {
    // Link to User by email if not linked yet
    if (!member.user && member.email) {
      const matchedUser = await User.findOne({ email: member.email.toLowerCase() }).select('_id');
      if (matchedUser) {
        member.user = matchedUser._id;
        await member.save();
      }
    }
    return member;
  }

  // Fallback: maybe id is a User._id
  const user = await User.findById(id);
  if (!user) return null;

  member = await Member.findOne({
    $or: [{ user: user._id }, ...(user.email ? [{ email: user.email.toLowerCase() }] : [])],
  });

  if (!member) {
    const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const isSubActive = user.subscription?.status === 'active' && user.subscription?.plan !== 'None';
    const plan = isSubActive
      ? user.subscription.plan
      : user.membershipPlan && user.membershipPlan !== 'None'
      ? user.membershipPlan
      : 'None';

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
      endDate: user.subscription?.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      lastVisit: new Date(),
    });
  } else if (!member.user) {
    member.user = user._id;
    await member.save();
  }

  return member;
};

// @desc    Get all members with optional filter & search (includes registered member Users)
// @route   GET /api/v1/members
// @access  Private (admin, manager, receptionist)
const getMembers = async (req, res) => {
  try {
    const { filter = 'All', search = '' } = req.query;

    // Ensure every registered User with role=member has a Member directory record so admin can manage them
    const [existingMembers, registeredUsers] = await Promise.all([
      Member.find().select('user email'),
      User.find({ role: 'member' }).select('name email profile subscription membershipPlan status createdAt'),
    ]);

    const linkedUserIds = new Set(existingMembers.map((m) => m.user && String(m.user)).filter(Boolean));
    const linkedEmails = new Set(existingMembers.map((m) => (m.email || '').toLowerCase()).filter(Boolean));

    const toCreate = [];
    for (const u of registeredUsers) {
      if (linkedUserIds.has(String(u._id))) continue;
      if (u.email && linkedEmails.has(u.email.toLowerCase())) {
        await Member.updateOne({ email: u.email.toLowerCase(), user: { $exists: false } }, { $set: { user: u._id } });
        continue;
      }
      const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      const isSubActive = u.subscription?.status === 'active' && u.subscription?.plan !== 'None';
      const plan = isSubActive
        ? u.subscription.plan
        : u.membershipPlan && u.membershipPlan !== 'None'
        ? u.membershipPlan
        : 'None';

      toCreate.push({
        memberCode: `MEM-${codeSuffix}`,
        user: u._id,
        name: u.name,
        email: u.email || '',
        phone: u.profile?.phone || '',
        photo: u.profile?.avatar || '',
        plan,
        membershipStatus: isSubActive ? 'active' : 'pending',
        paymentStatus: isSubActive ? 'Paid' : 'Pending',
        startDate: u.subscription?.startDate || u.createdAt || new Date(),
        endDate: u.subscription?.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        lastVisit: u.createdAt || new Date(),
      });
    }
    if (toCreate.length > 0) {
      await Member.insertMany(toCreate, { ordered: false }).catch(() => {});
    }

    const query = {};
    if (filter === 'Active') {
      query.membershipStatus = 'active';
    } else if (filter === 'Defaulters') {
      query.$or = [{ paymentStatus: 'Overdue' }, { membershipStatus: { $in: ['overdue', 'expired'] } }];
    } else if (filter === 'PT Clients') {
      query.plan = 'Personal Training';
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      const searchCond = [
        { name: regex },
        { phone: regex },
        { email: regex },
        { memberCode: regex },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchCond }];
        delete query.$or;
      } else {
        query.$or = searchCond;
      }
    }

    const [members, allPlans, allCount, activeCount, defaultersCount, ptCount] = await Promise.all([
      Member.find(query).sort({ createdAt: -1 }).lean(),
      MemberPlan.find().select('member user dietPlan workoutSchedule').lean(),
      Member.countDocuments(),
      Member.countDocuments({ membershipStatus: 'active' }),
      Member.countDocuments({
        $or: [{ paymentStatus: 'Overdue' }, { membershipStatus: { $in: ['overdue', 'expired'] } }],
      }),
      Member.countDocuments({ plan: 'Personal Training' }),
    ]);

    const planByMember = new Map();
    const planByUser = new Map();
    allPlans.forEach((p) => {
      if (p.member) planByMember.set(String(p.member), p);
      if (p.user) planByUser.set(String(p.user), p);
    });

    const enrichedMembers = members.map((m) => {
      const mp = planByMember.get(String(m._id)) || (m.user ? planByUser.get(String(m.user)) : null);
      const dietCount = mp?.dietPlan?.length || 0;
      const workoutExerciseCount = (mp?.workoutSchedule || []).reduce(
        (sum, d) => sum + (d.exercises?.length || 0),
        0
      );
      return {
        ...m,
        dietCount,
        workoutExerciseCount,
      };
    });

    return res.status(200).json({
      success: true,
      members: enrichedMembers,
      counts: {
        all: allCount,
        active: activeCount,
        defaulters: defaultersCount,
        ptClients: ptCount,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get a member's diet plan and 7-day workout schedule (Admin)
// @route   GET /api/v1/members/:id/plan
// @access  Private (admin, manager, trainer)
const getMemberPlan = async (req, res) => {
  try {
    const member = await resolveMemberDoc(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const userId = member.user?._id || member.user || null;
    const planDoc = await MemberPlan.findOne({
      $or: [
        { member: member._id },
        ...(userId ? [{ user: userId }] : []),
      ],
    });

    return res.status(200).json({
      success: true,
      member,
      dietPlan: planDoc?.dietPlan || [],
      workoutSchedule: normalizeWorkoutSchedule(planDoc?.workoutSchedule || []),
      updatedAt: planDoc?.updatedAt || null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create or update a member's Diet Plan (Admin)
// @route   PUT /api/v1/members/:id/diet
// @access  Private (admin, manager, trainer)
const updateMemberDiet = async (req, res) => {
  try {
    const member = await resolveMemberDoc(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const incomingDiet = Array.isArray(req.body.dietPlan) ? req.body.dietPlan : [];
    const cleanedDiet = incomingDiet
      .filter((item) => item && item.title && item.title.trim())
      .map((item) => ({
        ...(item._id ? { _id: item._id } : {}),
        mealTime: (item.mealTime || 'Meal').trim(),
        time: (item.time || '').trim(),
        title: item.title.trim(),
        calories: Number(item.calories) || 0,
        protein: Number(item.protein) || 0,
        carbs: Number(item.carbs) || 0,
        fats: Number(item.fats) || 0,
        notes: (item.notes || '').trim(),
      }));

    const userId = member.user?._id || member.user || null;

    let planDoc = await MemberPlan.findOne({
      $or: [
        { member: member._id },
        ...(userId ? [{ user: userId }] : []),
      ],
    });

    if (!planDoc) {
      planDoc = await MemberPlan.create({
        member: member._id,
        user: userId || undefined,
        dietPlan: cleanedDiet,
        workoutSchedule: DEFAULT_WORKOUT_SCHEDULE.map((d) => ({ ...d, exercises: [] })),
        updatedBy: req.user._id,
      });
    } else {
      planDoc.member = member._id;
      if (userId) planDoc.user = userId;
      planDoc.dietPlan = cleanedDiet;
      planDoc.updatedBy = req.user._id;
      await planDoc.save();
    }

    await logAdminAction(req, 'MEMBER_DIET_UPDATED', member._id.toString(), {
      memberName: member.name,
      itemsCount: cleanedDiet.length,
    });

    return res.status(200).json({
      success: true,
      message: 'Member diet plan saved successfully',
      dietPlan: planDoc.dietPlan,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create or update a member's 7-day Workout Schedule (Admin)
// @route   PUT /api/v1/members/:id/workout
// @access  Private (admin, manager, trainer)
const updateMemberWorkout = async (req, res) => {
  try {
    const member = await resolveMemberDoc(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const normalizedSchedule = normalizeWorkoutSchedule(req.body.workoutSchedule || []);
    const userId = member.user?._id || member.user || null;

    let planDoc = await MemberPlan.findOne({
      $or: [
        { member: member._id },
        ...(userId ? [{ user: userId }] : []),
      ],
    });

    if (!planDoc) {
      planDoc = await MemberPlan.create({
        member: member._id,
        user: userId || undefined,
        dietPlan: [],
        workoutSchedule: normalizedSchedule,
        updatedBy: req.user._id,
      });
    } else {
      planDoc.member = member._id;
      if (userId) planDoc.user = userId;
      planDoc.workoutSchedule = normalizedSchedule;
      planDoc.updatedBy = req.user._id;
      await planDoc.save();
    }

    await logAdminAction(req, 'MEMBER_WORKOUT_UPDATED', member._id.toString(), {
      memberName: member.name,
    });

    return res.status(200).json({
      success: true,
      message: 'Member workout plan saved successfully',
      workoutSchedule: planDoc.workoutSchedule,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Add a new gym member
// @route   POST /api/v1/members
// @access  Private (admin, manager, receptionist)
const createMember = async (req, res) => {
  try {
    const {
      name,
      email = '',
      phone = '',
      photo = '',
      plan = 'Gold',
      durationMonths = 1,
      paymentStatus = 'Paid',
      paymentMethod = 'cash',
      amount,
      notes = '',
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Member name is required' });
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + Math.max(1, Number(durationMonths) || 1) * 30);

    const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const membershipStatus = paymentStatus === 'Overdue' ? 'overdue' : paymentStatus === 'Pending' ? 'pending' : 'active';

    const matchedUser = email.trim()
      ? await User.findOne({ email: email.trim().toLowerCase() }).select('_id')
      : null;

    const member = await Member.create({
      memberCode: `MEM-${codeSuffix}`,
      user: matchedUser?._id || undefined,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      photo: photo.trim(),
      plan,
      membershipStatus,
      paymentStatus,
      startDate,
      endDate,
      lastVisit: startDate,
      notes,
    });

    const defaultPrice = PLAN_CATALOG[plan]?.price || 4999;
    const finalAmount = amount !== undefined && amount !== '' ? Number(amount) : defaultPrice * (Number(durationMonths) || 1);
    const invoiceSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();

    await Payment.create({
      member: member._id,
      user: matchedUser?._id || undefined,
      memberName: member.name,
      invoiceId: `INV-${Date.now().toString().slice(-6)}-${invoiceSuffix}`,
      plan: `${plan} Plan`,
      amount: finalAmount,
      currency: 'INR',
      method: paymentMethod,
      status: paymentStatus === 'Paid' ? 'paid' : 'pending',
      billingPeriodStart: startDate,
      billingPeriodEnd: endDate,
    });

    await logAdminAction(req, 'MEMBER_CREATED', member._id.toString(), { name: member.name, plan });

    return res.status(201).json({
      success: true,
      member,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update member details
// @route   PUT /api/v1/members/:id
// @access  Private (admin, manager)
const updateMember = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const fields = ['name', 'email', 'phone', 'photo', 'plan', 'membershipStatus', 'paymentStatus', 'endDate', 'notes'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) {
        member[f] = req.body[f];
      }
    });

    const updated = await member.save();
    return res.status(200).json({ success: true, member: updated });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Renew a member's subscription
// @route   PUT /api/v1/members/:id/renew
// @access  Private (admin, manager, receptionist)
const renewMember = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }

    const months = Math.max(1, Number(req.body.durationMonths) || 1);
    const plan = req.body.plan || member.plan || 'Gold';
    const method = req.body.paymentMethod || 'upi';

    const baseDate = member.endDate && new Date(member.endDate) > new Date() ? new Date(member.endDate) : new Date();
    const nextEndDate = new Date(baseDate);
    nextEndDate.setDate(nextEndDate.getDate() + months * 30);

    member.plan = plan;
    member.membershipStatus = 'active';
    member.paymentStatus = 'Paid';
    member.endDate = nextEndDate;
    await member.save();

    const unitPrice = PLAN_CATALOG[plan]?.price || 4999;
    const invoiceSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const payment = await Payment.create({
      user: member.user || undefined,
      member: member._id,
      memberName: member.name,
      invoiceId: `INV-${Date.now().toString().slice(-6)}-${invoiceSuffix}`,
      plan: `${plan} Plan (Renewal)`,
      amount: unitPrice * months,
      currency: 'INR',
      method,
      status: 'paid',
      billingPeriodStart: baseDate,
      billingPeriodEnd: nextEndDate,
    });

    await logAdminAction(req, 'MEMBER_RENEWED', member._id.toString(), { plan, months });

    return res.status(200).json({ success: true, member, payment });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Record a member check-in
// @route   PUT /api/v1/members/:id/checkin
// @access  Private (admin, manager, receptionist)
const checkInMember = async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    member.lastVisit = new Date();
    await member.save();
    return res.status(200).json({ success: true, member });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete member
// @route   DELETE /api/v1/members/:id
// @access  Private (admin)
const deleteMember = async (req, res) => {
  try {
    const member = await Member.findByIdAndDelete(req.params.id);
    if (!member) {
      return res.status(404).json({ message: 'Member not found' });
    }
    await MemberPlan.deleteMany({ member: member._id });
    await logAdminAction(req, 'MEMBER_DELETED', req.params.id, { name: member.name });
    return res.status(200).json({ success: true, message: 'Member deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getMembers,
  getMemberPlan,
  updateMemberDiet,
  updateMemberWorkout,
  createMember,
  updateMember,
  renewMember,
  checkInMember,
  deleteMember,
};
