const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { subscribePlan, getMyPayments } = require('../controllers/paymentController');

router.post('/subscribe', protect, subscribePlan);
router.get('/my', protect, getMyPayments);

module.exports = router;
