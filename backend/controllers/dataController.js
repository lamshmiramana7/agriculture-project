const { Sensor, SensorData, Irrigation, Field } = require('../models');
const { Op } = require('sequelize');

// 1. Ingest IoT Sensor Data (POST /api/sensor-data)
exports.addSensorData = async (req, res) => {
  try {
    const { sensor_id, value } = req.body;

    if (!sensor_id || value === undefined) {
      return res.status(400).json({ error: 'Sensor ID and Value are required.' });
    }

    // Find the sensor
    const sensor = await Sensor.findByPk(sensor_id);
    if (!sensor) {
      return res.status(404).json({ error: `Sensor ${sensor_id} not registered.` });
    }

    // Save sensor data point
    const dataPoint = await SensorData.create({
      sensor_id,
      value: parseFloat(value),
      timestamp: new Date()
    });

    let automationLogs = [];

    // Run automated irrigation logic if the sensor is assigned to a field
    if (sensor.field_id && sensor.status === 'active') {
      const fieldId = sensor.field_id;
      
      // Get field details
      const field = await Field.findByPk(fieldId);
      
      // Check the latest irrigation status
      const latestIrrigation = await Irrigation.findOne({
        where: { field_id: fieldId },
        order: [['timestamp', 'DESC']]
      });

      const isCurrentlyIrrigating = latestIrrigation ? (latestIrrigation.status === 'ON') : false;

      // Logic based on sensor type
      if (sensor.type === 'soil_moisture') {
        const moistureValue = parseFloat(value);
        
        if (moistureValue < 30.0 && !isCurrentlyIrrigating) {
          // Turn ON irrigation automatically
          await Irrigation.create({
            field_id: fieldId,
            status: 'ON',
            timestamp: new Date()
          });
          automationLogs.push(`Auto-Irrigation triggered ON for Field "${field.name}" (Moisture: ${moistureValue}%)`);
        } else if (moistureValue >= 60.0 && isCurrentlyIrrigating) {
          // Turn OFF irrigation automatically
          await Irrigation.create({
            field_id: fieldId,
            status: 'OFF',
            timestamp: new Date()
          });
          automationLogs.push(`Auto-Irrigation triggered OFF for Field "${field.name}" (Moisture: ${moistureValue}%)`);
        }
      }
    }

    res.status(201).json({
      message: 'Sensor data ingested successfully',
      data: dataPoint,
      automation: automationLogs
    });

  } catch (error) {
    console.error('Error adding sensor data:', error);
    res.status(500).json({ error: 'Server error ingesting sensor data.' });
  }
};

// 1b. Ingest Batch IoT Sensor Data (POST /api/sensor-data/batch)
exports.addSensorDataBatch = async (req, res) => {
  try {
    const { readings } = req.body;

    if (!readings || !Array.isArray(readings)) {
      return res.status(400).json({ error: 'Readings array is required.' });
    }

    const createdPoints = [];
    const automationLogs = [];

    for (const reading of readings) {
      const { sensor_id, value } = reading;
      if (!sensor_id || value === undefined) continue;

      const sensor = await Sensor.findByPk(sensor_id);
      if (!sensor) continue;

      const dataPoint = await SensorData.create({
        sensor_id,
        value: parseFloat(value),
        timestamp: new Date()
      });
      createdPoints.push(dataPoint);

      if (sensor.field_id && sensor.status === 'active' && sensor.type === 'soil_moisture') {
        const fieldId = sensor.field_id;
        const field = await Field.findByPk(fieldId);
        
        const latestIrrigation = await Irrigation.findOne({
          where: { field_id: fieldId },
          order: [['timestamp', 'DESC']]
        });

        const isCurrentlyIrrigating = latestIrrigation ? (latestIrrigation.status === 'ON') : false;
        const moistureValue = parseFloat(value);

        if (moistureValue < 30.0 && !isCurrentlyIrrigating) {
          await Irrigation.create({
            field_id: fieldId,
            status: 'ON',
            timestamp: new Date()
          });
          automationLogs.push(`Auto-Irrigation triggered ON for Field "${field.name}" (Moisture: ${moistureValue}%)`);
        } else if (moistureValue >= 60.0 && isCurrentlyIrrigating) {
          await Irrigation.create({
            field_id: fieldId,
            status: 'OFF',
            timestamp: new Date()
          });
          automationLogs.push(`Auto-Irrigation triggered OFF for Field "${field.name}" (Moisture: ${moistureValue}%)`);
        }
      }
    }

    res.status(201).json({
      message: `${createdPoints.length} sensor data points ingested successfully`,
      automation: automationLogs
    });
  } catch (error) {
    console.error('Error adding batch sensor data:', error);
    res.status(500).json({ error: 'Server error ingesting batch sensor data.' });
  }
};

// 2. Fetch sensor history (GET /api/sensor-data/:sensor_id)
exports.getSensorDataHistory = async (req, res) => {
  try {
    const { sensor_id } = req.params;
    const limit = parseInt(req.query.limit) || 50;

    const data = await SensorData.findAll({
      where: { sensor_id },
      order: [['timestamp', 'DESC']],
      limit: limit
    });

    res.json(data.reverse()); // Return in chronological order
  } catch (error) {
    console.error('Error fetching sensor history:', error);
    res.status(500).json({ error: 'Server error fetching sensor history.' });
  }
};

