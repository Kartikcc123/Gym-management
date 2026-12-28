const GymClass = require('../models/GymClass');
const { logAdminAction } = require('../middleware/logger');

const formatClass = (cls, userId) => {
  const bookedCount = cls.bookings?.length || 0;
  const isBooked = userId
    ? cls.bookings.some((b) => String(b.user) === String(userId))
    : false;
  return {
    _id: cls._id,
    title: cls.title,
    instructor: cls.instructor,
    category: cls.category,
    scheduleTime: cls.scheduleTime,
    durationMins: cls.durationMins,
    capacity: cls.capacity,
    location: cls.location,
    bookedCount,
    spotsLeft: Math.max(0, cls.capacity - bookedCount),
    isBooked,
    bookings: cls.bookings,
  };
};

// @desc    List scheduled gym classes
// @route   GET /api/v1/classes
// @access  Private
const getClasses = async (req, res) => {
  try {
    const classes = await GymClass.find().sort({ scheduleTime: 1 });
    return res.status(200).json({
      success: true,
      classes: classes.map((c) => formatClass(c, req.user?._id)),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Create a scheduled class
// @route   POST /api/v1/classes
// @access  Private (admin, manager, trainer)
const createClass = async (req, res) => {
  try {
    const {
      title,
      instructor,
      category = 'Strength',
      scheduleTime,
      durationMins = 60,
      capacity = 20,
      location = 'Main Studio',
    } = req.body;

    if (!title || !instructor || !scheduleTime) {
      return res.status(400).json({ message: 'Title, instructor, and schedule time are required' });
    }

    const gymClass = await GymClass.create({
      title: title.trim(),
      instructor: instructor.trim(),
      category,
      scheduleTime: new Date(scheduleTime),
      durationMins: Number(durationMins) || 60,
      capacity: Number(capacity) || 20,
      location: location.trim() || 'Main Studio',
    });

    await logAdminAction(req, 'CLASS_CREATED', gymClass._id.toString(), { title: gymClass.title });

    return res.status(201).json({
      success: true,
      gymClass: formatClass(gymClass, req.user?._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Book a spot in a class
// @route   POST /api/v1/classes/:id/book
// @access  Private
const bookClass = async (req, res) => {
  try {
    const gymClass = await GymClass.findById(req.params.id);
    if (!gymClass) {
      return res.status(404).json({ message: 'Class not found' });
    }

    const alreadyBooked = gymClass.bookings.some((b) => String(b.user) === String(req.user._id));
    if (alreadyBooked) {
      return res.status(400).json({ message: 'You have already booked this class' });
    }

    if (gymClass.bookings.length >= gymClass.capacity) {
      return res.status(400).json({ message: 'This class is full' });
    }

    gymClass.bookings.push({
      user: req.user._id,
      userName: req.user.name,
      bookedAt: new Date(),
    });
    await gymClass.save();

    return res.status(200).json({
      success: true,
      message: 'Class booked successfully',
      gymClass: formatClass(gymClass, req.user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Cancel class booking
// @route   DELETE /api/v1/classes/:id/book
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const gymClass = await GymClass.findById(req.params.id);
    if (!gymClass) {
      return res.status(404).json({ message: 'Class not found' });
    }

    gymClass.bookings = gymClass.bookings.filter((b) => String(b.user) !== String(req.user._id));
    await gymClass.save();

    return res.status(200).json({
      success: true,
      message: 'Booking cancelled',
      gymClass: formatClass(gymClass, req.user._id),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a class
// @route   DELETE /api/v1/classes/:id
// @access  Private (admin, manager)
const deleteClass = async (req, res) => {
  try {
    const deleted = await GymClass.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Class not found' });
    }
    return res.status(200).json({ success: true, message: 'Class deleted' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getClasses,
  createClass,
  bookClass,
  cancelBooking,
  deleteClass,
};
