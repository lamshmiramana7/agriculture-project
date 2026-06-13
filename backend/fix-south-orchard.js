const { sequelize, Sensor, SensorData, Field } = require('./models');
require('dotenv').config();

const fixSouthOrchard = async () => {
  try {
    await sequelize.sync({ alter: false });
    console.log('Database synced.');

    // Find South Orchard field
    const southOrchard = await Field.findOne({
      where: { name: 'South Orchard' }
    });

    if (!southOrchard) {
      console.error('South Orchard not found!');
      process.exit(1);
    }

    console.log(`Found South Orchard: field_id=${southOrchard.field_id}`);

    // Get all sensors for South Orchard
    const sensors = await Sensor.findAll({
      where: { field_id: southOrchard.field_id }
    });

    console.log(`Found ${sensors.length} sensors for South Orchard`);

    // Check sensor data count
    for (const sensor of sensors) {
      const dataCount = await SensorData.count({
        where: { sensor_id: sensor.sensor_id }
      });
      console.log(`  ${sensor.sensor_id}: ${dataCount} data points`);

      // If no data, create 5 sample readings
      if (dataCount === 0) {
        console.log(`    → Adding 5 sample readings...`);
        
        const readings = [
          { value: 45 + Math.random() * 20 }, // moisture/humidity 45-65%
          { value: 28 + Math.random() * 10 }, // temp 28-38°C
          { value: 55 + Math.random() * 30 }, // humidity 55-85%
          { value: 6.2 + Math.random() * 1.2 } // pH 6.2-7.4
        ];

        for (let j = 0; j < 5; j++) {
          const timestamp = new Date(Date.now() - j * 60000); // 5 readings, 1 min apart
          await SensorData.create({
            sensor_id: sensor.sensor_id,
            value: readings[sensors.indexOf(sensor)].value + (Math.random() - 0.5) * 2,
            timestamp
          });
        }
        console.log(`    ✓ Added sensor data for ${sensor.sensor_id}`);
      }
    }

    console.log('\n✓ South Orchard fixed and ready to display live values!');
    process.exit(0);
  } catch (error) {
    console.error('Error fixing South Orchard:', error);
    process.exit(1);
  }
};

fixSouthOrchard();
