const mongoose = require('mongoose');

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subtitle: { type: String, trim: true },
  description: { type: String, trim: true },
  imageUrl: { type: String, required: true },
  linkUrl: { type: String, trim: true },
  linkText: { type: String, trim: true, default: 'Learn More' },
  bgColor: { type: String, default: '#FFE500' },
  textColor: { type: String, default: '#000000' },
  overlayOpacity: { type: Number, default: 0.6, min: 0, max: 1 },
  position: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  isPinned: { type: Boolean, default: false },
  startDate: { type: Date },
  endDate: { type: Date },
  targetAudience: {
    type: String,
    enum: ['all', 'members', 'non_members'],
    default: 'all',
  },
  bannerType: {
    type: String,
    enum: ['promotional', 'announcement', 'event', 'offer', 'tutorial', 'welcome'],
    default: 'promotional',
  },
  badgeText: { type: String, trim: true },
  badgeColor: { type: String, default: '#FFC107' },
  animationStyle: {
    type: String,
    enum: ['fade', 'slide', 'zoom', 'none'],
    default: 'fade',
  },
  clickCount: { type: Number, default: 0 },
  impressionCount: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Auto-filter expired banners
bannerSchema.statics.getActiveBanners = function (audience) {
  const now = new Date();
  const query = {
    isActive: true,
    $or: [
      { startDate: { $exists: false } },
      { startDate: null },
      { startDate: { $lte: now } },
    ],
    $and: [
      {
        $or: [
          { endDate: { $exists: false } },
          { endDate: null },
          { endDate: { $gte: now } },
        ],
      },
    ],
  };
  if (audience && audience !== 'all') {
    query.targetAudience = { $in: ['all', audience] };
  }
  return this.find(query).sort('-isPinned position createdAt');
};

// Get banner analytics
bannerSchema.statics.getAnalytics = async function () {
  const banners = await this.find().sort('-createdAt').lean();
  const totalImpressions = banners.reduce((s, b) => s + (b.impressionCount || 0), 0);
  const totalClicks = banners.reduce((s, b) => s + (b.clickCount || 0), 0);
  const activeBanners = banners.filter(b => b.isActive).length;
  return {
    totalBanners: banners.length,
    activeBanners,
    inactiveBanners: banners.length - activeBanners,
    totalImpressions,
    totalClicks,
    avgCTR: totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : 0,
    banners: banners.map(b => ({
      _id: b._id,
      title: b.title,
      clickCount: b.clickCount || 0,
      impressionCount: b.impressionCount || 0,
      ctr: b.impressionCount > 0 ? (((b.clickCount || 0) / b.impressionCount) * 100).toFixed(2) : 0,
    })),
  };
};

module.exports = mongoose.model('Banner', bannerSchema);
