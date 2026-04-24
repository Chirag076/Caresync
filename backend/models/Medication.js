const mongoose = require('mongoose');

const medicationSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  name: { type: String, required: true },
  dosage: { type: String, required: true },
  scheduleTime: { type: String, required: true }, // HH:mm format
  daysOfWeek: [{ type: Number }], // 0 (Sun) to 6 (Sat)
  imageUrl: { type: String }, // Optional image of the pill
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Medication', medicationSchema);
