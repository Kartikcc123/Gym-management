const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getSystemStats,
  globalSearch,
  getAuditLogs,
  banUser,
  getAdminReport,
} = require('../controllers/adminController');

router.use(protect);

router.get('/stats', authorize('admin', 'manager'), getSystemStats);
router.get('/report', authorize('admin', 'manager'), getAdminReport);
router.get('/global-search', authorize('admin', 'manager'), globalSearch);
router.get('/audit-logs', authorize('admin', 'manager'), getAuditLogs);
router.put('/users/:id/ban', authorize('admin'), banUser);

module.exports = router;
