const mongoose = require('mongoose');

const doseLogSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  medicationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Medication', required: true },
  scheduledTime: { type: Date, required: true },
  takenAt: { type: Date },
  status: { type: String, enum: ['taken', 'missed', 'pending'], default: 'pending' },
  notifiedFamily: { type: Boolean, default: false }, // Tracks if email was sent
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('DoseLog', doseLogSchema);
