const cron = require('node-cron');
const Medication = require('./models/Medication');
const Patient = require('./models/Patient');
const DoseLog = require('./models/DoseLog');
const Family = require('./models/Family');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER || '',
    pass: process.env.EMAIL_PASS || ''
  }
});

// Verify connection configuration
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter.verify((error, success) => {
    if (error) {
      console.log('Nodemailer verification error:', error);
    } else {
      console.log('Server is ready to take our messages');
    }
  });
} else {
  console.warn('[WARNING] EMAIL_USER or EMAIL_PASS not set in .env. Emails will not be sent.');
}

module.exports = (io) => {
  // Run every minute
  cron.schedule('* * * * *', async () => {
    const now = new Date();
    const currentHourMinute = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const todayDayOfWeek = now.getDay(); // 0-6

    console.log(`[CRON] Checking medications scheduled for ${currentHourMinute}`);

    try {
      // 1. Find medications scheduled for RIGHT NOW
      const dueMedications = await Medication.find({
        isActive: true,
        scheduleTime: currentHourMinute,
        daysOfWeek: { $in: [todayDayOfWeek] }
      });

      for (let med of dueMedications) {
        // Create a pending DoseLog
        const patient = await Patient.findById(med.patientId);
        if (!patient) continue;

        const newLog = new DoseLog({
          patientId: patient._id,
          medicationId: med._id,
          scheduledTime: new Date()
        });
        await newLog.save();

        // Emit socket event to the app to ring the alarm
        if (patient.connectionCode) {
          io.to(patient.connectionCode).emit('medication_alert', {
            medication: med,
            doseLogId: newLog._id
          });
          
          // Also notify family dashboard about the new pending dose
          io.to(`family_${patient.familyId}`).emit('dose_pending', { 
            doseLog: newLog, 
            patientId: patient._id 
          });
        }
      }

      // 2. Check for Missed Medications (Pending for > 5 minutes)
      const fiveMinutesAgo = new Date(now.getTime() - 5 * 60000);
      
      const missedLogs = await DoseLog.find({
        status: 'pending',
        scheduledTime: { $lte: fiveMinutesAgo },
        notifiedFamily: false
      }).populate('medicationId patientId');

      for (let log of missedLogs) {
        // Mark as missed
        log.status = 'missed';
        log.notifiedFamily = true;
        await log.save();

        // Get family details to send email
        const patient = log.patientId;
        const family = await Family.findById(patient.familyId);
        
        if (family && family.email) {
          // Send email alert
          const mailOptions = {
            from: process.env.EMAIL_USER,
            to: family.email,
            subject: 'Care Sync Alert: Missed Medication!',
            text: `Alert! ${patient.name} has missed taking their medication (${log.medicationId.name} - ${log.medicationId.dosage}) scheduled for ${log.medicationId.scheduleTime}. Please check on them or call them at ${patient.phoneNumber || 'their phone'}.`
          };

          transporter.sendMail(mailOptions, (error, info) => {
            if (error) {
              console.log('Error sending email:', error);
            } else {
              console.log('Alert email sent to family for missed dose.');
            }
          });

          // Also emit to family web dashboard
          io.to(`family_${family._id}`).emit('dose_missed', { doseLog: log, patientId: patient._id });
        }
      }

    } catch (err) {
      console.error('[CRON ERROR]', err);
    }
  });
};
