const router = require('express').Router();
const Checkin = require('../models/Checkin');
const Member = require('../models/Member');
const { protect } = require('../middleware/auth');
const { isStaff } = require('../middleware/rbac');
const { checkGracePeriodAccess } = require('../utils/dunning');

// @POST /api/checkins - Process check-in (RFID/Biometric/Manual)
router.post('/', protect, async (req, res) => {
  try {
    const { method, rfidTag, biometricId, memberId, gateId } = req.body;

    let member;

    // Find member by access method
    if (rfidTag) {
      member = await Member.findOne({ rfidTag });
    } else if (biometricId) {
      member = await Member.findOne({ biometricId });
    } else if (memberId) {
      member = await Member.findById(memberId);
    } else {
      return res.status(400).json({ success: false, error: 'No identification method provided' });
    }

    if (!member) {
      // Log denied access attempt
      await Checkin.create({
        memberId: null,
        userId: req.user._id,
        method: method || 'manual',
        rfidTag,
        biometricId,
        accessGranted: false,
        denialReason: 'Member not found',
        gateId,
      });
      return res.status(404).json({
        success: false,
        error: 'Member not found',
        accessGranted: false,
      });
    }

    // Check access rights
    const accessCheck = checkGracePeriodAccess(member);

    const checkin = await Checkin.create({
      memberId: member._id,
      userId: member.userId,
      method: method || 'manual',
      rfidTag,
      biometricId,
      gateId,
      accessGranted: accessCheck.accessGranted,
      denialReason: accessCheck.accessGranted ? undefined : accessCheck.message,
      warningFlags: accessCheck.warnings || [],
    });

    if (accessCheck.accessGranted) {
      member.totalVisits += 1;
      member.lastVisit = new Date();
      await member.save();
    }

    await checkin.populate('memberId', 'memberId subscriptionStatus');

    res.json({
      success: true,
      data: {
        checkin,
        accessGranted: accessCheck.accessGranted,
        warnings: accessCheck.warnings,
        message: accessCheck.message,
        member: {
          memberId: member.memberId,
          name: member.memberId,
          status: member.subscriptionStatus,
          totalVisits: member.totalVisits,
        },
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/checkins/checkout
router.post('/checkout', protect, isStaff, async (req, res) => {
  try {
    const { checkinId }= req.body;
    const checkin = await Checkin.findById(checkinId);
    if (!checkin) return res.status(404).json({ success: false, error: 'Check-in not found' });

    checkin.checkOutTime = new Date();
    checkin.duration = Math.round((checkin.checkOutTime - checkin.checkInTime) / (1000 * 60));
    await checkin.save();

    res.json({ success: true, data: checkin });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @GET /api/checkins - List check-ins
router.get('/', protect, isStaff, async (req, res) => {
  try {
    const { page = 1, limit = 50, date, memberId } = req.query;
    const query = {};

    if (memberId) query.memberId = memberId;
    if (date) {
      const d = new Date(date);
      query.checkInTime = {
        $gte: d,
        $lt: new Date(d.getTime() + 24 * 60 * 60 * 1000),
      };
    } else {
      // Default: today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      query.checkInTime = { $gte: today };
    }

    const total = await Checkin.countDocuments(query);
    const checkins = await Checkin.find(query)
      .populate({
        path: 'memberId',
        select: 'memberId subscriptionStatus',
        populate: { path: 'userId', select: 'firstName lastName' },
      })
      .sort('-checkInTime')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: checkins,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit), totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/checkins/active - Currently in gym
router.get('/active', protect, isStaff, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const active = await Checkin.find({
      checkInTime: { $gte: today },
      checkOutTime: null,
      accessGranted: true,
    }).populate({
      path: 'memberId',
      select: 'memberId',
      populate: { path: 'userId', select: 'firstName lastName avatar' },
    }).sort('-checkInTime');

    res.json({ success: true, data: active, count: active.length });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
