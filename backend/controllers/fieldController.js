const { Field, Sensor } = require('../models');

exports.getFields = async (req, res) => {
  try {
    const fields = await Field.findAll({
      where: { farmer_id: req.user.farmer_id },
      include: [{ model: Sensor }],
      order: [['created_at', 'DESC']]
    });
    res.json(fields);
  } catch (error) {
    console.error('Error fetching fields:', error);
    res.status(500).json({ error: 'Server error fetching fields.' });
  }
};

exports.createField = async (req, res) => {
  try {
    const { name, crop_type, area } = req.body;

    if (!name || !crop_type || !area) {
      return res.status(400).json({ error: 'Name, crop type and area are required.' });
    }

    const field = await Field.create({
      farmer_id: req.user.farmer_id,
      name,
      crop_type,
      area: parseFloat(area)
    });

    res.status(201).json(field);
  } catch (error) {
    console.error('Error creating field:', error);
    res.status(500).json({ error: 'Server error creating field.' });
  }
};

exports.updateField = async (req, res) => {
  try {
    const { name, crop_type, area } = req.body;
    const { id } = req.params;

    const field = await Field.findOne({
      where: { field_id: id, farmer_id: req.user.farmer_id }
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found or unauthorized.' });
    }

    await field.update({
      name: name || field.name,
      crop_type: crop_type || field.crop_type,
      area: area ? parseFloat(area) : field.area
    });

    res.json(field);
  } catch (error) {
    console.error('Error updating field:', error);
    res.status(500).json({ error: 'Server error updating field.' });
  }
};

exports.deleteField = async (req, res) => {
  try {
    const { id } = req.params;

    const field = await Field.findOne({
      where: { field_id: id, farmer_id: req.user.farmer_id }
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found or unauthorized.' });
    }

    await field.destroy();
    res.json({ message: 'Field deleted successfully.' });
  } catch (error) {
    console.error('Error deleting field:', error);
    res.status(500).json({ error: 'Server error deleting field.' });
  }
};
