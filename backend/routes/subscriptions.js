const router = require('express').Router();
const Plan = require('../models/Plan');
const Member = require('../models/Member');
const { protect } = require('../middleware/auth');
const { isAdmin } = require('../middleware/rbac');
const { executeUpgrade, scheduleDowngrade, calculateUpgradeProration } = require('../utils/proration');

// @GET /api/subscriptions/plans - List all plans
router.get('/plans', async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort('sortOrder totalPrice');
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/subscriptions/plans/:id
router.get('/plans/:id', async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/plans - Create plan (admin)
router.post('/plans', protect, isAdmin, async (req, res) => {
  try {
    const plan = await Plan.create(req.body);
    res.status(201).json({ success: true, data: plan });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/subscriptions/plans/:id - Update plan (admin)
router.put('/plans/:id', protect, isAdmin, async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    Object.assign(plan, req.body);
    await plan.save();
    res.json({ success: true, data: plan });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @DELETE /api/subscriptions/plans/:id - Deactivate plan (admin)
router.delete('/plans/:id', protect, isAdmin, async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });
    res.json({ success: true, message: 'Plan deactivated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/assign - Assign plan to member
router.post('/assign', protect, isAdmin, async (req, res) => {
  try {
    const { memberId, planId, forceImmediate } = req.body;

    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, error: 'Plan not found' });

    const now = new Date();
    const currentEnd = member.subscriptionEnd ? new Date(member.subscriptionEnd) : null;
    const hasRemainingDays = currentEnd && currentEnd > now;

    if (hasRemainingDays && !forceImmediate) {
      // Member still has an active plan — queue the new plan to start after it expires.
      // Keep currentPlan unchanged; extend subscriptionEnd by the new plan's duration.
      const newEnd = new Date(currentEnd.getTime() + plan.duration * 24 * 60 * 60 * 1000);
      member.pendingDowngrade = plan._id;
      member.subscriptionEnd = newEnd;
      member.dunningStage = 0;
      member.paymentFailedAt = null;
      member.gracePeriodEnd = null;
    } else {
      // Activate immediately (no existing plan, OR admin chose force immediate)
      member.currentPlan = plan._id;
      member.subscriptionStatus = 'active';
      member.subscriptionStart = now;
      member.subscriptionEnd = new Date(now.getTime() + plan.duration * 24 * 60 * 60 * 1000);
      member.billingCycleAnchor = now;
      member.trialEndsAt = null;
      member.pendingDowngrade = null;
      member.dunningStage = 0;
      member.paymentFailedAt = null;
      member.gracePeriodEnd = null;
    }
    await member.save();

    const populated = await Member.findById(member._id)
      .populate('userId', 'firstName lastName email')
      .populate('currentPlan')
      .populate('pendingDowngrade');

    const message = (hasRemainingDays && !forceImmediate)
      ? `${plan.name} queued — will activate after current plan expires on ${currentEnd.toLocaleDateString('en-IN')}`
      : `${plan.name} activated successfully`;

    res.json({ success: true, data: populated, message });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/upgrade - Mid-cycle upgrade with proration
router.post('/upgrade', protect, async (req, res) => {
  try {
    const { memberId, newPlanId } = req.body;
    
    // Members can upgrade themselves; staff can upgrade any member
    if (req.user.role === 'Member') {
      const member = await Member.findOne({ userId: req.user._id });
      if (!member || member._id.toString() !== memberId) {
        return res.status(403).json({ success: false, error: 'Can only upgrade your own subscription' });
      }
    }

    const result = await executeUpgrade(memberId, newPlanId, req.user._id);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/downgrade - Schedule delayed downgrade
router.post('/downgrade', protect, async (req, res) => {
  try {
    const { memberId, newPlanId } = req.body;

    if (req.user.role === 'Member') {
      const member = await Member.findOne({ userId: req.user._id });
      if (!member || member._id.toString() !== memberId) {
        return res.status(403).json({ success: false, error: 'Can only downgrade your own subscription' });
      }
    }

    const result = await scheduleDowngrade(memberId, newPlanId);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/proration-preview - Preview proration calculation
router.post('/proration-preview', protect, async (req, res) => {
  try {
    const { memberId, newPlanId } = req.body;

    const member = await Member.findById(memberId).populate('currentPlan');
    if (!member || !member.currentPlan) {
      return res.status(404).json({ success: false, error: 'Member or plan not found' });
    }

    const newPlan = await Plan.findById(newPlanId);
    if (!newPlan) return res.status(404).json({ success: false, error: 'New plan not found' });

    const proration = calculateUpgradeProration(member.currentPlan, newPlan, member);

    res.json({
      success: true,
      data: {
        currentPlan: { name: member.currentPlan.name, price: member.currentPlan.totalPrice },
        newPlan: { name: newPlan.name, price: newPlan.totalPrice },
        ...proration,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/renew - Renew subscription
router.post('/renew', protect, async (req, res) => {
  try {
    const { memberId } = req.body;

    const member = await Member.findById(memberId).populate('currentPlan');
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });
    if (!member.currentPlan) return res.status(400).json({ success: false, error: 'No plan assigned' });

    const now = new Date();
    const plan = member.currentPlan;

    member.subscriptionStart = now;
    member.subscriptionEnd = new Date(now.getTime() + plan.duration * 24 * 60 * 60 * 1000);
    member.billingCycleAnchor = now;
    member.subscriptionStatus = 'active';
    member.dunningStage = 0;
    member.paymentFailedAt = null;
    member.gracePeriodEnd = null;
    member.lastPaymentDate = now;
    await member.save();

    res.json({ success: true, data: member, message: 'Subscription renewed successfully' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/subscriptions/schedule-change — Member schedules a plan change for next cycle
router.post('/schedule-change', protect, async (req, res) => {
  try {
    const { newPlanId } = req.body;

    // Only members can use this route
    if (req.user.role !== 'Member') {
      return res.status(403).json({ success: false, error: 'Only members can schedule plan changes' });
    }

    const member = await Member.findOne({ userId: req.user._id }).populate('currentPlan');
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });
    if (!member.currentPlan) return res.status(400).json({ success: false, error: 'No active subscription' });

    const newPlan = await Plan.findById(newPlanId);
    if (!newPlan) return res.status(404).json({ success: false, error: 'Plan not found' });
    if (!newPlan.isActive) return res.status(400).json({ success: false, error: 'Plan is not available' });

    if (member.currentPlan._id.toString() === newPlanId) {
      return res.status(400).json({ success: false, error: 'You are already on this plan' });
    }

    // Schedule the change for the next billing cycle (reuse pendingDowngrade field)
    member.pendingDowngrade = newPlanId;
    await member.save();

    const effectiveDate = member.subscriptionEnd
      ? new Date(member.subscriptionEnd).toLocaleDateString('en-IN')
      : 'next billing cycle';

    return res.json({
      success: true,
      data: {
        currentPlan: member.currentPlan.name,
        newPlan: newPlan.name,
        effectiveDate: member.subscriptionEnd,
      },
      message: `Plan change scheduled! You'll continue with ${member.currentPlan.name} until ${effectiveDate}. ${newPlan.name} will activate on your next billing cycle.`,
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @DELETE /api/subscriptions/cancel-scheduled-change — Cancel a pending plan change
router.delete('/cancel-scheduled-change', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Member') {
      return res.status(403).json({ success: false, error: 'Only members can cancel scheduled changes' });
    }

    const member = await Member.findOne({ userId: req.user._id });
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    if (!member.pendingDowngrade) {
      return res.status(400).json({ success: false, error: 'No pending plan change to cancel' });
    }

    member.pendingDowngrade = null;
    await member.save();

    return res.json({ success: true, message: 'Scheduled plan change cancelled.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
