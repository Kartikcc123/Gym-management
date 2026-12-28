const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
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
    required: true,
    trim: true,
  },
  memberCode: {
    type: String,
    trim: true,
    default: '',
  },
  dateKey: {
    type: String, // Format: YYYY-MM-DD
    required: true,
    index: true,
  },
  counterId: {
    type: String,
    trim: true,
    default: 'MAIN',
  },
  method: {
    type: String,
    enum: ['counter_qr', 'qr', 'manual', 'self'],
    default: 'counter_qr',
  },
  checkInTime: {
    type: Date,
    default: Date.now,
    index: true,
  },
}, {
  timestamps: true,
});

// Enforce at most one attendance record per user per calendar day
attendanceSchema.index(
  { user: 1, dateKey: 1 },
  { unique: true, partialFilterExpression: { user: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
