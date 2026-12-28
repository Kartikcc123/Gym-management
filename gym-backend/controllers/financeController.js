const crypto = require('crypto');
const Payment = require('../models/Payment');
const Equipment = require('../models/Equipment');
const Trainer = require('../models/Trainer');
const { logAdminAction } = require('../middleware/logger');

const getRangeBounds = (range) => {
  const now = new Date();
  if (range === 'last_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start, end };
  }
  if (range === 'this_year') {
    const start = new Date(now.getFullYear(), 0, 1);
    return { start, end: now };
  }
  if (range === 'all') {
    return { start: new Date(2000, 0, 1), end: now };
  }
  // default: this_month
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return { start, end: now };
};

// @desc    Get finance summary and transactions
// @route   GET /api/v1/finance/summary?range=this_month|last_month|this_year|all
// @access  Private (admin, manager)
const getFinanceSummary = async (req, res) => {
  try {
    const range = req.query.range || 'this_month';
    const { start, end } = getRangeBounds(range);

    const [payments, allEquipment, trainers] = await Promise.all([
      Payment.find({ createdAt: { $gte: start, $lte: end } })
        .populate('user', 'name email')
        .populate('member', 'name memberCode')
        .sort({ createdAt: -1 }),
      Equipment.find().select('maintenanceLogs'),
      Trainer.find({ status: 'Active' }).select('commission'),
    ]);

    const income = payments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const pendingAmount = payments
      .filter((p) => p.status === 'pending' || p.status === 'failed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const maintenanceCost = allEquipment.reduce((total, eq) => {
      const eqSum = (eq.maintenanceLogs || [])
        .filter((log) => {
          const d = new Date(log.date);
          return d >= start && d <= end;
        })
        .reduce((s, log) => s + (log.cost || 0), 0);
      return total + eqSum;
    }, 0);

    const trainerCommissions = trainers.reduce((sum, t) => sum + (t.commission || 0), 0);
    const expense = maintenanceCost + (range === 'this_year' ? trainerCommissions * (new Date().getMonth() + 1) : trainerCommissions);
    const profit = income - expense;

    // Build 4-bucket chart data across the date range
    const spanMs = Math.max(end.getTime() - start.getTime(), 1);
    const buckets = [0, 0, 0, 0];
    payments
      .filter((p) => p.status === 'paid')
      .forEach((p) => {
        const idx = Math.min(3, Math.floor(((new Date(p.createdAt).getTime() - start.getTime()) / spanMs) * 4));
        if (idx >= 0 && idx < 4) buckets[idx] += p.amount || 0;
      });
    const maxBucket = Math.max(...buckets, 1);
    const chartData = buckets.map((val) => Math.max(val > 0 ? 15 : 5, Math.round((val / maxBucket) * 100)));

    const transactions = payments.map((p) => ({
      _id: p._id,
      id: p.invoiceId,
      name: p.memberName || p.member?.name || p.user?.name || 'Walk-in Member',
      plan: p.plan,
      date: p.createdAt,
      amount: p.amount,
      status: p.status.charAt(0).toUpperCase() + p.status.slice(1),
      method: p.method.toUpperCase(),
      notes: p.notes || '',
    }));

    return res.status(200).json({
      success: true,
      summary: {
        income,
        expense,
        profit,
        pendingAmount,
        chartData,
        chartAmounts: buckets,
      },
      transactions,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Record a manual payment transaction
// @route   POST /api/v1/finance/transactions
// @access  Private (admin, manager)
const recordTransaction = async (req, res) => {
  try {
    const {
      memberName,
      plan = 'Gold Plan',
      amount,
      method = 'cash',
      status = 'paid',
      notes = '',
    } = req.body;

    if (!memberName || amount === undefined || Number(amount) <= 0) {
      return res.status(400).json({ message: 'Member name and a valid positive amount are required' });
    }

    const invoiceSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30);

    const payment = await Payment.create({
      memberName: memberName.trim(),
      invoiceId: `INV-${Date.now().toString().slice(-6)}-${invoiceSuffix}`,
      plan: plan.trim(),
      amount: Number(amount),
      currency: 'INR',
      method: String(method).toLowerCase(),
      status: String(status).toLowerCase(),
      billingPeriodStart: startDate,
      billingPeriodEnd: endDate,
      notes,
    });

    await logAdminAction(req, 'PAYMENT_RECORDED', payment._id.toString(), {
      invoiceId: payment.invoiceId,
      amount: payment.amount,
    });

    return res.status(201).json({ success: true, payment });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update transaction status
// @route   PUT /api/v1/finance/transactions/:id
// @access  Private (admin, manager)
const updateTransactionStatus = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    if (req.body.status) {
      payment.status = String(req.body.status).toLowerCase();
    }
    await payment.save();

    return res.status(200).json({ success: true, payment });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getFinanceSummary,
  recordTransaction,
  updateTransactionStatus,
};
