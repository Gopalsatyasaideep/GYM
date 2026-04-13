require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const cron = require('node-cron');
const { processDunningCron } = require('./utils/dunning');
const { processDelayedDowngrades } = require('./utils/proration');
const Member = require('./models/Member');
const { sendExpiryReminderEmail, sendPostExpiryEmail } = require('./utils/email');

const app = express();

// Connect to MongoDB
connectDB();

// Security Middleware
app.use(helmet());
const allowedOrigins = ['http://localhost:3000', 'http://localhost:5173', 'https://gym-a4c9.vercel.app'];
if (process.env.FRONTEND_URL) allowedOrigins.push(process.env.FRONTEND_URL);
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Serve uploaded files (cross-origin so frontend dev server can load images)
app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  next();
}, express.static(path.join(__dirname, 'uploads')));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { error: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', apiLimiter);

// Auth rate limiter (stricter)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many authentication attempts.' },
});
app.use('/api/auth/', authLimiter);

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/members', require('./routes/members'));
app.use('/api/subscriptions', require('./routes/subscriptions'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/classes', require('./routes/classes'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/checkins', require('./routes/checkins'));
app.use('/api/support', require('./routes/support'));
app.use('/api/banners', require('./routes/banners'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString(), version: '1.0.0' });
});

// Cron Jobs
// Dunning: Run every day at 8 AM
cron.schedule('0 8 * * *', async () => {
  console.log('[CRON] Running dunning processor...');
  await processDunningCron();
});

// Delayed downgrades: Run daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('[CRON] Processing delayed downgrades...');
  await processDelayedDowngrades();
});

// Subscription Expiry Reminders & Notifications: Run daily at 9 AM
cron.schedule('0 9 * * *', async () => {
  console.log('[CRON] Checking for expiring & completed subscriptions...');
  try {
    const now = new Date();
    
    // We want specifically active or recently expired members
    const members = await Member.find({
      subscriptionStatus: { $in: ['active', 'expired'] },
      subscriptionEnd: { $ne: null }
    }).populate('userId').populate('currentPlan');

    let processedReminders = 0;
    let processedPostExpiry = 0;
    
    for (const member of members) {
      // Calculate days exactly (midnight to midnight)
      const daysLeft = Math.ceil((member.subscriptionEnd - now) / (1000 * 60 * 60 * 24));
      
      const planName = member.currentPlan ? member.currentPlan.name : 'Gym';

      // Remind at 7, 3, and 1 days before expiry
      if ([7, 3, 1].includes(daysLeft) && member.userId && member.userId.email && member.subscriptionStatus === 'active') {
        await sendExpiryReminderEmail(member.userId.email, member.userId.firstName, daysLeft, planName);
        processedReminders++;
      }
      
      // Dispatch 1-day Post Expiry email for people who expired EXACTLY yesterday
      if (daysLeft === -1 && member.userId && member.userId.email && member.subscriptionStatus === 'expired') {
        await sendPostExpiryEmail(member.userId.email, member.userId.firstName, planName);
        processedPostExpiry++;
      }
    }
    
    if (processedReminders > 0) console.log(`[CRON] Sent ${processedReminders} pre-expiry reminder emails.`);
    if (processedPostExpiry > 0) console.log(`[CRON] Sent ${processedPostExpiry} post-expiry completion emails.`);
  } catch (error) {
    console.error('[CRON ERROR] Expiry/Post-expiry reminders failed:', error.message);
  }
});

// Mark Expired Memberships Cleanup: Run daily at 1 AM
cron.schedule('0 1 * * *', async () => {
  console.log('[CRON] Cleaning up expired memberships...');
  try {
    const now = new Date();
    // Find members whose end date has passed but are still active
    const expiredMembers = await Member.find({
      subscriptionStatus: 'active',
      subscriptionEnd: { $lt: now }
    });
    
    let processed = 0;
    for (const member of expiredMembers) {
      member.subscriptionStatus = 'expired';
      await member.save();
      processed++;
    }
    
    console.log(`[CRON] Successfully marked ${processed} memberships as expired.`);
  } catch (error) {
    console.error('[CRON ERROR] Cleanup cron failed:', error.message);
  }
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(`[ERROR] ${err.stack}`);
  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 Handler
app.use('*', (req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`ðŸ‹ï¸ EQUINOXX API running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
});

module.exports = app;
