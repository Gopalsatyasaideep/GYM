const mongoose = require('mongoose');

const classSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String },
  type: {
    type: String,
    enum: ['yoga', 'cardio', 'strength', 'hiit', 'crossfit', 'zumba', 'pilates', 'boxing', 'spinning', 'functional', 'other'],
    required: true,
  },
  trainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Schedule
  schedule: {
    dayOfWeek: [{ type: Number, min: 0, max: 6 }], // 0=Sunday
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },
    recurring: { type: Boolean, default: true },
    specificDate: { type: Date }, // For one-off classes
  },
  // Capacity
  maxCapacity: { type: Number, required: true, default: 30 },
  currentBookings: { type: Number, default: 0 },
  waitlistEnabled: { type: Boolean, default: true },
  maxWaitlist: { type: Number, default: 10 },
  // Requirements
  requiredTier: { type: String, enum: ['basic', 'standard', 'premium', 'vip'], default: 'basic' },
  equipmentNeeded: [String],
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'all_levels'], default: 'all_levels' },
  // Location
  room: { type: String },
  branchId: { type: String, default: 'main' },
  // Status
  isActive: { type: Boolean, default: true },
  isCancelled: { type: Boolean, default: false },
  cancelReason: { type: String },
  // Pricing (for premium classes)
  additionalCost: { type: Number, default: 0 },
  color: { type: String, default: '#7851A9' }, // For calendar display
}, { timestamps: true });

module.exports = mongoose.model('Class', classSchema);
