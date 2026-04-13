const router = require('express').Router();
const Member = require('../models/Member');
const User = require('../models/User');
const Payment = require('../models/Payment');
const Checkin = require('../models/Checkin');
const Booking = require('../models/Booking');
const Class = require('../models/Class');
const Plan = require('../models/Plan');
const DunningLog = require('../models/DunningLog');
const { protect } = require('../middleware/auth');
const { isStaff, isAdmin } = require('../middleware/rbac');

// @GET /api/dashboard/search - Universal search across all entities
router.get('/search', protect, isStaff, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ success: true, data: { members: [], payments: [], classes: [], plans: [] } });
    }

    const regex = new RegExp(q, 'i');

    // Search members via User details
    const matchedUsers = await User.find({
      $or: [
        { firstName: regex },
        { lastName: regex },
        { email: regex },
        { phone: regex },
      ],
    }).select('_id').limit(20);

    const memberQuery = {
      $or: [
        { userId: { $in: matchedUsers.map(u => u._id) } },
        { memberId: regex },
        { barcode: regex },
        { tags: regex },
      ],
    };

    const [members, payments, classes, plans] = await Promise.all([
      Member.find(memberQuery)
        .populate('userId', 'firstName lastName email phone avatar')
        .populate('currentPlan', 'name tier')
        .limit(8),
      Payment.find({
        $or: [
          { invoiceNumber: regex },
          { description: regex },
        ],
      })
        .populate({ path: 'memberId', select: 'memberId', populate: { path: 'userId', select: 'firstName lastName' } })
        .limit(5),
      Class.find({
        $or: [
          { name: regex },
          { type: regex },
          { trainer: regex },
          { room: regex },
        ],
      }).limit(5),
      Plan.find({
        $or: [
          { name: regex },
          { tier: regex },
          { description: regex },
        ],
      }).limit(5),
    ]);

    res.json({
      success: true,
      data: { members, payments, classes, plans },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/dashboard/admin - Admin dashboard KPIs
router.get('/admin', protect, isStaff, async (req, res) => {
  try {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalMembers,
      activeMembers,
      trialMembers,
      expiredMembers,
      frozenMembers,
      graceMembers,
      todayCheckins,
      activeInGym,
      monthRevenue,
      todayRevenue,
      pendingDunning,
      todayBookings,
      upcomingClasses,
      newMembersThisMonth,
    ] = await Promise.all([
      Member.countDocuments(),
      Member.countDocuments({ subscriptionStatus: 'active' }),
      Member.countDocuments({ subscriptionStatus: 'trial' }),
      Member.countDocuments({ subscriptionStatus: 'expired' }),
      Member.countDocuments({ subscriptionStatus: 'frozen' }),
      Member.countDocuments({ subscriptionStatus: 'grace_period' }),
      Checkin.countDocuments({ checkInTime: { $gte: today }, accessGranted: true }),
      Checkin.countDocuments({ checkInTime: { $gte: today }, checkOutTime: null, accessGranted: true }),
      Payment.aggregate([
        { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', createdAt: { $gte: today } } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Member.countDocuments({ dunningStage: { $gt: 0 } }),
      Booking.countDocuments({ date: { $gte: today, $lt: new Date(today.getTime() + 24 * 60 * 60 * 1000) } }),
      Class.countDocuments({ isActive: true }),
      Member.countDocuments({ createdAt: { $gte: startOfMonth } }),
    ]);

    // Hourly check-in distribution for today
    const hourlyCheckins = await Checkin.aggregate([
      { $match: { checkInTime: { $gte: today }, accessGranted: true } },
      { $group: { _id: { $hour: '$checkInTime' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Membership distribution by plan tier
    const planDistribution = await Member.aggregate([
      { $match: { currentPlan: { $ne: null } } },
      { $lookup: { from: 'plans', localField: 'currentPlan', foreignField: '_id', as: 'plan' } },
      { $unwind: '$plan' },
      { $group: { _id: '$plan.tier', count: { $sum: 1 }, name: { $first: '$plan.name' } } },
    ]);

    // Recent dunning alerts
    const recentDunning = await DunningLog.find({ resolved: false })
      .populate({ path: 'memberId', select: 'memberId', populate: { path: 'userId', select: 'firstName lastName' } })
      .sort('-createdAt')
      .limit(5);

    // Expiring soon (next 7 days)
    const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const expiringSoon = await Member.find({
      subscriptionEnd: { $gte: now, $lte: sevenDaysFromNow },
      subscriptionStatus: 'active',
    })
      .populate('userId', 'firstName lastName phone')
      .populate('currentPlan', 'name')
      .limit(10);

    // Payment alerts - members with subscriptions ending soon, categorized by urgency
    const todayEnd = new Date(today.getTime() + 24 * 60 * 60 * 1000);
    const [expiredMemberships, overdueMembers, dueTodayMembers, dueIn1Day, dueIn2Days, dueIn3Days, declinedPayments] = await Promise.all([
      // Expired - subscription strictly expired
      Member.find({
        subscriptionStatus: 'expired',
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Overdue - subscription ended but still marked active/grace
      Member.find({
        subscriptionEnd: { $lt: today },
        subscriptionStatus: { $in: ['active', 'grace_period'] },
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Due today
      Member.find({
        subscriptionEnd: { $gte: today, $lt: todayEnd },
        subscriptionStatus: 'active',
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Due in 1 day
      Member.find({
        subscriptionEnd: { $gte: todayEnd, $lt: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000) },
        subscriptionStatus: 'active',
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Due in 2 days
      Member.find({
        subscriptionEnd: { $gte: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000), $lt: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000) },
        subscriptionStatus: 'active',
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Due in 3 days
      Member.find({
        subscriptionEnd: { $gte: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000), $lt: new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000) },
        subscriptionStatus: 'active',
      }).populate('userId', 'firstName lastName phone').populate('currentPlan', 'name totalPrice').limit(10),
      // Declined/failed recent payments (last 7 days)
      Payment.find({ status: 'failed', createdAt: { $gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } })
        .populate({ path: 'memberId', select: 'memberId userId', populate: { path: 'userId', select: 'firstName lastName phone' } })
        .sort('-createdAt').limit(10),
    ]);

    res.json({
      success: true,
      data: {
        kpis: {
          totalMembers,
          activeMembers,
          trialMembers,
          expiredMembers,
          frozenMembers,
          graceMembers,
          todayCheckins,
          activeInGym,
          monthRevenue: monthRevenue[0]?.total || 0,
          todayRevenue: todayRevenue[0]?.total || 0,
          pendingDunning,
          todayBookings,
          upcomingClasses,
          newMembersThisMonth,
        },
        hourlyCheckins,
        planDistribution,
        recentDunning,
        expiringSoon,
        paymentAlerts: {
          expiredQueue: expiredMemberships,
          overdue: overdueMembers,
          dueToday: dueTodayMembers,
          dueIn1Day,
          dueIn2Days,
          dueIn3Days,
          declined: declinedPayments,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/dashboard/member - Member personal dashboard
router.get('/member', protect, async (req, res) => {
  try {
    const member = await Member.findOne({ userId: req.user._id })
      .populate('currentPlan')
      .populate('pendingDowngrade', 'name tier totalPrice');

    if (!member) {
      return res.status(404).json({ success: false, error: 'Member profile not found' });
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Recent check-ins
    const recentCheckins = await Checkin.find({
      memberId: member._id,
      checkInTime: { $gte: thirtyDaysAgo },
      accessGranted: true,
    }).sort('-checkInTime').limit(10);

    // Upcoming bookings
    const upcomingBookings = await Booking.find({
      memberId: member._id,
      date: { $gte: now },
      status: { $in: ['confirmed', 'waitlisted'] },
    })
      .populate('classId', 'name type schedule room trainer color')
      .sort('date')
      .limit(5);

    // Recent payments
    const recentPayments = await Payment.find({
      memberId: member._id,
      status: 'completed',
    })
      .populate('planId', 'name')
      .sort('-createdAt')
      .limit(5);

    // Visit stats
    const monthlyVisits = await Checkin.countDocuments({
      memberId: member._id,
      checkInTime: { $gte: thirtyDaysAgo },
      accessGranted: true,
    });

    // Subscription days remaining
    let daysRemaining = 0;
    if (member.subscriptionEnd) {
      daysRemaining = Math.max(0, Math.ceil((member.subscriptionEnd - now) / (1000 * 60 * 60 * 24)));
    }

    res.json({
      success: true,
      data: {
        member,
        stats: {
          totalVisits: member.totalVisits,
          monthlyVisits,
          daysRemaining,
          subscriptionStatus: member.subscriptionStatus,
        },
        recentCheckins,
        upcomingBookings,
        recentPayments,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
