const mongoose = require('mongoose');

const gymClassSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Class title is required'],
    trim: true,
  },
  instructor: {
    type: String,
    required: [true, 'Instructor name is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: ['HIIT', 'Strength', 'Yoga', 'Cardio', 'CrossFit', 'Mobility'],
    default: 'Strength',
  },
  scheduleTime: {
    type: Date,
    required: [true, 'Schedule date & time is required'],
    index: true,
  },
  durationMins: {
    type: Number,
    default: 60,
    min: 15,
    max: 180,
  },
  capacity: {
    type: Number,
    default: 20,
    min: 1,
    max: 100,
  },
  location: {
    type: String,
    default: 'Main Studio',
    trim: true,
  },
  bookings: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
      userName: { type: String, default: '' },
      bookedAt: { type: Date, default: Date.now },
    },
  ],
}, {
  timestamps: true,
});

module.exports = mongoose.model('GymClass', gymClassSchema);
