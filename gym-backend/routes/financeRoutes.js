const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getFinanceSummary,
  recordTransaction,
  updateTransactionStatus,
} = require('../controllers/financeController');

router.use(protect);

router.get('/summary', authorize('admin', 'manager'), getFinanceSummary);
router.post('/transactions', authorize('admin', 'manager'), recordTransaction);
router.put('/transactions/:id', authorize('admin', 'manager'), updateTransactionStatus);

module.exports = router;
