/**
 * Proration Engine
 * Handles mid-cycle upgrades (immediate) and downgrades (delayed)
 */

const Member = require('../models/Member');
const Payment = require('../models/Payment');
const Plan = require('../models/Plan');
const { v4: uuidv4 } = require('uuid');

/**
 * Calculate proration for a mid-cycle upgrade
 * 
 * Algorithm:
 * 1. Calculate unused days on the current plan
 * 2. Issue credit for unused portion of current plan
 * 3. Calculate cost of new plan for remaining days
 * 4. Charge the difference
 * 
 * Example: $20/month plan -> $50/month upgrade at day 15
 *   Unused credit: ($20 / 30) * 15 = $10
 *   New plan cost: ($50 / 30) * 15 = $25
 *   Charge: $25 - $10 = $15
 */
const calculateUpgradeProration = (currentPlan, newPlan, member) => {
  const now = new Date();
  const cycleStart = new Date(member.subscriptionStart || member.billingCycleAnchor);
  const cycleEnd = new Date(member.subscriptionEnd);

  // Total days in the billing cycle
  const totalCycleDays = Math.ceil((cycleEnd - cycleStart) / (1000 * 60 * 60 * 24));
  
  // Days elapsed since cycle start
  const daysElapsed = Math.ceil((now - cycleStart) / (1000 * 60 * 60 * 24));
  
  // Days remaining in the cycle
  const daysRemaining = Math.max(totalCycleDays - daysElapsed, 0);

  if (daysRemaining <= 0) {
    return {
      unusedCredit: 0,
      newPlanCost: newPlan.totalPrice,
      chargeAmount: newPlan.totalPrice,
      daysRemaining: 0,
      daysElapsed: totalCycleDays,
      totalCycleDays,
    };
  }

  // Daily rate of current plan
  const currentDailyRate = currentPlan.totalPrice / totalCycleDays;
  
  // Credit for unused days on current plan
  const unusedCredit = Math.round(currentDailyRate * daysRemaining * 100) / 100;
  
  // Daily rate of new plan
  const newDailyRate = newPlan.totalPrice / totalCycleDays;
  
  // Cost of new plan for remaining days
  const newPlanCost = Math.round(newDailyRate * daysRemaining * 100) / 100;
  
  // Amount to charge (new cost minus credit)
  const chargeAmount = Math.max(Math.round((newPlanCost - unusedCredit) * 100) / 100, 0);

  return {
    unusedCredit,
    newPlanCost,
    chargeAmount,
    daysRemaining,
    daysElapsed,
    totalCycleDays,
    currentDailyRate: Math.round(currentDailyRate * 100) / 100,
    newDailyRate: Math.round(newDailyRate * 100) / 100,
  };
};

/**
 * Execute an immediate mid-cycle upgrade
 */
const executeUpgrade = async (memberId, newPlanId, collectedBy) => {
  const member = await Member.findById(memberId).populate('currentPlan');
  if (!member) throw new Error('Member not found');
  if (!member.currentPlan) throw new Error('No active subscription found');

  const newPlan = await Plan.findById(newPlanId);
  if (!newPlan) throw new Error('New plan not found');

  if (newPlan.totalPrice <= member.currentPlan.totalPrice) {
    throw new Error('Use downgrade for lower-tier plans');
  }

  const proration = calculateUpgradeProration(member.currentPlan, newPlan, member);

  // Create proration payment record
  const payment = new Payment({
    memberId: member._id,
    userId: member.userId,
    planId: newPlanId,
    idempotencyKey: uuidv4(),
    amount: proration.chargeAmount,
    type: 'upgrade_proration',
    method: 'cash',
    status: 'completed',
    prorationDetails: {
      previousPlan: member.currentPlan._id,
      newPlan: newPlanId,
      unusedDays: proration.daysRemaining,
      unusedCredit: proration.unusedCredit,
      newPlanCost: proration.newPlanCost,
      daysRemaining: proration.daysRemaining,
    },
    description: `Upgrade from ${member.currentPlan.name} to ${newPlan.name} (prorated)`,
    collectedBy,
  });
  await payment.save();

  // Update member's plan immediately
  const oldPlanId = member.currentPlan._id;
  member.currentPlan = newPlanId;
  member.subscriptionStatus = 'active';
  member.lastPaymentDate = new Date();
  await member.save();

  return {
    payment,
    proration,
    previousPlan: oldPlanId,
    newPlan: newPlanId,
    message: `Upgraded successfully. Charged ₹${proration.chargeAmount} (Credit: ₹${proration.unusedCredit}, New cost: ₹${proration.newPlanCost})`,
  };
};

/**
 * Schedule a delayed downgrade
 * User retains premium access until end of current billing cycle
 */
const scheduleDowngrade = async (memberId, newPlanId) => {
  const member = await Member.findById(memberId).populate('currentPlan');
  if (!member) throw new Error('Member not found');
  if (!member.currentPlan) throw new Error('No active subscription found');

  const newPlan = await Plan.findById(newPlanId);
  if (!newPlan) throw new Error('New plan not found');

  if (newPlan.totalPrice >= member.currentPlan.totalPrice) {
    throw new Error('Use upgrade for higher-tier plans');
  }

  // Schedule the downgrade for end of current cycle
  member.pendingDowngrade = newPlanId;
  await member.save();

  return {
    currentPlan: member.currentPlan.name,
    newPlan: newPlan.name,
    effectiveDate: member.subscriptionEnd,
    message: `Downgrade scheduled. You'll retain ${member.currentPlan.name} benefits until ${member.subscriptionEnd.toLocaleDateString()}. New plan (${newPlan.name}) starts on the next billing cycle.`,
  };
};

/**
 * Process all pending delayed downgrades (called by cron)
 */
const processDelayedDowngrades = async () => {
  const now = new Date();
  const members = await Member.find({
    pendingDowngrade: { $ne: null },
    subscriptionEnd: { $lte: now },
  }).populate('pendingDowngrade');

  let processed = 0;
  for (const member of members) {
    try {
      const newPlan = member.pendingDowngrade;
      member.currentPlan = newPlan._id;
      member.subscriptionStart = now;
      member.subscriptionEnd = new Date(now.getTime() + newPlan.duration * 24 * 60 * 60 * 1000);
      member.billingCycleAnchor = now;
      member.pendingDowngrade = null;
      await member.save();
      processed++;
      console.log(`[DOWNGRADE] Processed delayed downgrade for member ${member.memberId}`);
    } catch (err) {
      console.error(`[DOWNGRADE ERROR] Member ${member.memberId}: ${err.message}`);
    }
  }
  return processed;
};

module.exports = { calculateUpgradeProration, executeUpgrade, scheduleDowngrade, processDelayedDowngrades };
