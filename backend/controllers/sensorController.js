const { Sensor, Field } = require('../models');

exports.getSensors = async (req, res) => {
  try {
    // Find all fields owned by the farmer
    const fields = await Field.findAll({
      where: { farmer_id: req.user.farmer_id },
      attributes: ['field_id']
    });

    const fieldIds = fields.map(f => f.field_id);

    // Find all sensors linked to these fields
    const sensors = await Sensor.findAll({
      where: { field_id: fieldIds },
      include: [{ model: Field, attributes: ['name', 'crop_type'] }],
      order: [['created_at', 'DESC']]
    });

    res.json(sensors);
  } catch (error) {
    console.error('Error fetching sensors:', error);
    res.status(500).json({ error: 'Server error fetching sensors.' });
  }
};

exports.createSensor = async (req, res) => {
  try {
    const { sensor_id, field_id, type, status } = req.body;

    if (!sensor_id || !type) {
      return res.status(400).json({ error: 'Sensor ID and Type are required.' });
    }

    // If field_id is provided, verify ownership
    if (field_id) {
      const field = await Field.findOne({
        where: { field_id, farmer_id: req.user.farmer_id }
      });
      if (!field) {
        return res.status(404).json({ error: 'Target field not found or unauthorized.' });
      }
    }

    // Check if sensor ID already exists
    const existingSensor = await Sensor.findByPk(sensor_id);
    if (existingSensor) {
      return res.status(400).json({ error: 'Sensor ID already registered.' });
    }

    const sensor = await Sensor.create({
      sensor_id,
      field_id: field_id || null,
      type,
      status: status || 'active'
    });

    res.status(201).json(sensor);
  } catch (error) {
    console.error('Error creating sensor:', error);
    res.status(500).json({ error: 'Server error registering sensor.' });
  }
};

exports.updateSensor = async (req, res) => {
  try {
    const { field_id, type, status } = req.body;
    const { id } = req.params;

    // Find sensor
    const sensor = await Sensor.findByPk(id);
    if (!sensor) {
      return res.status(404).json({ error: 'Sensor not found.' });
    }

    // Verify ownership of the current field (if assigned)
    if (sensor.field_id) {
      const currentField = await Field.findOne({
        where: { field_id: sensor.field_id, farmer_id: req.user.farmer_id }
      });
      if (!currentField) {
        return res.status(403).json({ error: 'Unauthorized to modify this sensor.' });
      }
    }

    // If assigning to a new field, verify ownership of new field
    if (field_id) {
      const newField = await Field.findOne({
        where: { field_id, farmer_id: req.user.farmer_id }
      });
      if (!newField) {
        return res.status(404).json({ error: 'New field not found or unauthorized.' });
      }
    }

    await sensor.update({
      field_id: field_id !== undefined ? field_id : sensor.field_id,
      type: type || sensor.type,
      status: status || sensor.status
    });

    res.json(sensor);
  } catch (error) {
    console.error('Error updating sensor:', error);
    res.status(500).json({ error: 'Server error updating sensor.' });
  }
};

exports.deleteSensor = async (req, res) => {
  try {
    const { id } = req.params;

    const sensor = await Sensor.findByPk(id);
    if (!sensor) {
      return res.status(404).json({ error: 'Sensor not found.' });
    }

    // Verify ownership of field
    if (sensor.field_id) {
      const field = await Field.findOne({
        where: { field_id: sensor.field_id, farmer_id: req.user.farmer_id }
      });
      if (!field) {
        return res.status(403).json({ error: 'Unauthorized to delete this sensor.' });
      }
    }

    await sensor.destroy();
    res.json({ message: 'Sensor removed successfully.' });
  } catch (error) {
    console.error('Error deleting sensor:', error);
    res.status(500).json({ error: 'Server error removing sensor.' });
  }
};
