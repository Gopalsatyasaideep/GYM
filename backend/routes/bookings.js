const router = require('express').Router();
const Booking = require('../models/Booking');
const Class = require('../models/Class');
const Member = require('../models/Member');
const { protect } = require('../middleware/auth');

// @GET /api/bookings
router.get('/', protect, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, classId, date } = req.query;
    const query = {};

    if (req.user.role === 'Member') {
      const member = await Member.findOne({ userId: req.user._id });
      if (!member) return res.status(404).json({ success: false, error: 'Member not found' });
      query.memberId = member._id;
    }

    if (status) query.status = status;
    if (classId) query.classId = classId;
    if (date) {
      const d = new Date(date);
      query.date = { $gte: d, $lt: new Date(d.getTime() + 24 * 60 * 60 * 1000) };
    }

    const total = await Booking.countDocuments(query);
    const bookings = await Booking.find(query)
      .populate('classId', 'name type schedule room color')
      .populate('memberId', 'memberId')
      .populate('userId', 'firstName lastName')
      .sort('-date')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: bookings,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/bookings - Book a class
router.post('/', protect, async (req, res) => {
  try {
    const { classId, date } = req.body;
    let { memberId } = req.body;

    // Members book for themselves
    if (req.user.role === 'Member') {
      const member = await Member.findOne({ userId: req.user._id });
      if (!member) return res.status(404).json({ success: false, error: 'Member not found' });
      memberId = member._id;

      // Check active subscription
      if (!['active', 'trial', 'grace_period'].includes(member.subscriptionStatus)) {
        return res.status(403).json({ success: false, error: 'Active subscription required to book classes' });
      }
    }

    const cls = await Class.findById(classId);
    if (!cls) return res.status(404).json({ success: false, error: 'Class not found' });
    if (!cls.isActive) return res.status(400).json({ success: false, error: 'Class is not active' });

    // Check capacity
    let status = 'confirmed';
    let waitlistPosition = null;

    if (cls.currentBookings >= cls.maxCapacity) {
      if (!cls.waitlistEnabled) {
        return res.status(400).json({ success: false, error: 'Class is full' });
      }
      const waitlistCount = await Booking.countDocuments({ classId, date: new Date(date), status: 'waitlisted' });
      if (waitlistCount >= cls.maxWaitlist) {
        return res.status(400).json({ success: false, error: 'Waitlist is full' });
      }
      status = 'waitlisted';
      waitlistPosition = waitlistCount + 1;
    }

    const booking = await Booking.create({
      classId,
      memberId,
      userId: req.user._id,
      date: new Date(date),
      status,
      waitlistPosition,
    });

    if (status === 'confirmed') {
      cls.currentBookings += 1;
      await cls.save();
    }

    const populated = await Booking.findById(booking._id)
      .populate('classId', 'name type schedule room')
      .populate('memberId', 'memberId');

    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'Already booked for this class on this date' });
    }
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/bookings/:id/cancel
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ success: false, error: 'Booking not found' });

    // Members can only cancel their own bookings
    if (req.user.role === 'Member' && booking.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    booking.status = 'cancelled';
    booking.cancelledAt = new Date();
    booking.cancelReason = req.body.reason || 'User cancelled';
    await booking.save();

    // Reduce booking count and promote from waitlist
    const cls = await Class.findById(booking.classId);
    if (cls && cls.currentBookings > 0) {
      cls.currentBookings -= 1;
      await cls.save();

      // Promote first waitlisted person
      const nextInLine = await Booking.findOne({
        classId: booking.classId,
        date: booking.date,
        status: 'waitlisted',
      }).sort('waitlistPosition');

      if (nextInLine) {
        nextInLine.status = 'confirmed';
        nextInLine.waitlistPosition = null;
        await nextInLine.save();
        cls.currentBookings += 1;
        await cls.save();
      }
    }

    res.json({ success: true, message: 'Booking cancelled' });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
