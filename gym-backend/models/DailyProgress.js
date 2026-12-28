const mongoose = require('mongoose');

const dailyProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    completedDietIds: [{ type: String }],
    completedExerciseIds: [{ type: String }],
  },
  {
    timestamps: true,
  }
);

dailyProgressSchema.index({ user: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('DailyProgress', dailyProgressSchema);
