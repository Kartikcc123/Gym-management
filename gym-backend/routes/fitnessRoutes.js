const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
  getAssignedPlan,
  toggleDietItem,
  toggleWorkoutExercise,
  getMemberReport,
  getMemberStats,
  getWorkouts,
  addWorkout,
  toggleWorkout,
  deleteWorkout,
  getTodayMeals,
  addMeal,
  deleteMeal,
} = require('../controllers/fitnessController');

router.use(protect);

// Admin-assigned Diet & Workout Plan + Date-wise Ticks + Summary Report
router.get('/plan', getAssignedPlan);
router.put('/diet/toggle', toggleDietItem);
router.put('/workout/toggle', toggleWorkoutExercise);
router.get('/report', getMemberReport);
router.get('/stats', getMemberStats);

// Legacy endpoints
router.route('/workouts').get(getWorkouts).post(addWorkout);
router.put('/workouts/:id/toggle', toggleWorkout);
router.delete('/workouts/:id', deleteWorkout);

router.route('/meals').get(getTodayMeals).post(addMeal);
router.delete('/meals/:id', deleteMeal);

module.exports = router;
