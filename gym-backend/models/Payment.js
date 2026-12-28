const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  member: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Member',
    index: true,
  },
  memberName: {
    type: String,
    trim: true,
    default: '',
  },
  invoiceId: {
    type: String,
    required: true,
    unique: true,
  },
  plan: {
    type: String,
    required: true,
    trim: true,
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'INR',
  },
  method: {
    type: String,
    enum: ['card', 'upi', 'netbanking', 'cash'],
    default: 'card',
  },
  status: {
    type: String,
    enum: ['paid', 'pending', 'failed', 'refunded'],
    default: 'paid',
  },
  billingPeriodStart: {
    type: Date,
    default: Date.now,
  },
  billingPeriodEnd: {
    type: Date,
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Payment', paymentSchema);
