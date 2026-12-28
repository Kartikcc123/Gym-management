const User = require('../models/User');
const Member = require('../models/Member');
const Lead = require('../models/Lead');
const Payment = require('../models/Payment');
const Trainer = require('../models/Trainer');
const Equipment = require('../models/Equipment');
const Attendance = require('../models/Attendance');
const AuditLog = require('../models/AuditLog');
const { logAdminAction } = require('../middleware/logger');

// @desc    Get high-level admin dashboard statistics
// @route   GET /api/v1/admin/stats
// @access  Private (admin, manager)
const getSystemStats = async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(now.getDate() + 7);

    const [
      monthlyRevenueAgg,
      totalRevenueAgg,
      pendingPaymentsAgg,
      activeMembers,
      totalMembers,
      overdueMembers,
      newLeads,
      activeTrainers,
      maintenanceEquipment,
      expiringMembers,
      recentCheckIns,
    ] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: { $in: ['pending', 'failed'] } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Member.countDocuments({ membershipStatus: 'active' }),
      Member.countDocuments(),
      Member.find({
        $or: [{ paymentStatus: 'Overdue' }, { membershipStatus: 'overdue' }],
      })
        .select('name plan endDate paymentStatus')
        .limit(5),
      Lead.countDocuments({ status: 'new' }),
      Trainer.countDocuments({ status: 'Active' }),
      Equipment.find({ status: { $in: ['Maintenance', 'Out of Service'] } })
        .select('name assetCode issue status updatedAt')
        .limit(5),
      Member.find({
        endDate: { $gte: now, $lte: sevenDaysFromNow },
        membershipStatus: 'active',
      })
        .select('name phone plan endDate')
        .sort({ endDate: 1 })
        .limit(6),
      Member.find()
        .select('name memberCode plan membershipStatus paymentStatus lastVisit endDate')
        .sort({ lastVisit: -1 })
        .limit(6),
    ]);

    const urgentTasks = [
      ...maintenanceEquipment.map((eq) => ({
        id: `eq-${eq._id}`,
        title: `${eq.name}${eq.issue ? `: ${eq.issue}` : ' requires service'}`,
        tag: 'Maintenance',
        color: 'bg-red-500',
        date: eq.updatedAt,
      })),
      ...overdueMembers.map((m) => ({
        id: `mem-${m._id}`,
        title: `Follow up overdue dues for ${m.name}`,
        tag: 'Finance',
        color: 'bg-yellow-500',
        date: m.endDate,
      })),
    ].slice(0, 6);

    return res.status(200).json({
      success: true,
      stats: {
        monthlyRevenue: monthlyRevenueAgg[0]?.total || 0,
        totalRevenue: totalRevenueAgg[0]?.total || 0,
        activeMembers,
        totalMembers,
        pendingDuesAmount: pendingPaymentsAgg[0]?.total || 0,
        pendingDuesCount: (pendingPaymentsAgg[0]?.count || 0) + overdueMembers.length,
        newLeads,
        activeTrainers,
        maintenanceCount: maintenanceEquipment.length,
      },
      expiringMembers,
      recentCheckIns,
      urgentTasks,
    });
  } catch (error) {
    console.error('getSystemStats error:', error);
    return res.status(500).json({ message: 'Failed to load dashboard stats.' });
  }
};

