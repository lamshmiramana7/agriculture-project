const express = require('express');
const cors = require('cors');
const path = require('path');
const { sequelize } = require('./models');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const fieldRoutes = require('./routes/fields');
const sensorRoutes = require('./routes/sensors');
const dataRoutes = require('./routes/data');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/fields', fieldRoutes);
app.use('/api/sensors', sensorRoutes);
app.use('/api', dataRoutes);

// Health check / welcome route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Smart Agriculture Management System API',
    status: 'Running',
    database: sequelize.options.dialect
  });
});

// Database Synchronization and Server Start
const startServer = async () => {
  try {
    // Sync all models to database (creates tables if they do not exist)
    // Using alter: false to avoid FK constraint errors when dropping/recreating tables
    await sequelize.sync({ alter: false });
    console.log('Database synced successfully.');

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to connect to the database or start server:', error);
    process.exit(1);
  }
};

startServer();
