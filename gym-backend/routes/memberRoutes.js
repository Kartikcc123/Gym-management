const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const {
  getMembers,
  getMemberPlan,
  updateMemberDiet,
  updateMemberWorkout,
  createMember,
  updateMember,
  renewMember,
  checkInMember,
  deleteMember,
} = require('../controllers/memberController');

router.use(protect);

router.route('/')
  .get(authorize('admin', 'manager', 'receptionist'), getMembers)
  .post(authorize('admin', 'manager', 'receptionist'), createMember);

router.route('/:id')
  .put(authorize('admin', 'manager'), updateMember)
  .delete(authorize('admin'), deleteMember);

router.get('/:id/plan', authorize('admin', 'manager', 'trainer'), getMemberPlan);
router.put('/:id/diet', authorize('admin', 'manager', 'trainer'), updateMemberDiet);
router.put('/:id/workout', authorize('admin', 'manager', 'trainer'), updateMemberWorkout);

router.put('/:id/renew', authorize('admin', 'manager', 'receptionist'), renewMember);
router.put('/:id/checkin', authorize('admin', 'manager', 'receptionist'), checkInMember);

module.exports = router;
