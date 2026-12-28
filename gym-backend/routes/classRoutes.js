const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getClasses,
  createClass,
  bookClass,
  cancelBooking,
  deleteClass,
} = require('../controllers/classController');

router.use(protect);

router.route('/')
  .get(getClasses)
  .post(authorize('admin', 'manager', 'trainer'), createClass);

router.route('/:id/book')
  .post(bookClass)
  .delete(cancelBooking);

router.delete('/:id', authorize('admin', 'manager'), deleteClass);

module.exports = router;
