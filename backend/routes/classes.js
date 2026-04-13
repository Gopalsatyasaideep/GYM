const router = require('express').Router();
const Class = require('../models/Class');
const { protect } = require('../middleware/auth');
const { authorize, isStaff } = require('../middleware/rbac');

// @GET /api/classes - List classes
router.get('/', async (req, res) => {
  try {
    const { type, trainer, day, active = 'true' } = req.query;
    const query = {};
    if (active === 'true') query.isActive = true;
    if (type) query.type = type;
    if (trainer) query.trainer = trainer;
    if (day !== undefined) query['schedule.dayOfWeek'] = parseInt(day);

    const classes = await Class.find(query)
      .populate('trainer', 'firstName lastName avatar')
      .sort('schedule.startTime');

    res.json({ success: true, data: classes });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/classes/:id
router.get('/:id', async (req, res) => {
  try {
    const cls = await Class.findById(req.params.id)
      .populate('trainer', 'firstName lastName avatar phone email');
    if (!cls) return res.status(404).json({ success: false, error: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/classes - Create class
router.post('/', protect, isStaff, async (req, res) => {
  try {
    const cls = await Class.create(req.body);
    const populated = await Class.findById(cls._id).populate('trainer', 'firstName lastName');
    res.status(201).json({ success: true, data: populated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/classes/:id
router.put('/:id', protect, isStaff, async (req, res) => {
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
      .populate('trainer', 'firstName lastName');
    if (!cls) return res.status(404).json({ success: false, error: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @DELETE /api/classes/:id - Cancel class
router.delete('/:id', protect, isStaff, async (req, res) => {
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, {
      isCancelled: true,
      isActive: false,
      cancelReason: req.body.reason || 'Cancelled by staff',
    }, { new: true });
    if (!cls) return res.status(404).json({ success: false, error: 'Class not found' });
    res.json({ success: true, message: 'Class cancelled' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
