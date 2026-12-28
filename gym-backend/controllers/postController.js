const Post = require('../models/Post');

const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') + '-' + Date.now().toString().slice(-4);

// @desc    Get all blog posts (public)
// @route   GET /api/v1/posts
// @access  Public
const getPosts = async (req, res) => {
  try {
    const filter = {};
    if (req.query.category && req.query.category !== 'All') {
      filter.category = req.query.category;
    }

    const posts = await Post.find(filter)
      .populate('author', 'name')
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, posts });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create a blog post
// @route   POST /api/v1/posts
// @access  Private (admin, manager, trainer)
const createPost = async (req, res) => {
  try {
    const { title, category = 'Workout', content, image = '', readTime = '5 min' } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const post = await Post.create({
      title: title.trim(),
      slug: slugify(title),
      category,
      content: content.trim(),
      image:
        image.trim() ||
        'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800&q=80',
      readTime: readTime || '5 min',
      author: req.user._id,
    });

    return res.status(201).json({ success: true, post });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a blog post
// @route   DELETE /api/v1/posts/:id
// @access  Private (admin, manager)
const deletePost = async (req, res) => {
  try {
    const deleted = await Post.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Post not found' });
    }
    return res.status(200).json({ success: true, message: 'Post deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getPosts,
  createPost,
  deletePost,
};
