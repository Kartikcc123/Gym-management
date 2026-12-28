const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Trainer name is required'],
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
  specialty: {
    type: String,
    required: [true, 'Specialty is required'],
    trim: true,
  },
  activeClients: {
    type: Number,
    default: 0,
    min: 0,
  },
  sessionsThisMonth: {
    type: Number,
    default: 0,
    min: 0,
  },
  commission: {
    type: Number,
    default: 0,
    min: 0,
  },
  rating: {
    type: Number,
    default: 5.0,
    min: 1,
    max: 5,
  },
  status: {
    type: String,
    enum: ['Active', 'On Leave', 'Inactive'],
    default: 'Active',
  },
  schedule: {
    type: String,
    default: 'Mon-Sat, 6:00 AM - 2:00 PM',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Trainer', trainerSchema);
