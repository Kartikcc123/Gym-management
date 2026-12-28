const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  scanCounterQr,
  checkIn,
  getMyAttendance,
  getAdminAttendance,
  getTodayAttendance,
} = require('../controllers/attendanceController');

router.use(protect);

router.post('/scan', scanCounterQr);
router.post('/checkin', checkIn);
router.get('/my', getMyAttendance);
router.get('/admin', authorize('admin', 'manager', 'receptionist'), getAdminAttendance);
router.get('/today', authorize('admin', 'manager', 'receptionist'), getTodayAttendance);

module.exports = router;
