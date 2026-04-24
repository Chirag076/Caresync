const mongoose = require('mongoose');

const patientSchema = new mongoose.Schema({
  familyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Family', required: true },
  name: { type: String, default: 'Elderly Patient' },
  connectionCode: { type: String, required: true, unique: true },
  isConnected: { type: Boolean, default: false },
  batteryLevel: { type: Number, default: 100 },
  
  // Medical Profile Fields
  sex: { type: String, enum: ['Male', 'Female', 'Other', ''], default: '' },
  age: { type: Number },
  bloodGroup: { type: String, default: '' },
  hasDisease: { type: Boolean, default: false },
  diseasesList: { type: String, default: '' }, // Alternatively, [String]

  // Reports / Prescriptions
  reports: [{
    title: { type: String, required: true },
    description: { type: String },
    fileUrl: { type: String, required: true }, // URL to the static file
    uploadedAt: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Patient', patientSchema);
