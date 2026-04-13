const express = require('express');
const router = express.Router();
const SupportTicket = require('../models/SupportTicket');
const Member = require('../models/Member');
const { protect } = require('../middleware/auth');

// ─── Create Ticket (Client) ──────────────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    const { subject, description, category, priority } = req.body;

    // Find the member record for this user (if exists)
    const member = await Member.findOne({ userId: req.user._id });

    const ticket = await SupportTicket.create({
      userId: req.user._id,
      memberId: member?._id,
      subject,
      description,
      category: category || 'other',
      priority: priority || 'medium',
    });

    res.status(201).json({ success: true, data: ticket });
  } catch (err) {
    console.error('[Support] Create ticket error:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── List My Tickets (Client) ────────────────────────────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const tickets = await SupportTicket.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('repliedBy', 'firstName lastName');

    res.json({ success: true, data: tickets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── List All Tickets (Admin) ────────────────────────────────────────────────
router.get('/', protect, async (req, res) => {
  try {
    // Only staff roles can list all
    if (req.user.role === 'Member') {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const { status, category, priority, page = 1, limit = 50 } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('userId', 'firstName lastName email')
        .populate('memberId', 'memberId')
        .populate('repliedBy', 'firstName lastName'),
      SupportTicket.countDocuments(filter),
    ]);

    res.json({ success: true, data: tickets, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Get Single Ticket ───────────────────────────────────────────────────────
router.get('/:id', protect, async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('userId', 'firstName lastName email')
      .populate('memberId', 'memberId')
      .populate('repliedBy', 'firstName lastName');

    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });

    // Members can only view their own tickets
    if (req.user.role === 'Member' && ticket.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    res.json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Admin Reply & Update Status ─────────────────────────────────────────────
router.put('/:id', protect, async (req, res) => {
  try {
    if (req.user.role === 'Member') {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const { adminReply, status } = req.body;
    const update = {};
    if (adminReply !== undefined) {
      update.adminReply = adminReply;
      update.repliedBy = req.user._id;
      update.repliedAt = new Date();
    }
    if (status) update.status = status;

    const ticket = await SupportTicket.findByIdAndUpdate(req.params.id, update, { new: true })
      .populate('userId', 'firstName lastName email')
      .populate('memberId', 'memberId')
      .populate('repliedBy', 'firstName lastName');

    if (!ticket) return res.status(404).json({ success: false, error: 'Ticket not found' });

    res.json({ success: true, data: ticket });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ─── Get Stats (Admin) ──────────────────────────────────────────────────────
router.get('/stats/overview', protect, async (req, res) => {
  try {
    if (req.user.role === 'Member') {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }

    const [open, inProgress, resolved, closed, total] = await Promise.all([
      SupportTicket.countDocuments({ status: 'open' }),
      SupportTicket.countDocuments({ status: 'in_progress' }),
      SupportTicket.countDocuments({ status: 'resolved' }),
      SupportTicket.countDocuments({ status: 'closed' }),
      SupportTicket.countDocuments(),
    ]);

    res.json({ success: true, data: { open, inProgress, resolved, closed, total } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

module.exports = router;
