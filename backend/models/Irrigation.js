const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Irrigation = sequelize.define('Irrigation', {
  irrigation_id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  field_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  status: {
    type: DataTypes.STRING(10), // ON or OFF
    allowNull: false,
    validate: {
      isIn: [['ON', 'OFF']]
    }
  },
  timestamp: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'irrigation',
  timestamps: false, // only timestamp field needed
  underscored: true
});

module.exports = Irrigation;
