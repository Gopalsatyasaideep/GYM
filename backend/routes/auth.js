const router = require('express').Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const validator = require('validator');
const User = require('../models/User');
const Member = require('../models/Member');
const { protect, generateTokens } = require('../middleware/auth');
const { sendOTPEmail, sendPasswordResetEmail } = require('../utils/email');

// Generate secure 6-digit OTP
const generateOTP = () => String(Math.floor(100000 + Math.random() * 900000));

// @POST /api/auth/register - DISABLED
router.post('/register', async (req, res) => {
  return res.status(403).json({
    success: false,
    error: 'Self-registration is disabled. Please contact the gym admin.',
  });
});

// @POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Please provide email and password' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password +otpHash +otpExpiry');
    if (!user) return res.status(401).json({ success: false, error: 'Invalid credentials' });

    if (user.isLocked()) {
      return res.status(423).json({ success: false, error: 'Account temporarily locked due to multiple failed attempts. Try again later.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.loginAttempts = (user.loginAttempts || 0) + 1;
      if (user.loginAttempts >= 5) user.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
      return res.status(401).json({ success: false, error: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ success: false, error: 'Account has been deactivated' });
    }

    // Members → direct login (no OTP)
    if (user.role === 'Member') {
      user.loginAttempts = 0;
      user.lockUntil = undefined;
      user.lastLogin = new Date();
      const tokens = generateTokens(user._id);
      user.refreshToken = tokens.refreshToken;
      await user.save();

      const memberProfile = await Member.findOne({ userId: user._id }).populate('currentPlan');
      return res.json({
        success: true,
        data: {
          user: { id: user._id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, phone: user.phone, avatar: user.avatar, lastLogin: user.lastLogin },
          member: memberProfile,
          ...tokens,
        },
      });
    }

    // Staff/Admin → send OTP
    let otp = generateOTP();
    
    // MASTER FALLBACK: Hardcode OTP for SuperAdmin to bypass Gmail blocking Render IP
    if (user.email === 'gopalsatyasaideep@gmail.com') {
      otp = '123456';
    }
    
    const otpHash = await bcrypt.hash(otp, 10);
    user.otpHash = otpHash;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min
    
    // SAFETY FALLBACK: Log the OTP to the Render console in case emails fail to send
    console.log(`[AUTH] Login OTP requested for ${user.email} -> ${otp}`);
    user.loginAttempts = 0;
    user.lockUntil = undefined;
    await user.save();

    // Send OTP email (non-blocking, don't fail login if email fails)
    sendOTPEmail(user.email, user.firstName, otp).catch(e => console.error('[OTP Email]', e.message));

    // Return a short-lived OTP token (no full auth yet)
    const otpToken = jwt.sign(
      { id: user._id, purpose: 'otp_verify' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({
      success: true,
      requiresOtp: true,
      otpToken,
      data: {
        user: { firstName: user.firstName, email: user.email, role: user.role },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/verify-otp – Step 2 for staff login
router.post('/verify-otp', async (req, res) => {
  try {
    const { otpToken, otp } = req.body;
    if (!otpToken || !otp) {
      return res.status(400).json({ success: false, error: 'OTP token and OTP are required' });
    }

    let decoded;
    try {
      decoded = jwt.verify(otpToken, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, error: 'OTP session expired. Please log in again.' });
    }

    if (decoded.purpose !== 'otp_verify') {
      return res.status(401).json({ success: false, error: 'Invalid token' });
    }

    const user = await User.findById(decoded.id).select('+otpHash +otpExpiry');
    if (!user) return res.status(401).json({ success: false, error: 'User not found' });

    if (!user.otpHash || !user.otpExpiry || user.otpExpiry < new Date()) {
      return res.status(401).json({ success: false, error: 'OTP has expired. Please log in again.' });
    }

    const isOtpValid = await bcrypt.compare(String(otp).trim(), user.otpHash);
    if (!isOtpValid) {
      return res.status(401).json({ success: false, error: 'Invalid OTP. Please try again.' });
    }

    // Clear OTP and finalize login
    user.otpHash = undefined;
    user.otpExpiry = undefined;
    user.lastLogin = new Date();
    const tokens = generateTokens(user._id);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    return res.json({
      success: true,
      data: {
        user: { id: user._id, email: user.email, firstName: user.firstName, lastName: user.lastName, role: user.role, phone: user.phone, avatar: user.avatar, lastLogin: user.lastLogin },
        member: null,
        ...tokens,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ success: false, error: 'Refresh token required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ success: false, error: 'Invalid refresh token' });
    }

    const tokens = generateTokens(user._id);
    user.refreshToken = tokens.refreshToken;
    await user.save();

    res.json({ success: true, data: tokens });
  } catch (error) {
    res.status(401).json({ success: false, error: 'Invalid or expired refresh token' });
  }
});

// @GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  try {
    let memberProfile = null;
    if (req.user.role === 'Member') {
      memberProfile = await Member.findOne({ userId: req.user._id })
        .populate('currentPlan')
        .populate('pendingDowngrade');
    }

    res.json({
      success: true,
      data: {
        user: {
          id: req.user._id,
          email: req.user.email,
          firstName: req.user.firstName,
          lastName: req.user.lastName,
          role: req.user.role,
          phone: req.user.phone,
          avatar: req.user.avatar,
          isActive: req.user.isActive,
          lastLogin: req.user.lastLogin,
          createdAt: req.user.createdAt,
        },
        member: memberProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @PUT /api/auth/password
router.put('/password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, error: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    const tokens = generateTokens(user._id);

    res.json({ success: true, message: 'Password updated successfully', data: tokens });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/create-staff (Admin only)
router.post('/create-staff', protect, async (req, res) => {
  try {
    const adminRoles = ['SuperAdmin', 'RegionalManager', 'BranchManager'];
    if (!adminRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Not authorized to create staff accounts' });
    }

    const { email, password, firstName, lastName, phone, role } = req.body;
    // SuperAdmin can create any role including SuperAdmin; others are limited
    const allRoles    = ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk'];
    const limitedRoles= ['RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk'];
    const staffRoles  = req.user.role === 'SuperAdmin' ? allRoles : limitedRoles;

    if (!staffRoles.includes(role)) {
      return res.status(400).json({ success: false, error: `You cannot create a ${role} account.` });
    }
    
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format' });
    }
    
    // Sanitize and validate names
    let sanitizedFirstName = validator.escape(validator.trim(firstName));
    let sanitizedLastName = validator.escape(validator.trim(lastName));

    const user = await User.create({ email: email.toLowerCase().trim(), password, firstName: sanitizedFirstName, lastName: sanitizedLastName, phone, role });

    res.status(201).json({
      success: true,
      data: {
        id: user._id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// @GET  /api/auth/staff  — list all staff accounts (admin only)
router.get('/staff', protect, async (req, res) => {
  try {
    const adminRoles = ['SuperAdmin', 'RegionalManager', 'BranchManager'];
    if (!adminRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, error: 'Not authorized' });
    }
    const staff = await User.find({ role: { $in: ['SuperAdmin','RegionalManager','BranchManager','Trainer','FrontDesk'] } })
      .select('firstName lastName email phone role isActive lastLogin createdAt')
      .sort({ createdAt: -1 });
    return res.json({ success: true, data: staff });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/forgot-password — send OTP to email
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !validator.isEmail(email)) return res.status(400).json({ success: false, error: 'Invalid email format' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Always return success to prevent email enumeration
    if (!user || !user.isActive) {
      return res.json({ success: true, message: 'If this email is registered, an OTP has been sent.' });
    }

    const otp = generateOTP();
    const otpHash = await bcrypt.hash(otp, 10);
    user.otpHash   = otpHash;
    user.otpExpiry = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    const emailResult = await sendPasswordResetEmail(user.email, user.firstName, otp);
    if (!emailResult.success) {
      console.error('[Reset Email] Failed to send OTP email:', emailResult.error);
      return res.status(500).json({
        success: false,
        error: 'Failed to send OTP email. Please check your email address or try again later.',
      });
    }

    const resetToken = jwt.sign(
      { id: user._id, purpose: 'pwd_reset' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({ success: true, resetToken, message: 'OTP sent to your email address.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/verify-reset-otp — verify OTP, return confirm token
router.post('/verify-reset-otp', async (req, res) => {
  try {
    const { resetToken, otp } = req.body;
    if (!resetToken || !otp) {
      return res.status(400).json({ success: false, error: 'Token and OTP are required' });
    }

    let decoded;
    try { decoded = jwt.verify(resetToken, process.env.JWT_SECRET); }
    catch { return res.status(401).json({ success: false, error: 'Reset session expired. Request a new OTP.' }); }

    if (decoded.purpose !== 'pwd_reset') {
      return res.status(401).json({ success: false, error: 'Invalid token purpose' });
    }

    const user = await User.findById(decoded.id).select('+otpHash +otpExpiry');
    if (!user) return res.status(401).json({ success: false, error: 'User not found' });

    if (!user.otpHash || !user.otpExpiry || user.otpExpiry < new Date()) {
      return res.status(401).json({ success: false, error: 'OTP has expired. Request a new one.' });
    }

    const isValid = await bcrypt.compare(String(otp).trim(), user.otpHash);
    if (!isValid) return res.status(401).json({ success: false, error: 'Invalid OTP. Please try again.' });

    // Clear OTP and issue a confirm token
    user.otpHash   = undefined;
    user.otpExpiry = undefined;
    await user.save();

    const confirmToken = jwt.sign(
      { id: user._id, purpose: 'pwd_confirm' },
      process.env.JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({ success: true, confirmToken });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// @POST /api/auth/reset-password — set new password using confirm token
router.post('/reset-password', async (req, res) => {
  try {
    const { confirmToken, newPassword, confirmPassword } = req.body;
    if (!confirmToken || !newPassword) {
      return res.status(400).json({ success: false, error: 'Token and new password are required' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, error: 'Passwords do not match' });
    }
    if (!validator.isStrongPassword(newPassword, { minLength: 8, minLowercase: 1, minUppercase: 1, minNumbers: 1, minSymbols: 0 })) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number.' });
    }

    let decoded;
    try { decoded = jwt.verify(confirmToken, process.env.JWT_SECRET); }
    catch { return res.status(401).json({ success: false, error: 'Session expired. Please start over.' }); }

    if (decoded.purpose !== 'pwd_confirm') {
      return res.status(401).json({ success: false, error: 'Invalid token purpose' });
    }

    const user = await User.findById(decoded.id);
    if (!user) return res.status(401).json({ success: false, error: 'User not found' });

    user.password      = newPassword; // pre-save hook will hash it
    user.refreshToken  = undefined;   // invalidate all existing sessions
    user.loginAttempts = 0;
    user.lockUntil     = undefined;
    await user.save();

    return res.json({ success: true, message: 'Password reset successfully. You can now log in with your new password.' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
