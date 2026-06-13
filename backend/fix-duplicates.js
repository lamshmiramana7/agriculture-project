const { sequelize, Field, Sensor, SensorData, Irrigation } = require('./models');
require('dotenv').config();

const fixDuplicates = async () => {
  try {
    await sequelize.sync({ alter: false });
    console.log('Database synced.');

    // Find both versions
    const emptyField = await Field.findOne({
      where: { field_id: 1 }
    });

    if (emptyField) {
      console.log(`Deleting empty field: ID=${emptyField.field_id}, Name="${emptyField.name}"`);
      
      // Delete all related records first
      await Irrigation.destroy({ where: { field_id: emptyField.field_id } });
      await Sensor.destroy({ where: { field_id: emptyField.field_id } });
      await emptyField.destroy();
      
      console.log('✓ Deleted empty field_id=1');
    }

    // Also fix any other lowercase field names to match the seeded ones
    const fields = [
      { current: 'north orchard', target: 'North Orchard' }
    ];

    for (const fix of fields) {
      const oldField = await Field.findOne({
        where: { name: fix.current }
      });
      if (oldField) {
        console.log(`Renaming: "${oldField.name}" → "${fix.target}"`);
        oldField.name = fix.target;
        await oldField.save();
        console.log('✓ Renamed');
      }
    }

    console.log('\n✓ Database cleaned! South Orchard should now work.');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
};

fixDuplicates();
