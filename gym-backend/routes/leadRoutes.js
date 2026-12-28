const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getLeads,
  createLead,
  updateLead,
  convertLead,
  deleteLead,
} = require('../controllers/leadController');

router.use(protect);

router.route('/')
  .get(authorize('admin', 'manager', 'receptionist'), getLeads)
  .post(authorize('admin', 'manager', 'receptionist'), createLead);

router.route('/:id')
  .put(authorize('admin', 'manager', 'receptionist'), updateLead)
  .delete(authorize('admin', 'manager'), deleteLead);

router.put('/:id/convert', authorize('admin', 'manager'), convertLead);

module.exports = router;