// @desc    Global Search across Members, Leads, Equipment, Users
// @route   GET /api/v1/admin/global-search?query=...
// @access  Private (admin, manager)
const globalSearch = async (req, res) => {
  try {
    const query = (req.query.query || '').trim();
    if (query.length < 2) {
      return res.status(400).json({ message: 'Search query must be at least 2 characters.' });
    }

    const regex = new RegExp(query, 'i');

    const [members, leads, equipment, users] = await Promise.all([
      Member.find({
        $or: [{ name: regex }, { email: regex }, { phone: regex }, { memberCode: regex }],
      })
        .select('name memberCode plan paymentStatus phone')
        .limit(5),
      Lead.find({
        $or: [{ name: regex }, { phone: regex }, { email: regex }],
      })
        .select('name phone status interestedPlan')
        .limit(5),
      Equipment.find({
        $or: [{ name: regex }, { assetCode: regex }, { category: regex }],
      })
        .select('name assetCode category status')
        .limit(5),
      User.find({ $or: [{ name: regex }, { email: regex }] })
        .select('name email role status')
        .limit(5),
    ]);

    return res.status(200).json({
      success: true,
      members,
      leads,
      equipment,
      users,
      count: members.length + leads.length + equipment.length + users.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Global search failed.' });
  }
};

// @desc    Get admin audit logs
// @route   GET /api/v1/admin/audit-logs
// @access  Private (admin, manager)
const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate('adminId', 'name email role')
      .sort({ createdAt: -1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      logs,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load audit logs.' });
  }
};

// @desc    Ban or unban a user account
// @route   PUT /api/v1/admin/users/:id/ban
// @access  Private (admin)
const banUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextStatus = user.status === 'Banned' ? 'Active' : 'Banned';
    user.status = nextStatus;
    await user.save();

    await logAdminAction(req, nextStatus === 'Banned' ? 'USER_BAN' : 'USER_UNBAN', user._id.toString(), {
      email: user.email,
      status: nextStatus,
    });

    return res.status(200).json({
      success: true,
      message: `User ${nextStatus === 'Banned' ? 'banned' : 'reactivated'} successfully`,
      user: { id: user._id, name: user.name, email: user.email, status: user.status },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get comprehensive admin report (weekly, monthly, or yearly) for charts & letterhead PDF
// @route   GET /api/v1/admin/report?period=weekly|monthly|yearly
// @access  Private (admin, manager)
const getAdminReport = async (req, res) => {
  try {
    const period = ['weekly', 'monthly', 'yearly'].includes(req.query.period)
      ? req.query.period
      : 'monthly';

    const now = new Date();
    let start;
    let rangeLabel;

    if (period === 'weekly') {
      start = new Date(now);
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
      rangeLabel = 'Last 7 Days (Weekly)';
    } else if (period === 'yearly') {
      start = new Date(now.getFullYear(), 0, 1);
      rangeLabel = `Year ${now.getFullYear()} (Yearly)`;
    } else {
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      rangeLabel = `${now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })} (Monthly)`;
    }

    const [allMembers, newMembers, allTrainers, periodPayments, allEquipment, totalCheckIns] =
      await Promise.all([
        Member.find().select('name memberCode plan membershipStatus paymentStatus createdAt').lean(),
        Member.find({ createdAt: { $gte: start, $lte: now } })
          .select('name memberCode plan paymentStatus createdAt')
          .sort({ createdAt: -1 })
          .lean(),
        Trainer.find()
          .select('name specialty status sessionsThisMonth commission activeClients rating')
          .sort({ status: 1, name: 1 })
          .lean(),
        Payment.find({ createdAt: { $gte: start, $lte: now } })
          .select('invoiceId memberName plan amount method status createdAt')
          .sort({ createdAt: -1 })
          .lean(),
        Equipment.find().select('maintenanceLogs').lean(),
        Attendance.countDocuments({ checkInTime: { $gte: start, $lte: now } }),
      ]);

    // --- Trainers Summary ---
    const activeTrainers = allTrainers.filter((t) => t.status === 'Active').length;
    const onLeaveTrainers = allTrainers.filter((t) => t.status === 'On Leave').length;
    const inactiveTrainers = allTrainers.filter((t) => t.status === 'Inactive').length;
    const totalPtSessions = allTrainers.reduce((sum, t) => sum + (t.sessionsThisMonth || 0), 0);

    // --- Members Summary & Plan Pie Breakdown ---
    const totalMembers = allMembers.length;
    const activeMembers = allMembers.filter((m) => m.membershipStatus === 'active').length;
    const paidMembers = allMembers.filter((m) => m.paymentStatus === 'Paid').length;
    const unpaidMembers = totalMembers - paidMembers;

    const planCounts = {};
    allMembers.forEach((m) => {
      const key = m.plan && m.plan !== 'None' ? m.plan : 'No Plan';
      planCounts[key] = (planCounts[key] || 0) + 1;
    });
    const membersByPlan = Object.entries(planCounts).map(([name, value]) => ({ name, value }));

    // --- Revenue, Expenses & Profit ---
    const paidPayments = periodPayments.filter((p) => p.status === 'paid');
    const totalRevenue = paidPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const pendingDues = periodPayments
      .filter((p) => p.status === 'pending' || p.status === 'failed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const maintenanceExpenses = allEquipment.reduce((total, eq) => {
      const eqSum = (eq.maintenanceLogs || [])
        .filter((log) => {
          const d = new Date(log.date);
          return d >= start && d <= now;
        })
        .reduce((s, log) => s + (log.cost || 0), 0);
      return total + eqSum;
    }, 0);

    const monthlyTrainerCost = allTrainers
      .filter((t) => t.status === 'Active')
      .reduce((sum, t) => sum + (t.commission || 0), 0);

    const trainerExpenses =
      period === 'weekly'
        ? Math.round(monthlyTrainerCost / 4)
        : period === 'yearly'
        ? monthlyTrainerCost * (now.getMonth() + 1)
        : monthlyTrainerCost;

    const totalExpenses = maintenanceExpenses + trainerExpenses;
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin =
      totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0;

    // Revenue by Payment Method Pie Breakdown
    const methodTotals = {};
    paidPayments.forEach((p) => {
      const key = (p.method || 'cash').toUpperCase();
      methodTotals[key] = (methodTotals[key] || 0) + (p.amount || 0);
    });
    const revenueByMethod = Object.entries(methodTotals).map(([name, value]) => ({ name, value }));

    const trainersByStatus = [
      { name: 'Active (Coming)', value: activeTrainers },
      { name: 'On Leave', value: onLeaveTrainers },
      { name: 'Inactive', value: inactiveTrainers },
    ].filter((item) => item.value > 0);

    const financialSplit = [
      { name: 'Net Profit', value: Math.max(0, netProfit) },
      { name: 'Expenses', value: Math.max(0, totalExpenses) },
    ].filter((item) => item.value > 0);

    return res.status(200).json({
      success: true,
      period,
      generatedAt: now.toISOString(),
      range: {
        start: start.toISOString(),
        end: now.toISOString(),
        label: rangeLabel,
      },
      summary: {
        totalTrainers: allTrainers.length,
        activeTrainers,
        onLeaveTrainers,
        inactiveTrainers,
        totalPtSessions,
        newMembersAdded: newMembers.length,
        totalMembers,
        activeMembers,
        paidMembers,
        unpaidMembers,
        totalRevenue,
        totalExpenses,
        netProfit,
        profitMargin,
        pendingDues,
        transactionCount: paidPayments.length,
        totalCheckIns,
      },
      charts: {
        financialSplit,
        membersByPlan,
        trainersByStatus,
        revenueByMethod,
      },
      trainersList: allTrainers,
      recentMembers: newMembers.slice(0, 15),
    });
  } catch (error) {
    console.error('getAdminReport error:', error);
    return res.status(500).json({ message: 'Failed to generate admin report.' });
  }
};

module.exports = {
  getSystemStats,
  globalSearch,
  getAuditLogs,
  banUser,
  getAdminReport,
};
