const router = require('express').Router();
const path = require('path');
const multer = require('multer');
const Banner = require('../models/Banner');
const { protect } = require('../middleware/auth');
const { isAdmin, isStaff } = require('../middleware/rbac');

// ─── Multer setup ─────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads/banners')),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `banner_${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  },
});

// @POST /api/banners/upload - Upload banner image
router.post('/upload', protect, isAdmin, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
  const url = `/uploads/banners/${req.file.filename}`;
  res.json({ success: true, url });
});

// @GET /api/banners - Get active banners (public for clients)
router.get('/', async (req, res) => {
  try {
    const audience = req.query.audience || 'all';
    const banners = await Banner.getActiveBanners(audience);
    // Increment impression count for all returned banners
    if (banners.length > 0) {
      const ids = banners.map(b => b._id);
      Banner.updateMany({ _id: { $in: ids } }, { $inc: { impressionCount: 1 } }).exec();
    }
    res.json({ success: true, data: banners });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/banners/all - Get all banners (admin)
router.get('/all', protect, isStaff, async (req, res) => {
  try {
    const banners = await Banner.find().sort('position -createdAt').populate('createdBy', 'firstName lastName');
    res.json({ success: true, data: banners });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @GET /api/banners/analytics - Get banner analytics (admin)
router.get('/analytics', protect, isStaff, async (req, res) => {
  try {
    const analytics = await Banner.getAnalytics();
    res.json({ success: true, data: analytics });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/banners - Create banner (admin)
router.post('/', protect, isAdmin, async (req, res) => {
  try {
    const banner = await Banner.create({
      ...req.body,
      createdBy: req.user._id,
    });
    res.status(201).json({ success: true, data: banner });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/banners/:id/duplicate - Duplicate a banner (admin)
router.post('/:id/duplicate', protect, isAdmin, async (req, res) => {
  try {
    const original = await Banner.findById(req.params.id).lean();
    if (!original) return res.status(404).json({ success: false, error: 'Banner not found' });
    delete original._id;
    delete original.__v;
    delete original.createdAt;
    delete original.updatedAt;
    original.title = `${original.title} (Copy)`;
    original.isActive = false;
    original.clickCount = 0;
    original.impressionCount = 0;
    original.createdBy = req.user._id;
    const newBanner = await Banner.create(original);
    res.status(201).json({ success: true, data: newBanner });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/banners/:id - Update banner (admin)
router.put('/:id', protect, isAdmin, async (req, res) => {
  try {
    const banner = await Banner.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!banner) return res.status(404).json({ success: false, error: 'Banner not found' });
    res.json({ success: true, data: banner });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @DELETE /api/banners/:id - Delete banner (admin)
router.delete('/:id', protect, isAdmin, async (req, res) => {
  try {
    const banner = await Banner.findByIdAndDelete(req.params.id);
    if (!banner) return res.status(404).json({ success: false, error: 'Banner not found' });
    res.json({ success: true, message: 'Banner deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @PUT /api/banners/:id/toggle - Toggle active status
router.put('/:id/toggle', protect, isAdmin, async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ success: false, error: 'Banner not found' });
    banner.isActive = !banner.isActive;
    await banner.save();
    res.json({ success: true, data: banner });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/banners/:id/pin - Toggle pinned status
router.put('/:id/pin', protect, isAdmin, async (req, res) => {
  try {
    const banner = await Banner.findById(req.params.id);
    if (!banner) return res.status(404).json({ success: false, error: 'Banner not found' });
    banner.isPinned = !banner.isPinned;
    await banner.save();
    res.json({ success: true, data: banner });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @POST /api/banners/:id/click - Track banner click
router.post('/:id/click', async (req, res) => {
  try {
    await Banner.findByIdAndUpdate(req.params.id, { $inc: { clickCount: 1 } });
    res.json({ success: true });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @PUT /api/banners/reorder - Reorder banners
router.put('/reorder/positions', protect, isAdmin, async (req, res) => {
  try {
    const { orders } = req.body;
    if (!orders || !Array.isArray(orders)) {
      return res.status(400).json({ success: false, error: 'Orders array required' });
    }
    await Promise.all(
      orders.map(({ id, position }) => Banner.findByIdAndUpdate(id, { position }))
    );
    const banners = await Banner.find().sort('position');
    res.json({ success: true, data: banners });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

module.exports = router;
