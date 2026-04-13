const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: Date, required: true },
  status: {
    type: String,
    enum: ['confirmed', 'waitlisted', 'cancelled', 'attended', 'no_show'],
    default: 'confirmed',
  },
  waitlistPosition: { type: Number },
  bookedAt: { type: Date, default: Date.now },
  cancelledAt: { type: Date },
  cancelReason: { type: String },
  attendedAt: { type: Date },
  checkedInVia: { type: String, enum: ['manual', 'rfid', 'biometric', 'qr', 'app'] },
}, { timestamps: true });

// Compound index to prevent double booking
bookingSchema.index({ classId: 1, memberId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('Booking', bookingSchema);
