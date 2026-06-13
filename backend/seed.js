const { sequelize, Farmer, Field, Sensor, SensorData, Irrigation } = require('./models');
require('dotenv').config();

const seedDatabase = async () => {
  try {
    await sequelize.sync({ alter: false });
    console.log('Database synced.');

    // Get or create demo farmer
    let farmer = await Farmer.findOne({ where: { email: 'demo@farm.com' } });
    if (!farmer) {
      farmer = await Farmer.create({
        name: 'Demo Farmer',
        location: 'Central Valley, USA',
        phone: '+1-555-0199',
        email: 'demo@farm.com',
        password: '$2a$10$9PZ2TqVeH6Zp.JJJ.ZZ9NeBVIBz.VvVKlN8VvVKlN8VvVKlN8VvVK' // password123 pre-hashed
      });
      console.log('Created demo farmer');
    }

    const farmerId = farmer.farmer_id;

    // Field and crop data
    const fieldsData = [
      { name: 'North Orchard', crop: 'Wheat', area: 10 },
      { name: 'South Orchard', crop: 'Corn', area: 10 },
      { name: 'East Field A', crop: 'Rice', area: 12 },
      { name: 'East Field B', crop: 'Soybean', area: 15 },
      { name: 'West Vineyard', crop: 'Grapes', area: 8 },
      { name: 'Central Garden', crop: 'Tomato', area: 5 },
      { name: 'Northern Plot', crop: 'Barley', area: 11 },
      { name: 'Southern Plot', crop: 'Cotton', area: 9 },
      { name: 'Middle Field', crop: 'Sugarcane', area: 16 },
      { name: 'Water Valley', crop: 'Potato', area: 7 },
      { name: 'Green Zone 1', crop: 'Canola', area: 14 },
      { name: 'Green Zone 2', crop: 'Sunflower', area: 10 },
      { name: 'Sunny Acres', crop: 'Sorghum', area: 13 },
      { name: 'Fertile Plain', crop: 'Peanuts', area: 6 },
      { name: 'Highland Farm', crop: 'Lentils', area: 8 },
      { name: 'Lowland Zone', crop: 'Chickpeas', area: 9 },
      { name: 'Riverside Field', crop: 'Mustard', area: 11 },
      { name: 'Orchard Complex', crop: 'Banana', area: 7 },
      { name: 'Premium Plot', crop: 'Apple', area: 6 },
      { name: 'Citrus Grove', crop: 'Citrus', area: 12 },
      { name: 'Coffee Plantation', crop: 'Coffee', area: 18 },
      { name: 'Tea Estate', crop: 'Tea', area: 14 },
      { name: 'Olive Field', crop: 'Olive', area: 10 },
      { name: 'Cabbage Farm', crop: 'Cabbage', area: 5 }
    ];

    for (const fieldData of fieldsData) {
      let field = await Field.findOne({
        where: { name: fieldData.name, farmer_id: farmerId }
      });

      if (!field) {
        field = await Field.create({
          farmer_id: farmerId,
          name: fieldData.name,
          crop_type: fieldData.crop,
          area: fieldData.area
        });
        console.log(`Created field: ${fieldData.name}`);
      }

      // Create 4 sensors per field if they don't exist
      const sensorTypes = ['soil_moisture', 'temperature', 'humidity', 'ph_level'];
      for (let i = 0; i < sensorTypes.length; i++) {
        const type = sensorTypes[i];
        const sensorId = `SEN-${type.toUpperCase()}-${String(field.field_id).padStart(2, '0')}`;
        
        let sensor = await Sensor.findOne({ where: { sensor_id: sensorId } });
        if (!sensor) {
          sensor = await Sensor.create({
            sensor_id: sensorId,
            type,
            status: 'active',
            field_id: field.field_id
          });
          console.log(`Created sensor: ${sensorId}`);

          // Add sample sensor data
          const readings = [
            { value: 45 + Math.random() * 20 }, // moisture/humidity 45-65%
            { value: 28 + Math.random() * 10 }, // temp 28-38°C
            { value: 55 + Math.random() * 30 }, // humidity 55-85%
            { value: 6.2 + Math.random() * 1.2 } // pH 6.2-7.4
          ];

          for (let j = 0; j < 5; j++) {
            const timestamp = new Date(Date.now() - j * 60000); // 5 readings, 1 min apart
            await SensorData.create({
              sensor_id: sensorId,
              value: readings[i].value + (Math.random() - 0.5) * 2,
              timestamp
            });
          }
        }
      }

      // Add irrigation logs
      const irrigationStatus = Math.random() > 0.5 ? 'ON' : 'OFF';
      const latestIrrigation = await Irrigation.findOne({
        where: { field_id: field.field_id },
        order: [['timestamp', 'DESC']]
      });

      if (!latestIrrigation || latestIrrigation.status !== irrigationStatus) {
        await Irrigation.create({
          field_id: field.field_id,
          status: irrigationStatus,
          timestamp: new Date()
        });
      }
    }

    console.log('✓ Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();
