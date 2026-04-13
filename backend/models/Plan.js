const mongoose = require('mongoose');

const planSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String },
  slug: { type: String, unique: true, lowercase: true },
  tier: { type: String, enum: ['basic', 'standard', 'premium', 'vip'], required: true },
  category: { type: String, trim: true }, // e.g. 'General', 'Personal Training', 'Fatloss Training', 'General Fitness'
  sessionDuration: { type: Number }, // session duration in minutes (e.g. 60, 90, 120)
  duration: { type: Number, required: true }, // in days (30=monthly, 90=quarterly, 365=annual)
  durationType: { type: String, enum: ['daily', 'weekly', 'monthly', 'quarterly', 'semi_annual', 'annual', 'custom'], required: true },
  // Pricing (in INR)
  basePrice: { type: Number, required: true }, // Price before tax
  gstRate: { type: Number, default: 18 }, // 18% GST
  hsnCode: { type: String, default: '999723' },
  totalPrice: { type: Number }, // basePrice + GST (auto-calculated)
  // Features
  features: [{
    name: String,
    included: { type: Boolean, default: true },
  }],
  maxClassBookings: { type: Number, default: -1 }, // -1 = unlimited
  personalTrainingSessions: { type: Number, default: 0 },
  lockerAccess: { type: Boolean, default: false },
  spaAccess: { type: Boolean, default: false },
  multiLocationAccess: { type: Boolean, default: false },
  guestPasses: { type: Number, default: 0 },
  // Trial
  trialDays: { type: Number, default: 0 },
  isRecommended: { type: Boolean, default: false },
  // Status
  isActive: { type: Boolean, default: true },
  sortOrder: { type: Number, default: 0 },
  branchId: { type: String, default: 'main' },
}, { timestamps: true });

// Auto-calculate total price with GST
planSchema.pre('save', function (next) {
  if (!this.slug) {
    this.slug = this.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  }
  this.totalPrice = Math.round(this.basePrice * (1 + this.gstRate / 100) * 100) / 100;
  next();
});

// Virtual: GST breakdown
planSchema.virtual('gstBreakdown').get(function () {
  const taxableValue = Math.round((this.totalPrice / (1 + this.gstRate / 100)) * 100) / 100;
  const totalGst = Math.round((this.totalPrice - taxableValue) * 100) / 100;
  const cgst = Math.round((totalGst / 2) * 100) / 100;
  const sgst = Math.round((totalGst / 2) * 100) / 100;
  return { taxableValue, cgst, sgst, totalGst, cgstRate: this.gstRate / 2, sgstRate: this.gstRate / 2 };
});

planSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Plan', planSchema);
