const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  memberId: { type: mongoose.Schema.Types.ObjectId, ref: 'Member', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  // Idempotency
  idempotencyKey: { type: String, unique: true, required: true },
  // Amount
  amount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  // GST Breakdown
  baseAmount: { type: Number },
  cgst: { type: Number },
  sgst: { type: Number },
  gstRate: { type: Number, default: 18 },
  hsnCode: { type: String, default: '999723' },
  // Payment details
  type: {
    type: String,
    enum: ['subscription', 'upgrade_proration', 'downgrade_credit', 'pos_sale', 'late_fee', 'refund', 'manual'],
    required: true,
  },
  method: {
    type: String,
    enum: ['upi', 'card', 'net_banking', 'cash', 'wallet', 'razorpay', 'cashfree', 'bbps', 'other'],
    default: 'cash',
  },
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'refunded', 'partially_refunded'],
    default: 'pending',
  },
  // Gateway
  gatewayTransactionId: { type: String },
  gatewayResponse: { type: mongoose.Schema.Types.Mixed },
  upiTransactionId: { type: String },
  // Invoice
  invoiceNumber: { type: String, unique: true },
  invoiceUrl: { type: String },
  // Proration details
  prorationDetails: {
    previousPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
    newPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
    unusedDays: Number,
    unusedCredit: Number,
    newPlanCost: Number,
    daysRemaining: Number,
  },
  // Retry tracking for dunning
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 4 },
  nextRetryAt: { type: Date },
  failureReason: { type: String },
  // Late fee
  lateFeeApplied: { type: Boolean, default: false },
  lateFeeAmount: { type: Number, default: 0 },
  // Metadata
  description: { type: String },
  receiptNumber: { type: String },
  collectedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Staff who collected
  notes: { type: String },
}, { timestamps: true });

// Auto-generate invoice number
paymentSchema.pre('save', async function (next) {
  if (!this.invoiceNumber) {
    const count = await mongoose.model('Payment').countDocuments();
    const date = new Date();
    this.invoiceNumber = `GBG-INV-${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}-${String(count + 1).padStart(5, '0')}`;
  }
  // Calculate GST breakdown
  if (this.amount && !this.baseAmount) {
    const rate = this.gstRate || 18;
    this.baseAmount = Math.round((this.amount / (1 + rate / 100)) * 100) / 100;
    const totalGst = Math.round((this.amount - this.baseAmount) * 100) / 100;
    this.cgst = Math.round((totalGst / 2) * 100) / 100;
    this.sgst = Math.round((totalGst / 2) * 100) / 100;
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);
