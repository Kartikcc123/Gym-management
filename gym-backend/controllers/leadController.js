const crypto = require('crypto');
const Lead = require('../models/Lead');
const Member = require('../models/Member');
const Payment = require('../models/Payment');
const { PLAN_CATALOG } = require('./paymentController');
const { logAdminAction } = require('../middleware/logger');

// @desc    Get all leads
// @route   GET /api/v1/leads
// @access  Private (admin, manager, receptionist)
const getLeads = async (req, res) => {
  try {
    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const leads = await Lead.find(filter).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      leads,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create a new lead
// @route   POST /api/v1/leads
// @access  Private (admin, manager, receptionist)
const createLead = async (req, res) => {
  try {
    const { name, phone, email, interestedPlan, status, trialDate, notes } = req.body;

    if (!name || !phone) {
      return res.status(400).json({ message: 'Name and phone number are required' });
    }

    const lead = await Lead.create({
      name: name.trim(),
      phone: phone.trim(),
      email: email?.trim() || '',
      interestedPlan: interestedPlan || 'Silver',
      status: status || 'new',
      trialDate: trialDate || undefined,
      notes: notes || '',
      createdBy: req.user?._id,
    });

    await logAdminAction(req, 'LEAD_CREATED', lead._id.toString(), { name: lead.name, phone: lead.phone });

    return res.status(201).json({
      success: true,
      lead,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update a lead (status or details)
// @route   PUT /api/v1/leads/:id
// @access  Private (admin, manager, receptionist)
const updateLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    const allowedFields = ['name', 'phone', 'email', 'status', 'interestedPlan', 'trialDate', 'notes'];
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        lead[field] = req.body[field];
      }
    });

    const updatedLead = await lead.save();
    return res.status(200).json({
      success: true,
      lead: updatedLead,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Convert a lead into an active Member
// @route   PUT /api/v1/leads/:id/convert
// @access  Private (admin, manager)
const convertLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    if (lead.status === 'converted') {
      return res.status(400).json({ message: 'Lead is already converted' });
    }

    const planName = PLAN_CATALOG[lead.interestedPlan] ? lead.interestedPlan : 'Silver';
    const planPrice = PLAN_CATALOG[planName].price;

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 30);

    const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const newMember = await Member.create({
      memberCode: `MEM-${codeSuffix}`,
      name: lead.name,
      phone: lead.phone,
      email: lead.email || '',
      plan: planName,
      startDate,
      endDate,
      lastVisit: startDate,
      membershipStatus: 'active',
      paymentStatus: 'Paid',
      notes: `Converted from lead (${lead._id})`,
    });

    const invoiceSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    await Payment.create({
      member: newMember._id,
      memberName: newMember.name,
      invoiceId: `INV-${Date.now().toString().slice(-6)}-${invoiceSuffix}`,
      plan: `${planName} Plan`,
      amount: planPrice,
      currency: 'INR',
      method: 'cash',
      status: 'paid',
      billingPeriodStart: startDate,
      billingPeriodEnd: endDate,
    });

    lead.status = 'converted';
    await lead.save();

    await logAdminAction(req, 'LEAD_CONVERTED', lead._id.toString(), {
      memberId: newMember._id.toString(),
      plan: planName,
    });

    return res.status(200).json({
      success: true,
      lead,
      member: newMember,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a lead
// @route   DELETE /api/v1/leads/:id
// @access  Private (admin, manager)
const deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);
    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }
    return res.status(200).json({ success: true, message: 'Lead deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getLeads,
  createLead,
  updateLead,
  convertLead,
  deleteLead,
};
