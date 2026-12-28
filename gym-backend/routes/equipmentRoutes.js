const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getEquipment,
  createEquipment,
  reportMaintenance,
  resolveMaintenance,
  deleteEquipment,
} = require('../controllers/equipmentController');

router.use(protect);

router.route('/')
  .get(authorize('admin', 'manager', 'receptionist'), getEquipment)
  .post(authorize('admin', 'manager'), createEquipment);

router.post('/:id/maintenance', authorize('admin', 'manager'), reportMaintenance);
router.put('/:id/resolve', authorize('admin', 'manager'), resolveMaintenance);
router.delete('/:id', authorize('admin'), deleteEquipment);

module.exports = router;
