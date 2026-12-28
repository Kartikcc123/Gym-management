const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  // --- Basic Info ---
  name: {
    type: String,
    required: [true, 'Please add a name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please add an email'],
    unique: true,
    trim: true,
    lowercase: true,
  },
  password: {
    type: String,
    required: [true, 'Please add a password'],
    select: false, // Don't send password in query results
  },

  // --- Role Based Access Control (RBAC) ---
  role: {
    type: String,
    enum: ['admin', 'manager', 'receptionist', 'trainer', 'member'],
    default: 'member',
  },

  // --- Member Fitness Profile ---
  profile: {
    age: { type: Number, min: 10, max: 120 },
    height: { type: Number, min: 50, max: 300 }, // cm
    weight: { type: Number, min: 20, max: 400 }, // kg
    goal: { type: String, trim: true, default: 'General Fitness' },
    phone: { type: String, trim: true, default: '' },
    avatar: { type: String, trim: true, default: '' },
  },

  // --- Subscription Details ---
  subscription: {
    plan: {
      type: String,
      enum: ['Silver', 'Gold', 'Platinum', 'None'],
      default: 'None',
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'inactive', 'cancelled'],
      default: 'inactive',
    },
    price: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    paymentMethod: { type: String, default: '' },
    startDate: { type: Date },
    endDate: { type: Date },
  },

  // --- Legacy / Quick Filter Fields (kept in sync with subscription) ---
  membershipPlan: {
    type: String,
    enum: ['Silver', 'Gold', 'Platinum', 'None'],
    default: 'None',
  },
  status: {
    type: String,
    enum: ['Active', 'Expired', 'Banned', 'Pending'],
    default: 'Active',
  },

  // --- Password Reset Tokens ---
  resetPasswordToken: String,
  resetPasswordExpire: Date,
}, {
  timestamps: true,
});

module.exports = mongoose.model('User', userSchema);
