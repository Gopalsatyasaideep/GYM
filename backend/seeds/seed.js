require('dotenv').config();
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const connectDB = require('../config/db');
const User = require('../models/User');
const Member = require('../models/Member');
const Plan = require('../models/Plan');
const Class = require('../models/Class');
const Payment = require('../models/Payment');
const Checkin = require('../models/Checkin');
const DunningLog = require('../models/DunningLog');

// ─── Helpers ────────────────────────────────────────────────────────────────
const d = (y, m, day, h = 9) => new Date(y, m - 1, day, h, 0, 0);
const addDays = (date, days) => new Date(new Date(date).getTime() + days * 86400000);
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = (arr) => arr[rand(0, arr.length - 1)];
const methods = ['upi', 'cash', 'card', 'razorpay'];
const INV = { n: 1 };
const invoice = () => `INV-2025-${String(INV.n++).padStart(5, '0')}`;

function buildCheckins(memberId, userId, fromDate, toDate, visitsPerWeek) {
  const checkins = [];
  const cur = new Date(fromDate);
  const end = new Date(toDate);
  const timings = ['06:30', '07:15', '08:00', '09:00', '17:00', '18:30', '19:00'];
  let day = 0;
  while (cur <= end) {
    const inWeek = day % 7;
    if (inWeek < visitsPerWeek) {
      const [hh, mm] = pick(timings).split(':');
      const inTime = new Date(cur);
      inTime.setHours(parseInt(hh), parseInt(mm), 0, 0);
      const duration = rand(45, 120);
      checkins.push({
        memberId,
        userId,
        method: pick(['rfid', 'manual', 'qr']),
        checkInTime: inTime,
        checkOutTime: new Date(inTime.getTime() + duration * 60000),
        duration,
        accessGranted: true,
        branchId: 'main',
      });
    }
    cur.setDate(cur.getDate() + 1);
    day++;
  }
  return checkins;
}