// 3. Get Active Alerts (GET /api/alerts)
exports.getAlerts = async (req, res) => {
  try {
    // Find all fields owned by farmer
    const fields = await Field.findAll({
      where: { farmer_id: req.user.farmer_id },
      include: [{ model: Sensor }]
    });

    const alerts = [];

    for (const field of fields) {
      for (const sensor of field.Sensors) {
        if (sensor.status !== 'active') continue;

        // Get the latest reading for this sensor
        const latestReading = await SensorData.findOne({
          where: { sensor_id: sensor.sensor_id },
          order: [['timestamp', 'DESC']]
        });

        if (latestReading) {
          const val = latestReading.value;
          const time = latestReading.timestamp;

          if (sensor.type === 'soil_moisture' && val < 30.0) {
            alerts.push({
              alert_id: `alert-moist-${sensor.sensor_id}`,
              field_id: field.field_id,
              field_name: field.name,
              sensor_id: sensor.sensor_id,
              type: 'soil_moisture',
              value: val,
              severity: 'danger',
              message: `Critical: Soil moisture is low (${val.toFixed(1)}%) in ${field.name}. Automated irrigation triggered.`,
              timestamp: time
            });
          } else if (sensor.type === 'temperature' && val > 40.0) {
            alerts.push({
              alert_id: `alert-temp-${sensor.sensor_id}`,
              field_id: field.field_id,
              field_name: field.name,
              sensor_id: sensor.sensor_id,
              type: 'temperature',
              value: val,
              severity: 'warning',
              message: `Warning: High temperature detected (${val.toFixed(1)}°C) in ${field.name}!`,
              timestamp: time
            });
          } else if (sensor.type === 'ph_level' && (val < 5.5 || val > 7.5)) {
            const condition = val < 5.5 ? 'acidic' : 'alkaline';
            alerts.push({
              alert_id: `alert-ph-${sensor.sensor_id}`,
              field_id: field.field_id,
              field_name: field.name,
              sensor_id: sensor.sensor_id,
              type: 'ph_level',
              value: val,
              severity: 'warning',
              message: `Warning: Soil is too ${condition} (pH: ${val.toFixed(2)}) in ${field.name}!`,
              timestamp: time
            });
          }
        }
      }
    }

    // Sort alerts by timestamp descending
    alerts.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    res.json(alerts);
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Server error fetching alerts.' });
  }
};

// 4. Manually Toggle Irrigation (POST /api/irrigation/toggle)
exports.toggleIrrigation = async (req, res) => {
  try {
    const { field_id, status } = req.body;

    if (!field_id || !status) {
      return res.status(400).json({ error: 'Field ID and Status (ON/OFF) are required.' });
    }

    // Verify field belongs to farmer
    const field = await Field.findOne({
      where: { field_id, farmer_id: req.user.farmer_id }
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found or unauthorized.' });
    }

    // Add manual log
    const log = await Irrigation.create({
      field_id: parseInt(field_id),
      status: status,
      timestamp: new Date()
    });

    res.status(201).json({
      message: `Irrigation successfully turned ${status} manually.`,
      data: log
    });
  } catch (error) {
    console.error('Error toggling irrigation:', error);
    res.status(500).json({ error: 'Server error toggling irrigation.' });
  }
};

// 5. Get Irrigation logs (GET /api/irrigation/:field_id)
exports.getIrrigationHistory = async (req, res) => {
  try {
    const { field_id } = req.params;

    // Verify ownership
    const field = await Field.findOne({
      where: { field_id, farmer_id: req.user.farmer_id }
    });

    if (!field) {
      return res.status(404).json({ error: 'Field not found or unauthorized.' });
    }

    const history = await Irrigation.findAll({
      where: { field_id },
      order: [['timestamp', 'DESC']],
      limit: 30
    });

    res.json(history);
  } catch (error) {
    console.error('Error fetching irrigation history:', error);
    res.status(500).json({ error: 'Server error fetching irrigation history.' });
  }
};

// 6. Get Dashboard Live Summary (GET /api/dashboard-summary)
exports.getDashboardSummary = async (req, res) => {
  try {
    // Get all fields
    const fields = await Field.findAll({
      where: { farmer_id: req.user.farmer_id },
      include: [{ model: Sensor }]
    });

    const summaryFields = [];
    let totalArea = 0;
    let activeSensorsCount = 0;

    for (const field of fields) {
      totalArea += parseFloat(field.area);
      
      const fieldSensors = [];
      let currentMoisture = null;
      let currentTemperature = null;
      let currentHumidity = null;
      let currentPH = null;

      for (const sensor of field.Sensors) {
        if (sensor.status === 'active') activeSensorsCount++;

        // Fetch latest reading
        const latestReading = await SensorData.findOne({
          where: { sensor_id: sensor.sensor_id },
          order: [['timestamp', 'DESC']]
        });

        const readingVal = latestReading ? latestReading.value : null;

        fieldSensors.push({
          sensor_id: sensor.sensor_id,
          type: sensor.type,
          status: sensor.status,
          latest_value: readingVal
        });

        if (latestReading) {
          if (sensor.type === 'soil_moisture') currentMoisture = readingVal;
          if (sensor.type === 'temperature') currentTemperature = readingVal;
          if (sensor.type === 'humidity') currentHumidity = readingVal;
          if (sensor.type === 'ph_level') currentPH = readingVal;
        }
      }

      // Latest irrigation state
      const latestIrrigation = await Irrigation.findOne({
        where: { field_id: field.field_id },
        order: [['timestamp', 'DESC']]
      });

      summaryFields.push({
        field_id: field.field_id,
        name: field.name,
        crop_type: field.crop_type,
        area: field.area,
        irrigation_status: latestIrrigation ? latestIrrigation.status : 'OFF',
        sensors: fieldSensors,
        readings: {
          soil_moisture: currentMoisture,
          temperature: currentTemperature,
          humidity: currentHumidity,
          ph_level: currentPH
        }
      });
    }

    res.json({
      fields_count: fields.length,
      total_area: totalArea,
      active_sensors: activeSensorsCount,
      fields: summaryFields
    });

  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    res.status(500).json({ error: 'Server error fetching dashboard summary.' });
  }
};
