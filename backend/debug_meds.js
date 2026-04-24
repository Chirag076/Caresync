const mongoose = require('mongoose');
const Medication = require('./models/Medication');
const Patient = require('./models/Patient');

async function checkMeds() {
  await mongoose.connect('mongodb://localhost:27017/caresync');
  const now = new Date();
  const currentHourMinute = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const todayDayOfWeek = now.getDay();

  console.log('Current Server Time (Local):', currentHourMinute);
  console.log('Today Day of Week:', todayDayOfWeek);

  const allMeds = await Medication.find({ isActive: true });
  console.log('Total Active Medications:', allMeds.length);
  
  allMeds.forEach(m => {
    console.log(`Med: ${m.name}, Time: ${m.scheduleTime}, Days: ${m.daysOfWeek}`);
    if (m.scheduleTime === currentHourMinute) {
      console.log('  -> MATCHES CURRENT TIME!');
    }
  });

  process.exit();
}

checkMeds();
