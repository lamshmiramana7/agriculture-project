const express = require('express');
const router = express.Router();
const dataController = require('../controllers/dataController');
const authMiddleware = require('../middleware/authMiddleware');

// Public endpoint for IoT simulation data ingestion
router.post('/sensor-data', dataController.addSensorData);
router.post('/sensor-data/batch', dataController.addSensorDataBatch);

// Protected endpoints for farmers to view analytics and manage irrigation
router.get('/sensor-data/:sensor_id', authMiddleware, dataController.getSensorDataHistory);
router.get('/alerts', authMiddleware, dataController.getAlerts);
router.post('/irrigation/toggle', authMiddleware, dataController.toggleIrrigation);
router.get('/irrigation/:field_id', authMiddleware, dataController.getIrrigationHistory);
router.get('/dashboard-summary', authMiddleware, dataController.getDashboardSummary);

module.exports = router;
