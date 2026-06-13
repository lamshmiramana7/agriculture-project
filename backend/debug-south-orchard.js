const { sequelize, Field, Sensor, SensorData } = require('./models');
require('dotenv').config();

const debugSouthOrchard = async () => {
  try {
    await sequelize.sync({ alter: false });

    // Find ALL South Orchard fields
    const allSouthOrchards = await Field.findAll({
      where: { name: { [sequelize.Sequelize.Op.like]: '%south orchard%' } }
    });

    console.log(`Found ${allSouthOrchards.length} "South Orchard" entries:\n`);

    for (const field of allSouthOrchards) {
      console.log(`Field ID: ${field.field_id}, Name: "${field.name}", Crop: ${field.crop_type}`);
      
      const sensors = await Sensor.findAll({
        where: { field_id: field.field_id }
      });
      
      console.log(`  Sensors (${sensors.length}):`);
      for (const sensor of sensors) {
        const dataCount = await SensorData.count({
          where: { sensor_id: sensor.sensor_id }
        });
        const firstData = await SensorData.findOne({
          where: { sensor_id: sensor.sensor_id },
          order: [['timestamp', 'DESC']]
        });
        console.log(`    ${sensor.sensor_id}: ${dataCount} data points, latest value: ${firstData ? firstData.value : 'none'}`);
      }
      console.log();
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
};

debugSouthOrchard();
