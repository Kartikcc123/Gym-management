const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { getPosts, createPost, deletePost } = require('../controllers/postController');

router.route('/')
  .get(getPosts)
  .post(protect, authorize('admin', 'manager', 'trainer'), createPost);

router.delete('/:id', protect, authorize('admin', 'manager'), deletePost);

module.exports = router;
