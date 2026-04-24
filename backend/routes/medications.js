const express = require('express');
const router = express.Router();
const Medication = require('../models/Medication');
const Patient = require('../models/Patient');
const DoseLog = require('../models/DoseLog');
const jwt = require('jsonwebtoken');

// Auth Middleware (reused here for brevity)
const auth = (req, res, next) => {
  const token = req.header('x-auth-token');
  if (!token) return res.status(401).json({ msg: 'No token, auth denied' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secretcode');
    req.familyId = decoded.family.id;
    next();
  } catch (err) {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

// Create Medication Schedule
router.post('/', auth, async (req, res) => {
  try {
    const { patientId, name, dosage, scheduleTime, daysOfWeek, imageUrl } = req.body;

    // Verify patient belongs to family
    const patient = await Patient.findOne({ _id: patientId, familyId: req.familyId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    const newMedication = new Medication({
      patientId,
      name,
      dosage,
      scheduleTime,
      daysOfWeek: daysOfWeek && daysOfWeek.length > 0 ? daysOfWeek : [0, 1, 2, 3, 4, 5, 6],
      imageUrl
    });

    const medication = await newMedication.save();

    // Notify App to refresh schedule
    const io = req.app.get('io');
    if (io) {
      io.to(patient.connectionCode).emit('medication_created');
    }

    res.json(medication);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get all Medications for a patient
router.get('/patient/:patientId', auth, async (req, res) => {
  try {
    const patient = await Patient.findOne({ _id: req.params.patientId, familyId: req.familyId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    const medications = await Medication.find({ patientId: req.params.patientId, isActive: true });
    res.json(medications);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Update an existing Medication
router.put('/:id', auth, async (req, res) => {
  try {
    const { name, dosage, scheduleTime, daysOfWeek } = req.body;
    let medication = await Medication.findById(req.params.id);
    
    if (!medication) return res.status(404).json({ msg: 'Medication not found' });
    
    medication.name = name || medication.name;
    medication.dosage = dosage || medication.dosage;
    medication.scheduleTime = scheduleTime || medication.scheduleTime;
    if (daysOfWeek && daysOfWeek.length > 0) {
      medication.daysOfWeek = daysOfWeek;
    }
    
    await medication.save();
    
    // Notify App to refresh schedule
    const patient = await Patient.findById(medication.patientId);
    const io = req.app.get('io');
    if (io && patient && patient.connectionCode) {
      io.to(patient.connectionCode).emit('medication_created'); // triggers a refresh
    }
    
    res.json(medication);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete a medication
router.delete('/:id', auth, async (req, res) => {
  try {
    const medication = await Medication.findById(req.params.id);
    if (!medication) return res.status(404).json({ msg: 'Medication not found' });
    
    // Soft delete
    medication.isActive = false;
    await medication.save();
    
    // Notify App to refresh schedule
    const patient = await Patient.findById(medication.patientId);
    const io = req.app.get('io');
    if (io && patient && patient.connectionCode) {
      io.to(patient.connectionCode).emit('medication_created'); // triggers a refresh
    }

    res.json({ msg: 'Medication removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Used by elderly app to get their meds
router.get('/app/:connectionCode', async (req, res) => {
  try {
    const patient = await Patient.findOne({ connectionCode: req.params.connectionCode });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    const medications = await Medication.find({ patientId: patient._id, isActive: true }).populate('patientId');
    res.json(medications);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Patient marks dose as taken (called from Expo app)
router.post('/take-dose', async (req, res) => {
  try {
    const { connectionCode, doseLogId } = req.body;
    
    // verify patient
    const patient = await Patient.findOne({ connectionCode });
    if (!patient) return res.status(404).json({ msg: 'Invalid connection code' });

    const doseLog = await DoseLog.findById(doseLogId).populate('medicationId');
    if (!doseLog) return res.status(404).json({ msg: 'Dose not found' });

    doseLog.status = 'taken';
    doseLog.takenAt = new Date();
    await doseLog.save();

    // Notify Family UI
    const io = req.app.get('io');
    if (io) {
      io.to(`family_${patient.familyId}`).emit('dose_taken', { doseLog, patientId: patient._id });
    }

    res.json(doseLog);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Get logs for family
router.get('/logs/:patientId', auth, async (req, res) => {
  try {
    const logs = await DoseLog.find({ patientId: req.params.patientId })
                              .populate('medicationId')
                              .sort({ scheduledTime: -1 })
                              .limit(50);
    res.json(logs);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
