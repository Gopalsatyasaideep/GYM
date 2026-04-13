const mongoose = require('mongoose');

const checkinSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Access method
  method: {
    type: String,
    enum: ['rfid', 'biometric', 'qr', 'manual', 'otp_fallback'],
    required: true,
  },
  rfidTag: { type: String },
  biometricId: { type: String },
  // Timestamps
  checkInTime: { type: Date, default: Date.now },
  checkOutTime: { type: Date },
  duration: { type: Number }, // minutes
  // Access control
  gateId: { type: String }, // Which gate/turnstile
  accessGranted: { type: Boolean, default: true },
  denialReason: { type: String },
  warningFlags: [String], // e.g., ['payment_overdue', 'grace_period']
  // Offline sync
  isOfflineRecord: { type: Boolean, default: false },
  syncedAt: { type: Date },
  edgeDeviceId: { type: String },
  // Location
  branchId: { type: String, default: 'main' },
}, { timestamps: true });

checkinSchema.index({ memberId: 1, checkInTime: -1 });
checkinSchema.index({ branchId: 1, checkInTime: -1 });

module.exports = mongoose.model('Checkin', checkinSchema);
