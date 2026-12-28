const User = require('../models/User');
const Member = require('../models/Member');
const { formatUserResponse } = require('../utils/formatUser');

// @desc    Get logged-in user's profile
// @route   GET /api/v1/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    return res.status(200).json({
      success: true,
      user: formatUserResponse(user),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update logged-in user's profile
// @route   PUT /api/v1/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, profile } = req.body;

    if (typeof name === 'string' && name.trim()) {
      user.name = name.trim();
    }

    if (profile && typeof profile === 'object') {
      const nextProfile = {
        age: user.profile?.age,
        height: user.profile?.height,
        weight: user.profile?.weight,
        goal: user.profile?.goal || 'General Fitness',
        phone: user.profile?.phone || '',
        avatar: user.profile?.avatar || '',
      };

      if (profile.age !== undefined && profile.age !== '') {
        const age = Number(profile.age);
        if (Number.isNaN(age) || age < 10 || age > 120) {
          return res.status(400).json({ message: 'Age must be between 10 and 120' });
        }
        nextProfile.age = age;
      }

      if (profile.height !== undefined && profile.height !== '') {
        const height = Number(profile.height);
        if (Number.isNaN(height) || height < 50 || height > 300) {
          return res.status(400).json({ message: 'Height must be between 50 and 300 cm' });
        }
        nextProfile.height = height;
      }

      if (profile.weight !== undefined && profile.weight !== '') {
        const weight = Number(profile.weight);
        if (Number.isNaN(weight) || weight < 20 || weight > 400) {
          return res.status(400).json({ message: 'Weight must be between 20 and 400 kg' });
        }
        nextProfile.weight = weight;
      }

      if (typeof profile.goal === 'string') {
        nextProfile.goal = profile.goal.trim() || 'General Fitness';
      }

      if (typeof profile.phone === 'string') {
        nextProfile.phone = profile.phone.trim();
      }

      if (typeof profile.avatar === 'string') {
        if (profile.avatar.length > 700000) {
          return res.status(400).json({ message: 'Profile image is too large. Please choose a smaller image.' });
        }
        nextProfile.avatar = profile.avatar;
      }

      user.profile = nextProfile;
    }

    const updatedUser = await user.save();

    // Sync updated name & profile photo into Member directory so Admin cards reflect it immediately
    await Member.updateMany(
      { $or: [{ user: updatedUser._id }, ...(updatedUser.email ? [{ email: updatedUser.email.toLowerCase() }] : [])] },
      {
        $set: {
          name: updatedUser.name,
          ...(updatedUser.profile?.avatar ? { photo: updatedUser.profile.avatar } : {}),
        },
      }
    ).catch(() => {});

    return res.status(200).json({
      success: true,
      user: formatUserResponse(updatedUser),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
};
