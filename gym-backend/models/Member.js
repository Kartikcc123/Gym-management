const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  memberCode: {
    type: String,
    unique: true,
    sparse: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  name: {
    type: String,
    required: [true, 'Member name is required'],
    trim: true,
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: '',
  },
  phone: {
    type: String,
    trim: true,
    default: '',
  },
  photo: {
    type: String,
    trim: true,
    default: '',
  },
  plan: {
    type: String,
    enum: ['Silver', 'Gold', 'Platinum', 'Personal Training', 'None'],
    default: 'Silver',
  },
  membershipStatus: {
    type: String,
    enum: ['active', 'expired', 'pending', 'overdue'],
    default: 'active',
  },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending', 'Overdue'],
    default: 'Paid',
  },
  startDate: {
    type: Date,
    default: Date.now,
  },
  endDate: {
    type: Date,
    required: true,
    index: true,
  },
  lastVisit: {
    type: Date,
    default: Date.now,
  },
  notes: {
    type: String,
    default: '',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Member', memberSchema);
