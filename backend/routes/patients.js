const express = require('express');
const router = express.Router();
const Patient = require('../models/Patient');
const Medication = require('../models/Medication');
const DoseLog = require('../models/DoseLog');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Multer Setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads/')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage });

// Auth Middleware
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

// Generate Connection Code for a new patient
router.post('/generate-code', auth, async (req, res) => {
  try {
    const { name, sex, age, bloodGroup, hasDisease, diseasesList } = req.body;
    
    // Generate a 6-digit numeric code
    let code;
    let exists = true;
    while (exists) {
      code = Math.floor(100000 + Math.random() * 900000).toString();
      const check = await Patient.findOne({ connectionCode: code });
      if (!check) exists = false;
    }

    const patient = new Patient({
      familyId: req.familyId,
      connectionCode: code,
      name: name || 'Elderly Patient',
      sex: sex || '',
      age: age || null,
      bloodGroup: bloodGroup || '',
      hasDisease: hasDisease || false,
      diseasesList: diseasesList || ''
    });

    await patient.save();
    res.json({ patient });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Upload a new report / prescription
router.post('/:id/reports', auth, upload.single('reportFile'), async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!req.file) {
      return res.status(400).json({ msg: 'No file uploaded' });
    }

    const patient = await Patient.findOne({ _id: req.params.id, familyId: req.familyId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    const newReport = {
      title,
      description: description || '',
      fileUrl: `/uploads/${req.file.filename}`
    };

    patient.reports.push(newReport);
    await patient.save();

    res.json({ msg: 'Report uploaded successfully', report: newReport });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Get all linked patients for a family
router.get('/', auth, async (req, res) => {
  try {
    const patients = await Patient.find({ familyId: req.familyId }).populate('familyId', 'phoneNumber name');
    res.json(patients);
  } catch (err) {
    res.status(500).send('Server Error');
  }
});

// Get a single patient's details
router.get('/:id', auth, async (req, res) => {
  try {
    const patient = await Patient.findOne({ _id: req.params.id, familyId: req.familyId }).populate('familyId', 'phoneNumber name');
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Used by ELDER device to fetch profile & reports
router.get('/app/:code', async (req, res) => {
  try {
    const patient = await Patient.findOne({ connectionCode: req.params.code }).populate('familyId', 'phoneNumber name');
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });
    res.json(patient);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Used by elderly app to link device using the code
router.post('/link-device', async (req, res) => {
  try {
    const { connectionCode, name } = req.body;
    let patient = await Patient.findOne({ connectionCode }).populate('familyId', 'phoneNumber name');
    
    if (!patient) {
      return res.status(404).json({ msg: 'Invalid connection code' });
    }

    patient.isConnected = true;
    if (name) patient.name = name;
    await patient.save();

    // Notify Family via Socket.io - using req.app.get('io') to get the global io object
    const io = req.app.get('io');
    if (io) {
      io.to(`family_${patient.familyId}`).emit('patient_linked', { patient });
    }

    res.json({ msg: 'Linked successfully', patient });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// Delete a report
router.delete('/:id/reports/:reportId', auth, async (req, res) => {
  try {
    const patient = await Patient.findOne({ _id: req.params.id, familyId: req.familyId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    const report = patient.reports.id(req.params.reportId);
    if (!report) return res.status(404).json({ msg: 'Report not found' });

    // Delete file from disk
    const filePath = path.join(__dirname, '..', report.fileUrl);
    try {
      await fs.unlink(filePath);
    } catch (err) {
      console.warn('File not found or already deleted:', filePath);
    }

    patient.reports.pull(req.params.reportId);
    await patient.save();

    res.json({ msg: 'Report deleted', reports: patient.reports });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

// Delete a patient and all associated data
router.delete('/:id', auth, async (req, res) => {
  try {
    const patient = await Patient.findOne({ _id: req.params.id, familyId: req.familyId });
    if (!patient) return res.status(404).json({ msg: 'Patient not found' });

    // 1. Delete all report files from disk
    for (const report of patient.reports) {
      const filePath = path.join(__dirname, '..', report.fileUrl);
      try {
        await fs.unlink(filePath);
      } catch (err) {
        console.warn('Could not delete file:', filePath);
      }
    }

    // 2. Delete medications and dose logs
    await Medication.deleteMany({ patientId: patient._id });
    await DoseLog.deleteMany({ patientId: patient._id });

    // 3. Delete the patient
    await Patient.findByIdAndDelete(patient._id);

    res.json({ msg: 'Elder profile and all associated data deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send('Server Error');
  }
});

module.exports = router;
