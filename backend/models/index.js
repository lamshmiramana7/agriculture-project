const sequelize = require('../config/database');
const Farmer = require('./Farmer');
const Field = require('./Field');
const Sensor = require('./Sensor');
const SensorData = require('./SensorData');
const Irrigation = require('./Irrigation');

// Farmer <-> Field (One-to-Many)
Farmer.hasMany(Field, { foreignKey: 'farmer_id', onDelete: 'CASCADE' });
Field.belongsTo(Farmer, { foreignKey: 'farmer_id' });

// Field <-> Sensor (One-to-Many)
Field.hasMany(Sensor, { foreignKey: 'field_id', onDelete: 'SET NULL' });
Sensor.belongsTo(Field, { foreignKey: 'field_id' });

// Sensor <-> SensorData (One-to-Many)
Sensor.hasMany(SensorData, { foreignKey: 'sensor_id', onDelete: 'CASCADE' });
SensorData.belongsTo(Sensor, { foreignKey: 'sensor_id' });

// Field <-> Irrigation (One-to-Many)
Field.hasMany(Irrigation, { foreignKey: 'field_id', onDelete: 'CASCADE' });
Irrigation.belongsTo(Field, { foreignKey: 'field_id' });

module.exports = {
  sequelize,
  Farmer,
  Field,
  Sensor,
  SensorData,
  Irrigation
};
