const router = require('express').Router();
const Payment = require('../models/Payment');
const Member = require('../models/Member');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { isStaff, isAdmin } = require('../middleware/rbac');
const { calculateGSTFromTotal, generateInvoiceData } = require('../utils/gst');
const { initiateDunning, resolveDunning } = require('../utils/dunning');
const { sendPaymentReceiptEmail } = require('../utils/email');
const { v4: uuidv4 } = require('uuid');

// @GET /api/payments - List payments
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 20, memberId, status, type, startDate, endDate, method, dateFrom, dateTo } = req.query;
    const query = {};

    // Members see only their own payments
    if (req.user.role === 'Member') {
      const member = await Member.findOne({ userId: req.user._id });
      if (!member) return res.status(404).json({ success: false, error: 'Member profile not found' });
      query.memberId = member._id;
    } else if (memberId) {
      query.memberId = memberId;
    }

    if (status) query.status = status;
    if (type) query.type = type;
    if (method) query.method = method;
    if (startDate || endDate || dateFrom || dateTo) {
      query.createdAt = {};
      if (startDate || dateFrom) query.createdAt.$gte = new Date(startDate || dateFrom);
      if (endDate || dateTo) query.createdAt.$lte = new Date(endDate || dateTo);
    }

    const total = await Payment.countDocuments(query);
    const payments = await Payment.find(query)
      .populate({ path: 'memberId', select: 'memberId userId', populate: { path: 'userId', select: 'firstName lastName email phone' } })
      .populate('userId', 'firstName lastName email')
      .populate('planId', 'name tier totalPrice')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: payments,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/payments/revenue - Revenue analytics
router.get('/revenue', protect, isAdmin, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [thisMonth, lastMonth, totalRevenue, failedPayments] = await Promise.all([
      Payment.aggregate([
        { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed', createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Payment.countDocuments({ status: 'failed' }),
    ]);

    const thisMonthRevenue = thisMonth[0]?.total || 0;
    const lastMonthRevenue = lastMonth[0]?.total || 0;
    const growthRate = lastMonthRevenue > 0
      ? Math.round(((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 * 10) / 10
      : 0;

    // Monthly revenue for chart (last 6 months)
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthlyRevenue = await Payment.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    // Revenue by payment method
    const byMethod = await Payment.aggregate([
      { $match: { status: 'completed', createdAt: { $gte: startOfMonth } } },
      { $group: { _id: '$method', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]);

    res.json({
      success: true,
      data: {
        thisMonth: { revenue: thisMonthRevenue, transactions: thisMonth[0]?.count || 0 },
        lastMonth: { revenue: lastMonthRevenue, transactions: lastMonth[0]?.count || 0 },
        growthRate,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalTransactions: totalRevenue[0]?.count || 0,
        failedPayments,
        monthlyRevenue,
        byMethod,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/payments - Record payment
router.post('/', protect, isStaff, async (req, res) => {
  try {
    const { memberId, amount, method, type, planId, description, idempotencyKey, status: reqStatus } = req.body;

    // Idempotency check
    const iKey = idempotencyKey || uuidv4();
    const existing = await Payment.findOne({ idempotencyKey: iKey });
    if (existing) {
      return res.json({ success: true, data: existing, message: 'Payment already processed (idempotent)' });
    }

    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    const gst = calculateGSTFromTotal(amount);

    const payment = await Payment.create({
      memberId,
      userId: member.userId,
      planId,
      idempotencyKey: iKey,
      amount,
      baseAmount: gst.baseAmount,
      cgst: gst.cgst,
      sgst: gst.sgst,
      type: type || 'subscription',
      method: method || 'cash',
      status: reqStatus || 'completed',
      description,
      collectedBy: req.user._id,
    });

    // Update member payment info (only for completed payments)
    if (payment.status === 'completed') {
      member.lastPaymentDate = new Date();
      if (member.subscriptionStatus === 'grace_period' || member.dunningStage > 0) {
        await resolveDunning(memberId, req.user._id);
      }

      // --- Subscription extension logic ---
      // When recording a subscription payment with a plan, extend (or start) the membership
      if ((type === 'subscription' || !type) && planId) {
        const plan = await require('../models/Plan').findById(planId);
        if (plan) {
          const now = new Date();
          const currentEnd = member.subscriptionEnd ? new Date(member.subscriptionEnd) : null;
          const hasRemainingDays = currentEnd && currentEnd > now;

          // If member has remaining days, extend from current end; otherwise start from today
          const startFrom = hasRemainingDays ? currentEnd : now;
          const newEnd = new Date(startFrom.getTime() + plan.duration * 24 * 60 * 60 * 1000);

          member.currentPlan = plan._id;
          member.subscriptionStatus = 'active';
          if (!hasRemainingDays) {
            member.subscriptionStart = now;
          }
          member.subscriptionEnd = newEnd;
          member.billingCycleAnchor = now;
          member.trialEndsAt = null;
          member.dunningStage = 0;
          member.paymentFailedAt = null;
          member.gracePeriodEnd = null;
        }
      }

      await member.save();
    }

    const populated = await Payment.findById(payment._id)
      .populate('memberId', 'memberId')
      .populate('userId', 'firstName lastName')
      .populate('planId', 'name');

    // Send payment receipt email (non-blocking)
    const user = await User.findById(member.userId);
    if (user) {
      sendPaymentReceiptEmail(user.email, user.firstName, {
        invoiceNumber: payment.invoiceNumber,
        amount: payment.amount,
        method: payment.method,
        cgst: payment.cgst,
        sgst: payment.sgst,
      }).catch(err => console.error('[EMAIL] Receipt email failed:', err.message));
    }

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/payments/simulate-failure - Simulate payment failure (for testing)
router.post('/simulate-failure', protect, isAdmin, async (req, res) => {
  try {
    const { memberId } = req.body;
    const member = await Member.findById(memberId);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    const payment = await Payment.create({
      memberId,
      userId: member.userId,
      planId: member.currentPlan,
      idempotencyKey: uuidv4(),
      amount: 0,
      type: 'subscription',
      status: 'failed',
      failureReason: 'Simulated payment failure for testing',
    });

    const dunningResult = await initiateDunning(memberId, payment._id);

    res.json({
      success: true,
      data: { payment, dunning: dunningResult },
      message: 'Payment failure simulated. Dunning process initiated.',
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @GET /api/payments/:id/invoice - Get invoice
router.get('/:id/invoice', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('memberId')
      .populate('userId', 'firstName lastName email phone')
      .populate('planId');

    if (!payment) return res.status(404).json({ success: false, error: 'Payment not found' });

    // Members can only view their own invoices
    if (req.user.role === 'Member' && payment.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const invoice = generateInvoiceData(payment, payment.planId, payment.memberId, payment.userId);
    res.json({ success: true, data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
