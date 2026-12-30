const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const Trainer = require('../models/Trainer');
const {
  getTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
} = require('../controllers/trainerController');

// Public: must stay ABOVE router.use(protect)
router.get('/public', async (req, res, next) => {
  try {
    const trainers = await Trainer.find().select(
      'name specialty rating schedule status activeClients'
    );
    res.json(trainers);
  } catch (err) {
    next(err);
  }
});

router.use(protect);

router.route('/')
  .get(authorize('admin', 'manager', 'receptionist'), getTrainers)
  .post(authorize('admin', 'manager'), createTrainer);

router.route('/:id')
  .put(authorize('admin', 'manager'), updateTrainer)
  .delete(authorize('admin'), deleteTrainer);

module.exports = router;