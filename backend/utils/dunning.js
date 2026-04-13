/**
 * Dunning Management System
 * Automated payment failure recovery with 4-stage escalation
 * 
 * Stage 1 (Day 0):  Initial Notice - Polite notification
 * Stage 2 (Day 3):  Second Reminder - Request updated payment info
 * Stage 3 (Day 7):  Urgent Escalation - Warning of service limitations
 * Stage 4 (Day 14): Final Notice - Account suspension
 */

const Member = require('../models/Member');
const Payment = require('../models/Payment');
const DunningLog = require('../models/DunningLog');
const { sendDunningEmail } = require('./email');

const DUNNING_STAGES = [
  {
    stage: 1,
    name: 'initial_notice',
    dayOffset: 0,
    subject: 'Payment failed for your subscription',
    message: 'We noticed your recent payment didn\'t go through. Please update your payment method to continue enjoying uninterrupted gym access.',
    tone: 'polite',
    accessRestricted: false,
    lateFee: false,
  },
  {
    stage: 2,
    name: 'second_reminder',
    dayOffset: 3,
    subject: '[Action needed] Payment failed: Update payment information',
    message: 'Your payment is still pending. This might be due to an expired card. Please update your payment details at the front desk or through the app to avoid service interruption.',
    tone: 'helpful',
    accessRestricted: false,
    lateFee: false,
  },
  {
    stage: 3,
    name: 'urgent_escalation',
    dayOffset: 7,
    subject: 'Urgent: Payment overdue',
    message: 'Your payment is now 7 days overdue. Your grace period ends in 7 days. Please settle your dues immediately to avoid account suspension and late fees.',
    tone: 'urgent',
    accessRestricted: false,
    lateFee: true,
  },
  {
    stage: 4,
    name: 'final_notice',
    dayOffset: 14,
    subject: 'Final notice: Account suspension scheduled',
    message: 'This is your final notice. Your account will be suspended today due to non-payment. Please contact the front desk immediately to resolve this matter.',
    tone: 'firm',
    accessRestricted: true,
    lateFee: true,
  },
];

/**
 * Initiate dunning process for a member with a failed payment
 */
const initiateDunning = async (memberId, paymentId) => {
  const member = await Member.findById(memberId).populate('userId');
  if (!member) throw new Error('Member not found');

  const now = new Date();
  const gracePeriodDays = parseInt(process.env.GRACE_PERIOD_DAYS) || 14;

  // Set member to grace period
  member.subscriptionStatus = 'grace_period';
  member.paymentFailedAt = now;
  member.dunningStage = 1;
  member.gracePeriodEnd = new Date(now.getTime() + gracePeriodDays * 24 * 60 * 60 * 1000);
  await member.save();

  // Create Stage 1 dunning log
  const stage = DUNNING_STAGES[0];
  
  if (member.userId && member.userId.email) {
    await sendDunningEmail(member.userId.email, member.userId.firstName, stage);
  }

  await DunningLog.create({
    memberId,
    paymentId,
    stage: stage.stage,
    stageName: stage.name,
    communicationType: 'email',
    communicationSent: true,
    sentAt: now,
    templateUsed: stage.subject,
  });

  return {
    message: 'Dunning process initiated',
    stage: 1,
    gracePeriodEnd: member.gracePeriodEnd,
  };
};

/**
 * Process dunning escalation (called by cron daily)
 */
const processDunningCron = async () => {
  const now = new Date();
  const lateFeeAmount = parseInt(process.env.LATE_FEE_AMOUNT) || 200;

  // Find all members in grace period
  const membersInGrace = await Member.find({
    subscriptionStatus: 'grace_period',
    paymentFailedAt: { $ne: null },
  }).populate('userId');

  let processed = 0;
  for (const member of membersInGrace) {
    try {
      const daysSinceFailure = Math.floor((now - member.paymentFailedAt) / (1000 * 60 * 60 * 24));

      // Determine which stage we should be at
      let targetStage = null;
      for (let i = DUNNING_STAGES.length - 1; i >= 0; i--) {
        if (daysSinceFailure >= DUNNING_STAGES[i].dayOffset) {
          targetStage = DUNNING_STAGES[i];
          break;
        }
      }

      if (!targetStage || targetStage.stage <= member.dunningStage) continue;

      // Check if this stage log already exists
      const existingLog = await DunningLog.findOne({
        memberId: member._id,
        stage: targetStage.stage,
        paymentId: null, // Match by stage for same dunning cycle
      });
      if (existingLog) continue;

      if (member.userId && member.userId.email) {
        await sendDunningEmail(member.userId.email, member.userId.firstName, targetStage);
      }

      // Create dunning log
      const logData = {
        memberId: member._id,
        stage: targetStage.stage,
        stageName: targetStage.name,
        communicationType: 'email',
        communicationSent: true,
        sentAt: now,
        templateUsed: targetStage.subject,
      };

      // Apply late fee at stage 3+
      if (targetStage.lateFee && member.dunningStage < 3) {
        logData.lateFeeApplied = true;
        logData.lateFeeAmount = lateFeeAmount;
        member.outstandingBalance = (member.outstandingBalance || 0) + lateFeeAmount;
      }

      // Suspend account at stage 4
      if (targetStage.accessRestricted) {
        logData.accessRestricted = true;
        logData.accountSuspended = true;
        member.subscriptionStatus = 'expired';
      }

      await DunningLog.create(logData);
      member.dunningStage = targetStage.stage;
      await member.save();
      processed++;

      console.log(`[DUNNING] Member ${member.memberId}: Stage ${targetStage.stage} - ${targetStage.name}`);
    } catch (err) {
      console.error(`[DUNNING ERROR] Member ${member.memberId}: ${err.message}`);
    }
  }

  return processed;
};

/**
 * Resolve dunning (payment received)
 */
const resolveDunning = async (memberId, resolvedBy) => {
  const member = await Member.findById(memberId);
  if (!member) throw new Error('Member not found');

  // Reset dunning state
  member.subscriptionStatus = 'active';
  member.dunningStage = 0;
  member.paymentFailedAt = null;
  member.gracePeriodEnd = null;
  member.outstandingBalance = 0;
  await member.save();

  // Mark all open dunning logs as resolved
  await DunningLog.updateMany(
    { memberId, resolved: false },
    {
      resolved: true,
      resolvedAt: new Date(),
      resolvedBy,
      resolution: 'payment_received',
    }
  );

  return { message: 'Dunning resolved, membership reactivated' };
};

/**
 * Check member access during grace period
 * Returns whether access should be granted and any warnings
 */
const checkGracePeriodAccess = (member) => {
  if (member.subscriptionStatus === 'active' || member.subscriptionStatus === 'trial') {
    return { accessGranted: true, warnings: [] };
  }

  if (member.subscriptionStatus === 'grace_period') {
    const now = new Date();
    if (member.gracePeriodEnd && now <= member.gracePeriodEnd) {
      return {
        accessGranted: true,
        warnings: ['payment_overdue', 'grace_period'],
        message: `Payment overdue. Grace period ends ${member.gracePeriodEnd.toLocaleDateString()}`,
      };
    }
  }

  return {
    accessGranted: false,
    warnings: ['subscription_expired'],
    message: 'Subscription expired. Please renew at the front desk.',
  };
};

module.exports = { DUNNING_STAGES, initiateDunning, processDunningCron, resolveDunning, checkGracePeriodAccess };
