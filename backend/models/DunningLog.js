const mongoose = require('mongoose');

const dunningLogSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  paymentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
  stage: { type: Number, required: true, min: 1, max: 4 },
  // Stage details
  stageName: {
    type: String,
    enum: ['initial_notice', 'second_reminder', 'urgent_escalation', 'final_notice'],
    required: true,
  },
  // Communication
  communicationType: { type: String, enum: ['email', 'sms', 'whatsapp', 'push'], required: true },
  communicationSent: { type: Boolean, default: false },
  sentAt: { type: Date },
  templateUsed: { type: String },
  // Retry
  retryAttempted: { type: Boolean, default: false },
  retryResult: { type: String, enum: ['success', 'failed', 'pending'] },
  retryAt: { type: Date },
  // Actions
  lateFeeApplied: { type: Boolean, default: false },
  lateFeeAmount: { type: Number, default: 0 },
  accessRestricted: { type: Boolean, default: false },
  accountSuspended: { type: Boolean, default: false },
  // Resolution
  resolved: { type: Boolean, default: false },
  resolvedAt: { type: Date },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolution: { type: String, enum: ['payment_received', 'manual_override', 'account_cancelled', 'waived'] },
}, { timestamps: true });

module.exports = mongoose.model('DunningLog', dunningLogSchema);
