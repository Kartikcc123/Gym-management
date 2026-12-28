const Trainer = require('../models/Trainer');
const { logAdminAction } = require('../middleware/logger');

// @desc    Get all trainers
// @route   GET /api/v1/trainers
// @access  Private (admin, manager, receptionist)
const getTrainers = async (req, res) => {
  try {
    const trainers = await Trainer.find().sort({ createdAt: -1 });
    const activeTrainers = trainers.filter((t) => t.status === 'Active').length;
    const totalSessions = trainers.reduce((sum, t) => sum + (t.sessionsThisMonth || 0), 0);

    return res.status(200).json({
      success: true,
      trainers,
      summary: {
        activeTrainers,
        totalSessions,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Add a new trainer
// @route   POST /api/v1/trainers
// @access  Private (admin, manager)
const createTrainer = async (req, res) => {
  try {
    const {
      name,
      email = '',
      phone = '',
      specialty,
      activeClients = 0,
      sessionsThisMonth = 0,
      commission = 0,
      rating = 5.0,
      status = 'Active',
      schedule = 'Mon-Sat, 6:00 AM - 2:00 PM',
    } = req.body;

    if (!name || !specialty) {
      return res.status(400).json({ message: 'Trainer name and specialty are required' });
    }

    const trainer = await Trainer.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      specialty: specialty.trim(),
      activeClients: Number(activeClients) || 0,
      sessionsThisMonth: Number(sessionsThisMonth) || 0,
      commission: Number(commission) || 0,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      status,
      schedule,
    });

    await logAdminAction(req, 'TRAINER_CREATED', trainer._id.toString(), { name: trainer.name });

    return res.status(201).json({ success: true, trainer });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Update a trainer
// @route   PUT /api/v1/trainers/:id
// @access  Private (admin, manager)
const updateTrainer = async (req, res) => {
  try {
    const trainer = await Trainer.findById(req.params.id);
    if (!trainer) {
      return res.status(404).json({ message: 'Trainer not found' });
    }

    const fields = [
      'name',
      'email',
      'phone',
      'specialty',
      'activeClients',
      'sessionsThisMonth',
      'commission',
      'rating',
      'status',
      'schedule',
    ];

    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        trainer[field] = req.body[field];
      }
    });

    const updated = await trainer.save();
    return res.status(200).json({ success: true, trainer: updated });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete a trainer
// @route   DELETE /api/v1/trainers/:id
// @access  Private (admin)
const deleteTrainer = async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndDelete(req.params.id);
    if (!trainer) {
      return res.status(404).json({ message: 'Trainer not found' });
    }
    await logAdminAction(req, 'TRAINER_DELETED', req.params.id, { name: trainer.name });
    return res.status(200).json({ success: true, message: 'Trainer removed' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTrainers,
  createTrainer,
  updateTrainer,
  deleteTrainer,
};
