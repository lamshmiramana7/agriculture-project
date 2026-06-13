const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Sensor = sequelize.define('Sensor', {
  sensor_id: {
    type: DataTypes.STRING(100),
    primaryKey: true
  },
  field_id: {
    type: DataTypes.INTEGER,
    allowNull: true // Sensors can start unassigned
  },
  type: {
    type: DataTypes.STRING(50),
    allowNull: false,
    validate: {
      isIn: [['soil_moisture', 'temperature', 'humidity', 'ph_level', 'multi']]
    }
  },
  status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'active'
  }
}, {
  tableName: 'sensors',
  timestamps: true,
  underscored: true
});

module.exports = Sensor;