const seed = async () => {
  await connectDB();
  console.log('\n🌱 Seeding 3-month database (Dec 2025 – Feb 2026)...\n');

  const cols = ['users', 'members', 'plans', 'classes', 'payments', 'bookings', 'checkins', 'dunninglogs', 'workoutlogs'];
  for (const col of cols) {
    try { await mongoose.connection.db.dropCollection(col); } catch (e) {}
  }
  console.log('✅ Cleared existing collections');

  // ── PLANS ──────────────────────────────────────────────────────
  const plans = await Plan.create([
    { name: 'General - 1 Month', category: 'General', sessionDuration: 90, tier: 'basic', duration: 30, durationType: 'monthly', basePrice: 1271, features: [{ name: 'Gym Floor Access', included: true }, { name: 'Basic Equipment', included: true }, { name: '1.5 Hour Sessions', included: true }, { name: 'Locker Room Access', included: true }], maxClassBookings: 4, sortOrder: 1, isActive: true },
    { name: 'General - 3 Months', category: 'General', sessionDuration: 90, tier: 'basic', duration: 90, durationType: 'quarterly', basePrice: 3390, features: [{ name: 'Gym Floor Access', included: true }, { name: 'Basic Equipment', included: true }, { name: '1.5 Hour Sessions', included: true }, { name: '3-Month Savings', included: true }], maxClassBookings: 4, sortOrder: 2, isActive: true },
    { name: 'General - 1 Year', category: 'General', sessionDuration: 90, tier: 'basic', duration: 365, durationType: 'annual', basePrice: 10169, features: [{ name: 'Gym Floor Access', included: true }, { name: 'Best Value Annual Pack', included: true }, { name: '1.5 Hour Sessions', included: true }], maxClassBookings: 8, sortOrder: 3, isActive: true },
    { name: 'Fatloss Training - 1 Month', category: 'Fatloss Training', sessionDuration: 120, tier: 'standard', duration: 30, durationType: 'monthly', basePrice: 1864, features: [{ name: 'Fat Loss Program', included: true }, { name: 'Cardio Equipment', included: true }, { name: '2 Hour Sessions', included: true }, { name: 'Diet Tips & Guidance', included: true }, { name: 'Progress Tracking', included: true }], sortOrder: 4, isActive: true, isRecommended: true },
    { name: 'Fatloss Training - 3 Months', category: 'Fatloss Training', sessionDuration: 120, tier: 'standard', duration: 90, durationType: 'quarterly', basePrice: 4661, features: [{ name: 'Fat Loss Program', included: true }, { name: 'Cardio Equipment', included: true }, { name: '2 Hour Sessions', included: true }, { name: 'Diet Tips & Guidance', included: true }], sortOrder: 5, isActive: true },
    { name: 'Fatloss Training - 1 Year', category: 'Fatloss Training', sessionDuration: 120, tier: 'standard', duration: 365, durationType: 'annual', basePrice: 14407, features: [{ name: 'Fat Loss Program', included: true }, { name: 'Full Diet Consultation', included: true }, { name: 'Monthly Assessment', included: true }], sortOrder: 6, isActive: true },
    { name: 'Personal Training - 1 Month', category: 'Personal Training', sessionDuration: 90, tier: 'premium', duration: 30, durationType: 'monthly', basePrice: 3390, features: [{ name: 'Dedicated Personal Trainer', included: true }, { name: 'Custom Workout Plan', included: true }, { name: 'Nutrition Guidance', included: true }, { name: '1.5 Hour Sessions', included: true }], personalTrainingSessions: 30, sortOrder: 7, isActive: true },
    { name: 'Personal Training - 3 Months', category: 'Personal Training', sessionDuration: 90, tier: 'premium', duration: 90, durationType: 'quarterly', basePrice: 8475, features: [{ name: 'Dedicated Personal Trainer', included: true }, { name: 'Custom Workout Plan', included: true }, { name: 'Body Composition Analysis', included: true }, { name: 'Nutrition Guidance', included: true }], personalTrainingSessions: 90, sortOrder: 8, isActive: true },
    { name: 'Personal Training - 1 Year', category: 'Personal Training', sessionDuration: 90, tier: 'premium', duration: 365, durationType: 'annual', basePrice: 29661, features: [{ name: 'Dedicated Personal Trainer', included: true }, { name: 'Full Diet Consultation', included: true }, { name: 'Monthly Assessment', included: true }, { name: 'Priority Locker', included: true }], personalTrainingSessions: 365, sortOrder: 9, isActive: true },
    { name: 'General Fitness - 1 Month', category: 'General Fitness', sessionDuration: 60, tier: 'basic', duration: 30, durationType: 'monthly', basePrice: 1441, features: [{ name: 'Gym Floor Access', included: true }, { name: '1 Hour Sessions', included: true }, { name: 'Group Classes (2/mo)', included: true }], maxClassBookings: 2, sortOrder: 10, isActive: true },
    { name: 'VIP All-Access', category: 'VIP', sessionDuration: 120, tier: 'vip', duration: 30, durationType: 'monthly', basePrice: 5000, lockerAccess: true, spaAccess: true, multiLocationAccess: true, guestPasses: 2, features: [{ name: 'Unlimited Gym Access', included: true }, { name: 'Personal Trainer Included', included: true }, { name: 'Spa & Steam Room', included: true }, { name: 'Locker + Towel Service', included: true }, { name: 'Guest Passes (2/mo)', included: true }, { name: 'Priority Class Booking', included: true }], maxClassBookings: -1, personalTrainingSessions: 30, sortOrder: 11, isActive: true },
  ]);
  console.log(`✅ Created ${plans.length} plans`);

  const byName = (n) => plans.find(p => p.name === n);
  const P = {
    gen1m: byName('General - 1 Month'),
    gen3m: byName('General - 3 Months'),
    fat1m: byName('Fatloss Training - 1 Month'),
    fat3m: byName('Fatloss Training - 3 Months'),
    fat1y: byName('Fatloss Training - 1 Year'),
    pt1m:  byName('Personal Training - 1 Month'),
    pt3m:  byName('Personal Training - 3 Months'),
    pt1y:  byName('Personal Training - 1 Year'),
    gf1m:  byName('General Fitness - 1 Month'),
    vip:   byName('VIP All-Access'),
  };

  // ── STAFF ──────────────────────────────────────────────────────
  const adminUser    = await User.create({ email: 'admin@equinoxx.com',     password: 'Admin@2026',     firstName: 'Admin',   lastName: 'User',    phone: '+919876543210', role: 'SuperAdmin' });
  const managerUser  = await User.create({ email: 'manager@equinoxx.com',   password: 'Manager@2026',   firstName: 'Ravi',    lastName: 'Kumar',  phone: '+919876543211', role: 'BranchManager' });
  const trainerUser  = await User.create({ email: 'trainer@equinoxx.com',   password: 'Trainer@2026',   firstName: 'Arjun',   lastName: 'Reddy',  phone: '+919876543212', role: 'Trainer' });
  const fdUser       = await User.create({ email: 'frontdesk@equinoxx.com', password: 'Frontdesk@2026', firstName: 'Lakshmi', lastName: 'Devi',   phone: '+919876543213', role: 'FrontDesk' });
  console.log('✅ Created 4 staff users');

  // ── MEMBER DEFINITIONS ─────────────────────────────────────────
  // overdue:true → didn't renew, has dues
  const defs = [
    // December 2025 joiners
    { fn:'Srinivas',  ln:'Rao',      em:'srinivas@gmail.com',    ph:'+919812345001', gen:'Male',   jd:d(2025,12,1),  plan:P.gen1m,  rJan:P.gen1m,  rFeb:P.gen1m,  goal:'muscle_gain',  src:'walk_in' },
    { fn:'Priya',     ln:'Sharma',   em:'priya@gmail.com',       ph:'+919812345002', gen:'Female', jd:d(2025,12,3),  plan:P.fat1m,  rJan:P.fat1m,  rFeb:P.fat1m,  goal:'weight_loss',  src:'social_media' },
    { fn:'Vikram',    ln:'Patel',    em:'vikram@gmail.com',      ph:'+919812345003', gen:'Male',   jd:d(2025,12,5),  plan:P.pt1m,   rJan:P.pt1m,   rFeb:P.pt1m,   goal:'muscle_gain',  src:'referral' },
    { fn:'Ananya',    ln:'Reddy',    em:'ananya@gmail.com',      ph:'+919812345004', gen:'Female', jd:d(2025,12,7),  plan:P.gen3m,  rJan:null,     rFeb:null,     goal:'flexibility',  src:'website' },
    { fn:'Karthik',   ln:'Nair',     em:'karthik@gmail.com',     ph:'+919812345005', gen:'Male',   jd:d(2025,12,10), plan:P.fat1m,  rJan:P.fat3m,  rFeb:null,     goal:'weight_loss',  src:'advertisement' },
    { fn:'Deepika',   ln:'Verma',    em:'deepika@gmail.com',     ph:'+919812345006', gen:'Female', jd:d(2025,12,12), plan:P.gf1m,   rJan:P.gf1m,   rFeb:P.gf1m,   goal:'general',      src:'walk_in' },
    { fn:'Rahul',     ln:'Gupta',    em:'rahul@gmail.com',       ph:'+919812345007', gen:'Male',   jd:d(2025,12,15), plan:P.gen1m,  rJan:null,     rFeb:null,     goal:'endurance',    src:'referral',      overdue:true },
    { fn:'Swetha',    ln:'Iyer',     em:'swetha@gmail.com',      ph:'+919812345008', gen:'Female', jd:d(2025,12,18), plan:P.fat1m,  rJan:null,     rFeb:null,     goal:'weight_loss',  src:'social_media',  overdue:true },
    { fn:'Manoj',     ln:'Tiwari',   em:'manoj@gmail.com',       ph:'+919812345009', gen:'Male',   jd:d(2025,12,20), plan:P.pt3m,   rJan:null,     rFeb:null,     goal:'muscle_gain',  src:'walk_in' },
    { fn:'Kavitha',   ln:'Pillai',   em:'kavitha@gmail.com',     ph:'+919812345010', gen:'Female', jd:d(2025,12,22), plan:P.gen1m,  rJan:P.gen1m,  rFeb:P.gen1m,  goal:'general',      src:'website' },
    // January 2026 joiners
    { fn:'Arun',      ln:'Krishnan', em:'arun@gmail.com',        ph:'+919812345011', gen:'Male',   jd:d(2026,1,2),   plan:P.gen1m,  rJan:null,     rFeb:P.gen1m,  goal:'muscle_gain',  src:'walk_in' },
    { fn:'Sneha',     ln:'Joshi',    em:'sneha@gmail.com',       ph:'+919812345012', gen:'Female', jd:d(2026,1,5),   plan:P.fat1m,  rJan:null,     rFeb:P.fat1m,  goal:'weight_loss',  src:'referral' },
    { fn:'Rajesh',    ln:'Menon',    em:'rajesh@gmail.com',      ph:'+919812345013', gen:'Male',   jd:d(2026,1,7),   plan:P.vip,    rJan:null,     rFeb:P.vip,    goal:'general',      src:'social_media' },
    { fn:'Pooja',     ln:'Singh',    em:'pooja@gmail.com',       ph:'+919812345014', gen:'Female', jd:d(2026,1,10),  plan:P.pt1m,   rJan:null,     rFeb:P.pt1m,   goal:'flexibility',  src:'website' },
    { fn:'Suresh',    ln:'Babu',     em:'suresh@gmail.com',      ph:'+919812345015', gen:'Male',   jd:d(2026,1,12),  plan:P.gen1m,  rJan:null,     rFeb:null,     goal:'endurance',    src:'walk_in',       overdue:true },
    { fn:'Nandini',   ln:'Kaur',     em:'nandini@gmail.com',     ph:'+919812345016', gen:'Female', jd:d(2026,1,15),  plan:P.fat1m,  rJan:null,     rFeb:P.fat1m,  goal:'weight_loss',  src:'advertisement' },
    { fn:'Vivek',     ln:'Rao',      em:'vivek@gmail.com',       ph:'+919812345017', gen:'Male',   jd:d(2026,1,18),  plan:P.gf1m,   rJan:null,     rFeb:P.gf1m,   goal:'general',      src:'walk_in' },
    { fn:'Meena',     ln:'Sharma',   em:'meena@gmail.com',       ph:'+919812345018', gen:'Female', jd:d(2026,1,20),  plan:P.gen1m,  rJan:null,     rFeb:P.gen1m,  goal:'muscle_gain',  src:'referral' },
    { fn:'Prasad',    ln:'Goud',     em:'prasad@gmail.com',      ph:'+919812345019', gen:'Male',   jd:d(2026,1,25),  plan:P.pt1m,   rJan:null,     rFeb:null,     goal:'muscle_gain',  src:'social_media',  overdue:true },
    // February 2026 joiners
    { fn:'Divya',     ln:'Nair',     em:'divya@gmail.com',       ph:'+919812345020', gen:'Female', jd:d(2026,2,1),   plan:P.gen1m,  rJan:null,     rFeb:null,     goal:'weight_loss',  src:'walk_in' },
    { fn:'Harish',    ln:'Reddy',    em:'harish@gmail.com',      ph:'+919812345021', gen:'Male',   jd:d(2026,2,3),   plan:P.fat1m,  rJan:null,     rFeb:null,     goal:'general',      src:'referral' },
    { fn:'Lakshmi',   ln:'Prasad',   em:'lakshmi.p@gmail.com',   ph:'+919812345022', gen:'Female', jd:d(2026,2,5),   plan:P.pt1m,   rJan:null,     rFeb:null,     goal:'flexibility',  src:'website' },
    { fn:'Ganesh',    ln:'Yadav',    em:'ganesh@gmail.com',      ph:'+919812345023', gen:'Male',   jd:d(2026,2,8),   plan:P.gf1m,   rJan:null,     rFeb:null,     goal:'muscle_gain',  src:'walk_in' },
    { fn:'Padmaja',   ln:'Rao',      em:'padmaja@gmail.com',     ph:'+919812345024', gen:'Female', jd:d(2026,2,10),  plan:P.gen1m,  rJan:null,     rFeb:null,     goal:'weight_loss',  src:'social_media' },
    { fn:'Ravi',      ln:'Shankar',  em:'ravishankar@gmail.com', ph:'+919812345025', gen:'Male',   jd:d(2026,2,14),  plan:P.vip,    rJan:null,     rFeb:null,     goal:'general',      src:'advertisement' },
    { fn:'Anusha',    ln:'Mehta',    em:'anusha@gmail.com',      ph:'+919812345026', gen:'Female', jd:d(2026,2,18),  plan:P.fat1m,  rJan:null,     rFeb:null,     goal:'weight_loss',  src:'referral' },
  ];

  const now = new Date('2026-02-23T12:00:00');
  const allPayments = [];
  const allCheckins = [];
  const allDunningLogs = [];
  const createdMembers = [];

  for (let idx = 0; idx < defs.length; idx++) {
    const def = defs[idx];
    const isPremiumTier = def.plan.tier === 'premium' || def.plan.tier === 'vip';

    const user = await User.create({
      email: def.em, password: 'Member@2026',
      firstName: def.fn, lastName: def.ln,
      phone: def.ph, role: 'Member',
    });

    // Initial payment
    const gst = (def.plan.totalPrice - def.plan.basePrice);
    allPayments.push({
      _memberId_placeholder: idx,
      userId: user._id,
      planId: def.plan._id,
      idempotencyKey: uuidv4(),
      amount: def.plan.totalPrice,
      baseAmount: def.plan.basePrice,
      cgst: parseFloat((gst / 2).toFixed(2)),
      sgst: parseFloat((gst / 2).toFixed(2)),
      type: 'subscription',
      method: pick(methods),
      status: 'completed',
      description: `${def.plan.name} – initial subscription`,
      invoiceNumber: invoice(),
      collectedBy: fdUser._id,
      createdAt: def.jd,
      updatedAt: def.jd,
    });

    // Renewal payments
    let subStart = def.jd;
    let subEnd = addDays(def.jd, def.plan.duration);
    let activePlan = def.plan;

    if (def.rJan) {
      const rs = new Date(subEnd); const re = addDays(rs, def.rJan.duration);
      const g2 = def.rJan.totalPrice - def.rJan.basePrice;
      allPayments.push({ _memberId_placeholder: idx, userId: user._id, planId: def.rJan._id, idempotencyKey: uuidv4(), amount: def.rJan.totalPrice, baseAmount: def.rJan.basePrice, cgst: parseFloat((g2/2).toFixed(2)), sgst: parseFloat((g2/2).toFixed(2)), type: 'subscription', method: pick(methods), status: 'completed', description: `${def.rJan.name} – Jan 2026 renewal`, invoiceNumber: invoice(), collectedBy: fdUser._id, createdAt: rs, updatedAt: rs });
      activePlan = def.rJan; subStart = rs; subEnd = re;
    }
    if (def.rFeb) {
      const rs = new Date(subEnd); const re = addDays(rs, def.rFeb.duration);
      const g3 = def.rFeb.totalPrice - def.rFeb.basePrice;
      allPayments.push({ _memberId_placeholder: idx, userId: user._id, planId: def.rFeb._id, idempotencyKey: uuidv4(), amount: def.rFeb.totalPrice, baseAmount: def.rFeb.basePrice, cgst: parseFloat((g3/2).toFixed(2)), sgst: parseFloat((g3/2).toFixed(2)), type: 'subscription', method: pick(methods), status: 'completed', description: `${def.rFeb.name} – Feb 2026 renewal`, invoiceNumber: invoice(), collectedBy: fdUser._id, createdAt: rs, updatedAt: rs });
      activePlan = def.rFeb; subStart = rs; subEnd = re;
    }

    let subStatus = 'active';
    if (def.overdue) {
      subEnd = addDays(def.jd, def.plan.duration); // original end, no renewal
      subStatus = subEnd < addDays(now, -10) ? 'expired' : 'grace_period';
    } else {
      subStatus = subEnd > now ? 'active' : 'expired';
    }

    const member = await Member.create({
      userId: user._id,
      dateOfBirth: new Date(rand(1985, 2003), rand(0, 11), rand(1, 28)),
      gender: def.gen,
      address: { street: `${100 + idx} Main Road`, city: 'Kakinada', state: 'Andhra Pradesh', pincode: '533001' },
      emergencyContact: { name: `${def.fn} Contact`, phone: def.ph.slice(0, -1) + '9', relation: 'Family' },
      currentPlan: activePlan._id,
      subscriptionStatus: subStatus,
      subscriptionStart: subStart,
      subscriptionEnd: subEnd,
      billingCycleAnchor: def.jd,
      height: rand(155, 185),
      weight: rand(50, 90),
      fitnessGoal: def.goal,
      assignedTrainer: isPremiumTier ? trainerUser._id : undefined,
      waiverSigned: true, waiverSignedAt: def.jd, termsAccepted: true,
      source: def.src,
      lockerAccess: activePlan.lockerAccess || false,
      spaAccess: activePlan.spaAccess || false,
      rfidTag: `RFID-${String(idx + 1).padStart(4, '0')}`,
      outstandingBalance: def.overdue ? activePlan.totalPrice : 0,
      dunningStage: def.overdue ? rand(1, 3) : 0,
      paymentFailedAt: def.overdue ? addDays(subEnd, 1) : undefined,
      gracePeriodEnd: (def.overdue && subStatus === 'grace_period') ? addDays(subEnd, 7) : undefined,
    });

    // Fix placeholder memberId
    for (const p of allPayments) {
      if (p._memberId_placeholder === idx) { p.memberId = member._id; delete p._memberId_placeholder; }
    }

    // Check-ins
    const ciEnd = def.overdue ? subEnd : (subEnd > now ? now : subEnd);
    const vpw = isPremiumTier ? 5 : rand(3, 5);
    allCheckins.push(...buildCheckins(member._id, user._id, def.jd, ciEnd, vpw));

    // Dunning logs for overdue
    if (def.overdue) {
      const stages = [
        { stage: 1, stageName: 'initial_notice',    offset: 2,  comm: 'email' },
        { stage: 2, stageName: 'second_reminder',   offset: 5,  comm: 'sms' },
        { stage: 3, stageName: 'urgent_escalation', offset: 9,  comm: 'whatsapp' },
      ];
      const maxS = rand(1, 3);
      for (let s = 0; s < maxS; s++) {
        const st = stages[s];
        const sent = addDays(subEnd, st.offset);
        allDunningLogs.push({
          memberId: member._id,
          stage: st.stage, stageName: st.stageName,
          communicationType: st.comm,
          communicationSent: true, sentAt: sent,
          templateUsed: `dunning_stage_${st.stage}`,
          lateFeeApplied: st.stage >= 2, lateFeeAmount: st.stage >= 2 ? 100 : 0,
          accessRestricted: st.stage >= 3,
          resolved: false,
          createdAt: sent, updatedAt: sent,
        });
      }
    }

    createdMembers.push({ member, user });
  }

  // Bulk insert
  const savedPay = await Payment.insertMany(allPayments);
  console.log(`✅ Created ${savedPay.length} payment records`);

  const savedCI = await Checkin.insertMany(allCheckins);
  console.log(`✅ Created ${savedCI.length} check-in records`);

  if (allDunningLogs.length > 0) {
    const savedDL = await DunningLog.insertMany(allDunningLogs);
    console.log(`✅ Created ${savedDL.length} dunning log entries`);
  }

  // Update totalVisits per member
  for (const { member } of createdMembers) {
    const visits = allCheckins.filter(c => c.memberId && c.memberId.toString() === member._id.toString());
    if (visits.length > 0) {
      const last = visits.sort((a, b) => b.checkInTime - a.checkInTime)[0];
      await Member.findByIdAndUpdate(member._id, { totalVisits: visits.length, lastVisit: last.checkInTime });
    }
  }
  console.log(`✅ Created ${createdMembers.length} member profiles with visit counts`);

  // ── CLASSES ────────────────────────────────────────────────────
  await Class.create([
    { name: 'Morning Yoga Flow', type: 'yoga', trainer: trainerUser._id, schedule: { dayOfWeek: [1,3,5], startTime: '06:00', endTime: '07:00', recurring: true }, maxCapacity: 20, difficulty: 'all_levels', room: 'Studio A', color: '#7851A9' },
    { name: 'HIIT Blast', type: 'hiit', trainer: trainerUser._id, schedule: { dayOfWeek: [2,4,6], startTime: '07:00', endTime: '07:45', recurring: true }, maxCapacity: 25, difficulty: 'advanced', room: 'Main Floor', color: '#6366f1' },
    { name: 'Strength Fundamentals', type: 'strength', trainer: trainerUser._id, schedule: { dayOfWeek: [1,2,3,4,5], startTime: '17:00', endTime: '18:00', recurring: true }, maxCapacity: 15, difficulty: 'beginner', room: 'Weight Room', color: '#8b5cf6' },
    { name: 'Zumba Party', type: 'zumba', trainer: trainerUser._id, schedule: { dayOfWeek: [1,3,5], startTime: '18:30', endTime: '19:15', recurring: true }, maxCapacity: 30, difficulty: 'all_levels', room: 'Studio A', color: '#DDA0DD' },
    { name: 'CrossFit WOD', type: 'crossfit', trainer: trainerUser._id, schedule: { dayOfWeek: [2,4,6], startTime: '06:00', endTime: '07:00', recurring: true }, maxCapacity: 12, difficulty: 'advanced', room: 'CrossFit Box', requiredTier: 'premium', color: '#330066' },
  ]);
  console.log('✅ Created 5 classes');

  // ── SUMMARY ────────────────────────────────────────────────────
  const totalRevenue = allPayments.reduce((s, p) => s + (p.amount || 0), 0);
  const overdueCount = defs.filter(d => d.overdue).length;
  const decCount = defs.filter(d => d.jd.getFullYear() === 2025).length;
  const janCount = defs.filter(d => d.jd.getFullYear() === 2026 && d.jd.getMonth() === 0).length;
  const febCount = defs.filter(d => d.jd.getFullYear() === 2026 && d.jd.getMonth() === 1).length;

  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║     EQUINOXX GYM – 3-Month Seed Complete       ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log(`║  Period:    Dec 2025 – Feb 2026                  ║`);
  console.log(`║  Plans:     ${plans.length} (Basic → VIP)                     ║`);
  console.log(`║  Members:   ${defs.length} total (Dec:${decCount} Jan:${janCount} Feb:${febCount})       ║`);
  console.log(`║  Dues:      ${overdueCount} overdue members with dunning logs   ║`);
  console.log(`║  Payments:  ${allPayments.length} records  ₹${totalRevenue.toLocaleString('en-IN')} total revenue ║`);
  console.log(`║  Check-ins: ${allCheckins.length} records                          ║`);
  console.log(`║  Dunning:   ${allDunningLogs.length} log entries                       ║`);
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║  admin@equinoxx.com      Admin@2026           ║');
  console.log('║  manager@equinoxx.com    Manager@2026         ║');
  console.log('║  trainer@equinoxx.com    Trainer@2026         ║');
  console.log('║  frontdesk@equinoxx.com  Frontdesk@2026       ║');
  console.log('║  srinivas@gmail.com         Member@2026          ║');
  console.log('╚══════════════════════════════════════════════════╝\n');

  process.exit(0);
};

seed().catch(err => {
  console.error('\n❌ Seed error:', err.message || err);
  process.exit(1);
});
