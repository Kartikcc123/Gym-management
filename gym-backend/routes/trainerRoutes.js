const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
} = require('../controllers/trainerController');

router.use(protect);

router.route('/')
  .get(authorize('admin', 'manager', 'receptionist'), getTrainers)
  .post(authorize('admin', 'manager'), createTrainer);

router.route('/:id')
  .put(authorize('admin', 'manager'), updateTrainer)
  .delete(authorize('admin'), deleteTrainer);

module.exports = router;
