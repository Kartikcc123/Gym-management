const mongoose = require('mongoose');

const WEEK_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const DEFAULT_WORKOUT_SCHEDULE = [
  { day: 'Monday', focus: 'Chest & Triceps', exercises: [] },
  { day: 'Tuesday', focus: 'Back & Biceps', exercises: [] },
  { day: 'Wednesday', focus: 'Leg Day', exercises: [] },
  { day: 'Thursday', focus: 'Shoulders & Traps', exercises: [] },
  { day: 'Friday', focus: 'Arms & Core', exercises: [] },
  { day: 'Saturday', focus: 'Cardio & Conditioning', exercises: [] },
  { day: 'Sunday', focus: 'Rest Day', exercises: [] },
];

const dietItemSchema = new mongoose.Schema({
  mealTime: {
    type: String,
    default: 'Breakfast',
    trim: true,
  },
  time: {
    type: String,
    default: '',
    trim: true,
  },
  title: {
    type: String,
    required: [true, 'Meal title is required'],
    trim: true,
  },
  calories: { type: Number, default: 0, min: 0 },
  protein: { type: Number, default: 0, min: 0 },
  carbs: { type: Number, default: 0, min: 0 },
  fats: { type: Number, default: 0, min: 0 },
  notes: { type: String, default: '', trim: true },
});

const workoutExerciseSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Exercise name is required'],
    trim: true,
  },
  sets: {
    type: String,
    default: '3x10',
    trim: true,
  },
  notes: {
    type: String,
    default: '',
    trim: true,
  },
});

const workoutDaySchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: WEEK_DAYS,
      required: true,
    },
    focus: {
      type: String,
      default: 'Rest Day',
      trim: true,
    },
    exercises: [workoutExerciseSchema],
  },
  { _id: false }
);

const memberPlanSchema = new mongoose.Schema(
  {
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
    dietPlan: [dietItemSchema],
    workoutSchedule: {
      type: [workoutDaySchema],
      default: () => DEFAULT_WORKOUT_SCHEDULE.map((d) => ({ ...d, exercises: [] })),
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('MemberPlan', memberPlanSchema);
module.exports.WEEK_DAYS = WEEK_DAYS;
module.exports.DEFAULT_WORKOUT_SCHEDULE = DEFAULT_WORKOUT_SCHEDULE;
