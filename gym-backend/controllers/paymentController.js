const crypto = require('crypto');
const User = require('../models/User');
const Member = require('../models/Member');
const Payment = require('../models/Payment');
const { formatUserResponse } = require('../utils/formatUser');

const PLAN_CATALOG = {
  Silver: { name: 'Silver', price: 2999, durationDays: 30 },
  Gold: { name: 'Gold', price: 4999, durationDays: 30 },
  Platinum: { name: 'Platinum', price: 7999, durationDays: 30 },
};

const ALLOWED_METHODS = ['card', 'upi', 'netbanking', 'cash'];

// @desc    Subscribe or upgrade membership plan and record payment
// @route   POST /api/v1/payments/subscribe
// @access  Private
const subscribePlan = async (req, res) => {
  try {
    const { plan, paymentMethod = 'card' } = req.body;

    const selectedPlan = PLAN_CATALOG[plan];
    if (!selectedPlan) {
      return res.status(400).json({
        message: 'Invalid plan selected. Choose Silver, Gold, or Platinum.',
      });
    }

    const normalizedMethod = String(paymentMethod).toLowerCase();
    if (!ALLOWED_METHODS.includes(normalizedMethod)) {
      return res.status(400).json({ message: 'Invalid payment method.' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + selectedPlan.durationDays);

    const invoiceSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const invoiceId = `INV-${Date.now().toString().slice(-6)}-${invoiceSuffix}`;

    // Keep Member directory in sync with subscribed User accounts
    let memberRecord = await Member.findOne({ user: user._id });
    if (memberRecord) {
      memberRecord.name = user.name;
      memberRecord.email = user.email;
      memberRecord.phone = user.profile?.phone || memberRecord.phone || '';
      memberRecord.plan = selectedPlan.name;
      memberRecord.membershipStatus = 'active';
      memberRecord.paymentStatus = 'Paid';
      memberRecord.startDate = startDate;
      memberRecord.endDate = endDate;
      memberRecord.lastVisit = new Date();
      await memberRecord.save();
    } else {
      const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
      memberRecord = await Member.create({
        memberCode: `MEM-${codeSuffix}`,
        user: user._id,
        name: user.name,
        email: user.email,
        phone: user.profile?.phone || '',
        plan: selectedPlan.name,
        membershipStatus: 'active',
        paymentStatus: 'Paid',
        startDate,
        endDate,
        lastVisit: new Date(),
      });
    }

    const payment = await Payment.create({
      user: user._id,
      member: memberRecord._id,
      memberName: user.name,
      invoiceId,
      plan: selectedPlan.name,
      amount: selectedPlan.price,
      currency: 'INR',
      method: normalizedMethod,
      status: 'paid',
      billingPeriodStart: startDate,
      billingPeriodEnd: endDate,
    });

    user.subscription = {
      plan: selectedPlan.name,
      status: 'active',
      price: selectedPlan.price,
      currency: 'INR',
      paymentMethod: normalizedMethod,
      startDate,
      endDate,
    };
    user.membershipPlan = selectedPlan.name;
    user.status = 'Active';

    const updatedUser = await user.save();

    return res.status(201).json({
      success: true,
      message: `${selectedPlan.name} plan activated successfully`,
      payment,
      user: formatUserResponse(updatedUser),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Get payment history for logged-in member
// @route   GET /api/v1/payments/my
// @access  Private
const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  PLAN_CATALOG,
  subscribePlan,
  getMyPayments,
};
