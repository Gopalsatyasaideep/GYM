const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  memberId: { type: String, unique: true }, // Auto-generated: EQX-XXXX
  barcode: { type: String, unique: true, sparse: true }, // Scannable barcode value
  dateOfBirth: { type: Date },
  gender: { type: String, enum: ['Male', 'Female', 'Other'] },
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-', ''] },
  occupation: { type: String },
  photo: { type: String }, // URL or base64
  address: {
    street: String,
    city: { type: String, default: 'Kakinada' },
    state: { type: String, default: 'Andhra Pradesh' },
    pincode: String,
  },
  emergencyContact: {
    name: String,
    phone: String,
    relation: String,
  },
  // Subscription
  currentPlan: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  subscriptionStatus: {
    type: String,
    enum: ['active', 'trial', 'frozen', 'grace_period', 'expired', 'cancelled'],
    default: 'trial',
  },
  subscriptionStart: { type: Date },
  subscriptionEnd: { type: Date },
  billingCycleAnchor: { type: Date },
  trialEndsAt: { type: Date },
  pendingDowngrade: { type: mongoose.Schema.Types.ObjectId, ref: 'Plan' },
  frozenAt: { type: Date },
  frozenUntil: { type: Date },
  // Access Control
  rfidTag: { type: String, unique: true, sparse: true },
  biometricId: { type: String, unique: true, sparse: true },
  accessCredential: { type: String },
  // Health & Fitness
  height: { type: Number }, // cm
  weight: { type: Number }, // kg
  bmi: { type: Number },    // calculated
  bodyFat: { type: Number }, // percentage
  fitnessGoal: { type: String, enum: ['weight_loss', 'muscle_gain', 'endurance', 'flexibility', 'general', 'rehabilitation', 'sports_training'] },
  medicalNotes: { type: String },
  allergies: { type: String },
  injuries: { type: String },
  // Body Measurements
  measurements: {
    chest: { type: Number },
    waist: { type: Number },
    hips: { type: Number },
    biceps: { type: Number },
    thighs: { type: Number },
    calves: { type: Number },
    measuredAt: { type: Date },
  },
  // Preferences
  preferredWorkoutTime: { type: String, enum: ['morning', 'afternoon', 'evening', 'night', ''] },
  assignedTrainer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  lockerNumber: { type: String },
  // Digital Agreements
  waiverSigned: { type: Boolean, default: false },
  waiverSignedAt: { type: Date },
  termsAccepted: { type: Boolean, default: false },
  // Engagement
  totalVisits: { type: Number, default: 0 },
  lastVisit: { type: Date },
  referredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Member' },
  referralCode: { type: String, unique: true, sparse: true },
  source: { type: String, enum: ['walk_in', 'referral', 'social_media', 'website', 'advertisement', 'other', ''] },
  tags: [{ type: String }], // e.g., ['VIP', 'student', 'corporate']
  notes: { type: String },
  // Billing
  outstandingBalance: { type: Number, default: 0 },
  lastPaymentDate: { type: Date },
  paymentFailedAt: { type: Date },
  dunningStage: { type: Number, default: 0 },
  gracePeriodEnd: { type: Date },
}, { timestamps: true });

// Auto-generate memberId and barcode
memberSchema.pre('save', async function (next) {
  if (!this.memberId) {
    const count = await mongoose.model('Member').countDocuments();
    this.memberId = `EQX-${String(count + 1001).padStart(4, '0')}`;
  }
  if (!this.barcode) {
    // Generate a unique scannable barcode: EQX + timestamp + random
    this.barcode = `EQX${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }
  if (!this.referralCode) {
    this.referralCode = `REF-${this.memberId}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  }
  // Auto-calculate BMI
  if (this.height && this.weight) {
    this.bmi = parseFloat((this.weight / ((this.height / 100) ** 2)).toFixed(1));
  }
  next();
});

module.exports = mongoose.model('Member', memberSchema);
