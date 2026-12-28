const mongoose = require('mongoose');

const maintenanceEntrySchema = new mongoose.Schema({
  issue: { type: String, required: true, trim: true },
  technician: { type: String, default: 'In-House Tech', trim: true },
  cost: { type: Number, default: 0, min: 0 },
  date: { type: Date, default: Date.now },
  resolved: { type: Boolean, default: false },
});

const equipmentSchema = new mongoose.Schema({
  assetCode: {
    type: String,
    unique: true,
    sparse: true,
  },
  name: {
    type: String,
    required: [true, 'Equipment name is required'],
    trim: true,
  },
  category: {
    type: String,
    enum: ['Cardio', 'Strength', 'Free Weights', 'Accessories'],
    default: 'Strength',
  },
  status: {
    type: String,
    enum: ['Operational', 'Maintenance', 'Out of Service'],
    default: 'Operational',
  },
  issue: {
    type: String,
    default: '',
  },
  lastService: {
    type: Date,
    default: Date.now,
  },
  nextService: {
    type: Date,
  },
  maintenanceLogs: [maintenanceEntrySchema],
}, {
  timestamps: true,
});

module.exports = mongoose.model('Equipment', equipmentSchema);
