const crypto = require('crypto');
const Equipment = require('../models/Equipment');
const { logAdminAction } = require('../middleware/logger');

// @desc    Get all equipment and maintenance logs
// @route   GET /api/v1/equipment
// @access  Private (admin, manager, receptionist)
const getEquipment = async (req, res) => {
  try {
    const { filter = 'All Equipment' } = req.query;
    const query = {};

    if (filter === 'Cardio' || filter === 'Strength' || filter === 'Free Weights' || filter === 'Accessories') {
      query.category = filter;
    } else if (filter === 'Maintenance Needed') {
      query.status = { $in: ['Maintenance', 'Out of Service'] };
    }

    const [equipment, allAssets] = await Promise.all([
      Equipment.find(query).sort({ createdAt: -1 }),
      Equipment.find().select('name assetCode maintenanceLogs'),
    ]);

    const maintenanceLogs = allAssets
      .flatMap((asset) =>
        (asset.maintenanceLogs || []).map((log) => ({
          _id: log._id,
          assetId: asset._id,
          assetName: asset.name,
          assetCode: asset.assetCode,
          issue: log.issue,
          technician: log.technician,
          cost: log.cost,
          date: log.date,
          resolved: log.resolved,
        }))
      )
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    return res.status(200).json({
      success: true,
      equipment,
      totalCount: allAssets.length,
      maintenanceLogs,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Add new equipment asset
// @route   POST /api/v1/equipment
// @access  Private (admin, manager)
const createEquipment = async (req, res) => {
  try {
    const { name, category = 'Strength', status = 'Operational', issue = '', nextService } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Equipment name is required' });
    }

    const now = new Date();
    const defaultNextService = new Date(now);
    defaultNextService.setMonth(defaultNextService.getMonth() + 3);

    const codeSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const initialLogs =
      status !== 'Operational' && issue
        ? [{ issue, technician: 'Assigned Technician', cost: 0, date: now, resolved: false }]
        : [];

    const asset = await Equipment.create({
      assetCode: `AST-${codeSuffix}`,
      name: name.trim(),
      category,
      status,
      issue: status === 'Operational' ? '' : issue,
      lastService: now,
      nextService: nextService ? new Date(nextService) : defaultNextService,
      maintenanceLogs: initialLogs,
    });

    await logAdminAction(req, 'EQUIPMENT_ADDED', asset._id.toString(), { name: asset.name });

    return res.status(201).json({ success: true, equipment: asset });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Report maintenance issue on an asset
// @route   POST /api/v1/equipment/:id/maintenance
// @access  Private (admin, manager)
const reportMaintenance = async (req, res) => {
  try {
    const asset = await Equipment.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    const { issue = 'Routine inspection required', technician = 'In-House Tech', cost = 0 } = req.body;

    asset.status = 'Maintenance';
    asset.issue = issue;
    asset.maintenanceLogs.push({
      issue,
      technician,
      cost: Number(cost) || 0,
      date: new Date(),
      resolved: false,
    });

    await asset.save();
    return res.status(200).json({ success: true, equipment: asset });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Resolve maintenance and mark equipment operational
// @route   PUT /api/v1/equipment/:id/resolve
// @access  Private (admin, manager)
const resolveMaintenance = async (req, res) => {
  try {
    const asset = await Equipment.findById(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Equipment not found' });
    }

    const now = new Date();
    const nextService = new Date(now);
    nextService.setMonth(nextService.getMonth() + 3);

    const { technician, cost } = req.body || {};

    if (asset.maintenanceLogs.length > 0) {
      const lastUnresolved = [...asset.maintenanceLogs].reverse().find((l) => !l.resolved);
      if (lastUnresolved) {
        lastUnresolved.resolved = true;
        if (technician) lastUnresolved.technician = technician;
        if (cost !== undefined && cost !== '') lastUnresolved.cost = Number(cost) || 0;
      }
    } else if (asset.issue) {
      asset.maintenanceLogs.push({
        issue: asset.issue,
        technician: technician || 'In-House Tech',
        cost: Number(cost) || 0,
        date: now,
        resolved: true,
      });
    }

    asset.status = 'Operational';
    asset.issue = '';
    asset.lastService = now;
    asset.nextService = nextService;

    await asset.save();
    await logAdminAction(req, 'EQUIPMENT_RESOLVED', asset._id.toString(), { name: asset.name });

    return res.status(200).json({ success: true, equipment: asset });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

// @desc    Delete equipment asset
// @route   DELETE /api/v1/equipment/:id
// @access  Private (admin)
const deleteEquipment = async (req, res) => {
  try {
    const asset = await Equipment.findByIdAndDelete(req.params.id);
    if (!asset) {
      return res.status(404).json({ message: 'Equipment not found' });
    }
    return res.status(200).json({ success: true, message: 'Equipment removed' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getEquipment,
  createEquipment,
  reportMaintenance,
  resolveMaintenance,
  deleteEquipment,
};
