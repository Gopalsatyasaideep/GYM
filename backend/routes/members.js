const router = require('express').Router();
const Member = require('../models/Member');
const User = require('../models/User');
const Plan = require('../models/Plan');
const { protect } = require('../middleware/auth');
const { authorize, isAdmin, isStaff } = require('../middleware/rbac');
const { sendWelcomeEmail } = require('../utils/email');
const crypto = require('crypto');

// @GET /api/members - List all members (staff+)
router.get('/', protect, isStaff, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      plan,
      sort = '-createdAt',
    } = req.query;

    const query = {};
    if (status) query.subscriptionStatus = status;
    if (plan) query.currentPlan = plan;

    if (search) {
      const users = await User.find({
        $or: [
          { firstName: { $regex: search, $options: 'i' } },
          { lastName: { $regex: search, $options: 'i' } },
          { email: { $regex: search, $options: 'i' } },
          { phone: { $regex: search, $options: 'i' } },
        ],
      }).select('_id');
      query.userId = { $in: users.map(u => u._id) };
    }

    const total = await Member.countDocuments(query);
    const members = await Member.find(query)
      .populate('userId', 'firstName lastName email phone avatar role isActive')
      .populate('currentPlan', 'name tier totalPrice durationType')
      .populate('pendingDowngrade', 'name tier totalPrice')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: members,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/members/stats - Member statistics
router.get('/stats', protect, isStaff, async (req, res) => {
  try {
    const [total, active, trial, expired, frozen, grace] = await Promise.all([
      Member.countDocuments(),
      Member.countDocuments({ subscriptionStatus: 'active' }),
      Member.countDocuments({ subscriptionStatus: 'trial' }),
      Member.countDocuments({ subscriptionStatus: 'expired' }),
      Member.countDocuments({ subscriptionStatus: 'frozen' }),
      Member.countDocuments({ subscriptionStatus: 'grace_period' }),
    ]);

    // New members this month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const newThisMonth = await Member.countDocuments({ createdAt: { $gte: startOfMonth } });

    // Members expiring in 7 days
    const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const expiringSoon = await Member.countDocuments({
      subscriptionEnd: { $lte: sevenDaysFromNow, $gte: new Date() },
      subscriptionStatus: 'active',
    });

    res.json({
      success: true,
      data: { total, active, trial, expired, frozen, grace, newThisMonth, expiringSoon },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/members/:id - Get single member
router.get('/:id', protect, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id)
      .populate('userId', 'firstName lastName email phone avatar role isActive createdAt lastLogin')
      .populate('currentPlan')
      .populate('pendingDowngrade');

    if (!member) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }

    // Members can only view their own profile
    if (req.user.role === 'Member' && member.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    res.json({ success: true, data: member });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/members - Create member (staff) & send credentials via email
router.post('/', protect, isStaff, async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, planId, ...memberData } = req.body;

    // Generate a secure random password if not provided
    const generatedPassword = password || `GBG@${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    // Create user account
    const user = await User.create({
      email,
      password: generatedPassword,
      firstName,
      lastName,
      phone,
      role: 'Member',
    });

    // Create member profile
    const member = new Member({
      userId: user._id,
      ...memberData,
    });

    // Assign plan if provided
    if (planId) {
      const plan = await Plan.findById(planId);
      if (plan) {
        member.currentPlan = plan._id;
        member.subscriptionStatus = 'active';
        member.subscriptionStart = new Date();
        member.subscriptionEnd = new Date(Date.now() + plan.duration * 24 * 60 * 60 * 1000);
        member.billingCycleAnchor = new Date();
      }
    } else {
      member.subscriptionStatus = 'trial';
      member.trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    }

    await member.save();

    // Send welcome email with login credentials (non-blocking)
    sendWelcomeEmail(email, firstName, lastName, generatedPassword)
      .then(result => {
        if (result.success) {
          console.log(`[MEMBER] Welcome email sent to ${email}`);
        }
      })
      .catch(err => console.error(`[MEMBER] Email failed for ${email}:`, err.message));

    const populatedMember = await Member.findById(member._id)
      .populate('userId', 'firstName lastName email phone')
      .populate('currentPlan');

    res.status(201).json({
      success: true,
      data: populatedMember,
      message: `Member created successfully. Login credentials sent to ${email}`,
      emailSent: true,
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/members/:id - Update member
router.put('/:id', protect, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }

    // Members can only update their own profile (limited fields)
    if (req.user.role === 'Member') {
      if (member.userId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      // Only allow members to update certain fields
      const allowedFields = ['height', 'weight', 'fitnessGoal', 'medicalNotes', 'emergencyContact'];
      Object.keys(req.body).forEach(key => {
        if (allowedFields.includes(key)) member[key] = req.body[key];
      });
    } else {
      // Staff can update all fields
      Object.assign(member, req.body);
    }

    await member.save();

    // Also update user fields if provided
    if (req.body.firstName || req.body.lastName || req.body.phone) {
      await User.findByIdAndUpdate(member.userId, {
        ...(req.body.firstName && { firstName: req.body.firstName }),
        ...(req.body.lastName && { lastName: req.body.lastName }),
        ...(req.body.phone && { phone: req.body.phone }),
      });
    }

    const updatedMember = await Member.findById(member._id)
      .populate('userId', 'firstName lastName email phone')
      .populate('currentPlan');

    res.json({ success: true, data: updatedMember });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/members/:id/freeze - Freeze membership
router.put('/:id/freeze', protect, isStaff, async (req, res) => {
  try {
    const { freezeUntil } = req.body;
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    member.subscriptionStatus = 'frozen';
    member.frozenAt = new Date();
    member.frozenUntil = freezeUntil ? new Date(freezeUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await member.save();

    res.json({ success: true, data: member, message: `Membership frozen until ${member.frozenUntil.toLocaleDateString()}` });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/members/:id/unfreeze - Unfreeze membership
router.put('/:id/unfreeze', protect, isStaff, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    // Extend subscription by frozen duration
    const frozenDays = Math.ceil((new Date() - member.frozenAt) / (1000 * 60 * 60 * 24));
    if (member.subscriptionEnd) {
      member.subscriptionEnd = new Date(member.subscriptionEnd.getTime() + frozenDays * 24 * 60 * 60 * 1000);
    }

    member.subscriptionStatus = 'active';
    member.frozenAt = null;
    member.frozenUntil = null;
    await member.save();

    res.json({ success: true, data: member, message: `Membership unfrozen. Extended by ${frozenDays} days.` });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @DELETE /api/members/:id - Deactivate member
router.delete('/:id', protect, isAdmin, async (req, res) => {
  try {
    const member = await Member.findById(req.params.id);
    if (!member) return res.status(404).json({ success: false, error: 'Member not found' });

    member.subscriptionStatus = 'cancelled';
    await member.save();

    await User.findByIdAndUpdate(member.userId, { isActive: false });

    res.json({ success: true, message: 'Member deactivated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
