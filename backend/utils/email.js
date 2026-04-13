const nodemailer = require('nodemailer');

const EMAIL_USER = process.env.EMAIL_USER || 'manieerr@gmail.com';
const EMAIL_PASS = process.env.EMAIL_PASS || 'ovxw gvwa xbtu pvgm';
const EMAIL_FROM = process.env.EMAIL_FROM_NAME || 'EQUINOXX';

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  secure: false,
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
  pool: true,
  maxConnections: 5,
  rateDelta: 1000,
  rateLimit: 5,
});

// Verify transporter on startup
transporter.verify((error) => {
  if (error) {
    console.error('[EMAIL] âŒ SMTP connection FAILED:', error.message);
    console.error('[EMAIL] â†’ Check EMAIL_USER / EMAIL_PASS in .env');
    console.error('[EMAIL] â†’ For Gmail, make sure you use an App Password (not your account password)');
    console.error('[EMAIL] â†’ App Passwords: https://myaccount.google.com/apppasswords');
  } else {
    console.log('[EMAIL] âœ… SMTP connection verified â€” ready to send');
  }
});

/**
 * Send welcome email with login credentials to new member
 */
const sendWelcomeEmail = async (memberEmail, firstName, lastName, password) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} ðŸ’ª" <${EMAIL_USER}>`,
    to: memberEmail,
    subject: 'ðŸ‹ï¸ Welcome to EQUINOXX - Your Login Credentials',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
                <!-- Header -->
                <tr>
                  <td style="background:linear-gradient(135deg,#7851A9,#8e32e9);padding:40px 30px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:32px;margin:0;font-weight:800;letter-spacing:-0.02em;">
                      EQUINOXX
                    </h1>
                    <p style="color:#E6E6FA;font-size:14px;margin:8px 0 0;letter-spacing:0.1em;text-transform:uppercase;">
                      Transform Your Body, Transform Your Life
                    </p>
                  </td>
                </tr>
                
                <!-- Welcome Message -->
                <tr>
                  <td style="padding:40px 30px 20px;">
                    <h2 style="color:#E0E0E0;font-size:24px;margin:0 0 10px;font-weight:700;">
                      Welcome, ${firstName} ${lastName}! ðŸŽ‰
                    </h2>
                    <p style="color:#9e9eb8;font-size:15px;line-height:1.6;margin:0;">
                      Your gym membership account has been created successfully. You can now log in to access your personalized dashboard, book classes, track your workouts, and manage your subscription.
                    </p>
                  </td>
                </tr>

                <!-- Credentials Box -->
                <tr>
                  <td style="padding:10px 30px 30px;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#1e1e2a;border-radius:12px;border:1px solid #3a3a4a;">
                      <tr>
                        <td style="padding:25px;">
                          <h3 style="color:#7851A9;font-size:16px;margin:0 0 20px;text-transform:uppercase;letter-spacing:0.05em;">
                            ðŸ” Your Login Credentials
                          </h3>
                          <table width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding:10px 0;border-bottom:1px solid #2f2f3f;">
                                <span style="color:#9e9eb8;font-size:13px;">Email</span><br/>
                                <span style="color:#E0E0E0;font-size:16px;font-weight:600;">${memberEmail}</span>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:10px 0;">
                                <span style="color:#9e9eb8;font-size:13px;">Password</span><br/>
                                <span style="color:#E0E0E0;font-size:16px;font-weight:600;">${password}</span>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- Security Notice -->
                <tr>
                  <td style="padding:0 30px 20px;">
                    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#330066;border-radius:12px;border:1px solid #7851A940;">
                      <tr>
                        <td style="padding:20px;">
                          <p style="color:#DDA0DD;font-size:14px;margin:0;line-height:1.6;">
                            âš ï¸ <strong>Important:</strong> Please change your password after your first login for security purposes. Go to Profile â†’ Change Password.
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- What You Get -->
                <tr>
                  <td style="padding:0 30px 30px;">
                    <h3 style="color:#E0E0E0;font-size:18px;margin:0 0 15px;">What you get with your membership:</h3>
                    <table width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding:8px 0;color:#9e9eb8;font-size:14px;">âœ… Access to world-class gym equipment</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;color:#9e9eb8;font-size:14px;">âœ… Book group fitness classes</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;color:#9e9eb8;font-size:14px;">âœ… Track your workout progress</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;color:#9e9eb8;font-size:14px;">âœ… Digital check-in via RFID / QR / Biometric</td>
                      </tr>
                      <tr>
                        <td style="padding:8px 0;color:#9e9eb8;font-size:14px;">âœ… View payment history & invoices with GST</td>
                      </tr>
                    </table>
                  </td>
                </tr>

                <!-- CTA Button -->
                <tr>
                  <td style="padding:0 30px 40px;text-align:center;">
                    <a href="http://localhost:3000/login" style="display:inline-block;background:linear-gradient(135deg,#7851A9,#8e32e9);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:10px;font-weight:700;font-size:16px;box-shadow:0 4px 15px #7851A940;">
                      Login to Your Dashboard â†’
                    </a>
                  </td>
                </tr>

                <!-- Footer -->
                <tr>
                  <td style="background-color:#111c30;padding:25px 30px;text-align:center;border-top:1px solid #2f2f3f;">
                    <p style="color:#6b6b80;font-size:12px;margin:0 0 5px;">
                      Â© ${new Date().getFullYear()} EQUINOXX. All rights reserved.
                    </p>
                    <p style="color:#6b6b80;font-size:12px;margin:0;">
                      Kakinada, Andhra Pradesh, India
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Welcome email sent to ${memberEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL] Failed to send welcome email to ${memberEmail}:`, error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send payment receipt email
 */
const sendPaymentReceiptEmail = async (memberEmail, firstName, paymentDetails) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} ðŸ’ª" <${EMAIL_USER}>`,
    to: memberEmail,
    subject: `ðŸ§¾ Payment Receipt - â‚¹${paymentDetails.amount} | EQUINOXX`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
                <tr>
                  <td style="background:linear-gradient(135deg,#7851A9,#8e32e9);padding:30px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:28px;margin:0;font-weight:800;">EQUINOXX</h1>
                    <p style="color:#E6E6FA;font-size:13px;margin:5px 0 0;letter-spacing:0.1em;">PAYMENT RECEIPT</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <p style="color:#E0E0E0;font-size:16px;margin:0 0 20px;">Hi ${firstName},</p>
                    <p style="color:#9e9eb8;font-size:14px;margin:0 0 20px;">Your payment has been received successfully.</p>
                    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#1e1e2a;border-radius:12px;border:1px solid #3a3a4a;">
                      <tr><td style="padding:20px;">
                        <table width="100%">
                          <tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;">Invoice</td><td style="color:#E0E0E0;text-align:right;font-weight:600;">${paymentDetails.invoiceNumber}</td></tr>
                          <tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;border-top:1px solid #2f2f3f;">Amount</td><td style="color:#00d68f;text-align:right;font-weight:700;font-size:18px;border-top:1px solid #2f2f3f;">â‚¹${paymentDetails.amount}</td></tr>
                          <tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;border-top:1px solid #2f2f3f;">Method</td><td style="color:#E0E0E0;text-align:right;border-top:1px solid #2f2f3f;">${paymentDetails.method}</td></tr>
                          <tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;border-top:1px solid #2f2f3f;">Date</td><td style="color:#E0E0E0;text-align:right;border-top:1px solid #2f2f3f;">${new Date().toLocaleDateString('en-IN')}</td></tr>
                          ${paymentDetails.cgst ? `<tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;border-top:1px solid #2f2f3f;">CGST (9%)</td><td style="color:#E0E0E0;text-align:right;border-top:1px solid #2f2f3f;">â‚¹${paymentDetails.cgst}</td></tr>` : ''}
                          ${paymentDetails.sgst ? `<tr><td style="color:#9e9eb8;padding:5px 0;font-size:13px;border-top:1px solid #2f2f3f;">SGST (9%)</td><td style="color:#E0E0E0;text-align:right;border-top:1px solid #2f2f3f;">â‚¹${paymentDetails.sgst}</td></tr>` : ''}
                        </table>
                      </td></tr>
                    </table>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#111c30;padding:20px 30px;text-align:center;border-top:1px solid #2f2f3f;">
                    <p style="color:#6b6b80;font-size:12px;margin:0;">Â© ${new Date().getFullYear()} EQUINOXX</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Payment receipt sent to ${memberEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL] Failed to send payment receipt to ${memberEmail}:`, error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send subscription expiry reminder
 */
const sendExpiryReminderEmail = async (memberEmail, firstName, daysLeft, planName) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} ðŸ’ª" <${EMAIL_USER}>`,
    to: memberEmail,
    subject: `â° Your ${planName} subscription expires in ${daysLeft} days!`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
                <tr>
                  <td style="background:linear-gradient(135deg,#ffa502,#ff6348);padding:30px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:28px;margin:0;">â° Subscription Expiring Soon</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <p style="color:#E0E0E0;font-size:16px;margin:0 0 15px;">Hi ${firstName},</p>
                    <p style="color:#9e9eb8;font-size:14px;line-height:1.6;margin:0 0 20px;">
                      Your <strong style="color:#ffa502;">${planName}</strong> subscription will expire in <strong style="color:#ff4757;">${daysLeft} days</strong>. 
                      Please renew your subscription to continue enjoying uninterrupted access to all gym facilities and classes.
                    </p>
                    <div style="text-align:center;padding:20px 0;">
                      <a href="http://localhost:3000/login" style="display:inline-block;background:linear-gradient(135deg,#7851A9,#8e32e9);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:10px;font-weight:700;">
                        Renew Now â†’
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#111c30;padding:20px 30px;text-align:center;border-top:1px solid #2f2f3f;">
                    <p style="color:#6b6b80;font-size:12px;margin:0;">Â© ${new Date().getFullYear()} EQUINOXX</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error(`[EMAIL] Expiry reminder failed for ${memberEmail}:`, error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send OTP email for admin/staff login verification
 */
const sendOTPEmail = async (toEmail, firstName, otp) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} Security ðŸ”" <${EMAIL_USER}>`,
    to: toEmail,
    subject: 'ðŸ” Your EQUINOXX Login OTP',
    html: `
      <!DOCTYPE html>
      <html>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr><td align="center">
            <table width="480" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
              <tr>
                <td style="background:linear-gradient(135deg,#7851A9,#8e32e9);padding:32px 30px;text-align:center;">
                  <h1 style="color:#fff;font-size:28px;margin:0;font-weight:800;letter-spacing:-0.02em;">EQUINOXX</h1>
                  <p style="color:#E6E6FA;font-size:13px;margin:6px 0 0;letter-spacing:0.1em;text-transform:uppercase;">Secure Login Verification</p>
                </td>
              </tr>
              <tr>
                <td style="padding:36px 30px 20px;">
                  <p style="color:#E0E0E0;font-size:16px;margin:0 0 8px;font-weight:600;">Hi ${firstName},</p>
                  <p style="color:#9e9eb8;font-size:14px;line-height:1.6;margin:0 0 28px;">
                    Use the one-time password below to complete your login. This OTP is valid for <strong style="color:#b388ff;">10 minutes</strong> and can only be used once.
                  </p>
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td align="center" style="padding:24px;background:#1a1a26;border-radius:12px;border:1px solid #3a3a4a;">
                        <span style="font-size:42px;font-weight:800;letter-spacing:12px;color:#b388ff;font-family:monospace;">${otp}</span>
                      </td>
                    </tr>
                  </table>
                  <p style="color:#9e9eb8;font-size:12px;margin:20px 0 0;text-align:center;">
                    âš ï¸ Never share this OTP with anyone. EQUINOXX staff will never ask for it.
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding:16px 30px 28px;text-align:center;border-top:1px solid #2f2f3f;">
                  <p style="color:#555570;font-size:11px;margin:0;">If you did not request this, please ignore this email or contact support.</p>
                </td>
              </tr>
            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `,
  };
  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('[EMAIL] OTP send failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send password reset OTP email
 */
const sendPasswordResetEmail = async (toEmail, firstName, otp) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} Security" <${EMAIL_USER}>`,
    to: toEmail,
    subject: 'ðŸ” Password Reset OTP â€” EQUINOXX',
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="margin:0;padding:0;background-color:#0a0a0f;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0a0a0f;padding:40px 20px;">
          <tr><td align="center">
            <table width="580" cellpadding="0" cellspacing="0" style="background-color:#131318;border-radius:16px;border:1px solid #252530;overflow:hidden;">
              <!-- Header -->
              <tr>
                <td style="background:linear-gradient(135deg,#4a1a6b,#7851A9);padding:36px 30px;text-align:center;">
                  <h1 style="color:#ffffff;font-size:28px;margin:0;font-weight:800;letter-spacing:0.05em;">EQUINOXX</h1>
                  <p style="color:#e0d0ff;font-size:12px;margin:6px 0 0;letter-spacing:0.15em;text-transform:uppercase;">Password Reset Request</p>
                </td>
              </tr>
              <!-- Body -->
              <tr>
                <td style="padding:36px 30px 20px;">
                  <p style="color:#c0c0d0;font-size:15px;margin:0 0 8px;">Hi <strong style="color:#ffffff;">${firstName}</strong>,</p>
                  <p style="color:#8888a0;font-size:14px;line-height:1.7;margin:0 0 28px;">
                    We received a request to reset your password. Use the OTP below to continue.<br>
                    <strong style="color:#ef8080;">This code expires in 10 minutes.</strong>
                  </p>
                  <!-- OTP Box -->
                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                    <tr>
                      <td align="center">
                        <div style="display:inline-block;background:#1e1e2e;border:2px solid #7851A9;border-radius:12px;padding:22px 40px;">
                          <p style="margin:0 0 6px;color:#8888a0;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;">Your Reset OTP</p>
                          <p style="margin:0;color:#b388ff;font-size:42px;font-weight:800;letter-spacing:0.22em;font-family:monospace;">${otp}</p>
                        </div>
                      </td>
                    </tr>
                  </table>
                  <p style="color:#888899;font-size:13px;line-height:1.6;margin:0;padding:16px;background:#0f0f18;border-radius:8px;border-left:3px solid #ef4444;">
                    âš ï¸ If you did not request a password reset, please ignore this email. Your account remains secure.
                  </p>
                </td>
              </tr>
              <!-- Footer -->
              <tr>
                <td style="padding:20px 30px;border-top:1px solid #252530;text-align:center;">
                  <p style="color:#44445560;font-size:12px;margin:0;">EQUINOXX Gym Management System &bull; Do not reply to this email</p>
                </td>
              </tr>
            </table>
          </td></tr>
        </table>
      </body>
      </html>
    `,
  };
  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('[EMAIL] Password reset send failed:', error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Send dunning notice email
 */
const sendDunningEmail = async (memberEmail, firstName, dunningStage) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} Billing" <${EMAIL_USER}>`,
    to: memberEmail,
    subject: `ðŸš¨ ${dunningStage.subject}`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
                <tr>
                  <td style="background:linear-gradient(135deg,#ff4757,#ff6b81);padding:30px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:24px;margin:0;">Payment Notice</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <p style="color:#E0E0E0;font-size:16px;margin:0 0 15px;">Hi ${firstName},</p>
                    <p style="color:#9e9eb8;font-size:14px;line-height:1.6;margin:0 0 20px;">
                      ${dunningStage.message}
                    </p>
                    <div style="text-align:center;padding:20px 0;">
                      <a href="http://localhost:3000/login" style="display:inline-block;background:linear-gradient(135deg,#7851A9,#8e32e9);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:10px;font-weight:700;">
                        Resolve Payment â†’
                      </a>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Dunning stage ${dunningStage.stage} sent to ${memberEmail}: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[EMAIL] Failed to send dunning email to ${memberEmail}:`, error.message);
    return { success: false, error: error.message };
  }
};


/**
 * Send post-expiry payment reminder email
 */
const sendPostExpiryEmail = async (memberEmail, firstName, planName) => {
  const mailOptions = {
    from: `"${EMAIL_FROM} ðŸ’ª" <${EMAIL_USER}>`,
    to: memberEmail,
    subject: `âš ï¸  Your ${planName} subscription has expired! Please renew.`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"></head>
      <body style="margin:0;padding:0;background-color:#181824;font-family:'Segoe UI',Arial,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#181824;padding:40px 20px;">
          <tr>
            <td align="center">
              <table width="600" cellpadding="0" cellspacing="0" style="background-color:#22222e;border-radius:16px;border:1px solid #2f2f3f;overflow:hidden;">
                <tr>
                  <td style="background:linear-gradient(135deg,#ff3f34,#ff5e57);padding:30px;text-align:center;">
                    <h1 style="color:#ffffff;font-size:28px;margin:0;">âš ï¸  Membership Completed</h1>
                  </td>
                </tr>
                <tr>
                  <td style="padding:30px;">
                    <p style="color:#E0E0E0;font-size:16px;margin:0 0 15px;">Hi ${firstName},</p>
                    <p style="color:#9e9eb8;font-size:14px;line-height:1.6;margin:0 0 20px;">
                      Your <strong style="color:#ffa502;">${planName}</strong> subscription has officially expired as of yesterday. 
                      Please log in or visit the front desk to complete your payment and renew your membership immediately to retain facility access!
                    </p>
                    <div style="text-align:center;padding:20px 0;">
                      <a href="http://localhost:3000/login" style="display:inline-block;background:linear-gradient(135deg,#7851A9,#8e32e9);color:#ffffff;text-decoration:none;padding:14px 40px;border-radius:10px;font-weight:700;">
                        Renew Now â†’
                      </a>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color:#111c30;padding:20px 30px;text-align:center;border-top:1px solid #2f2f3f;">
                    <p style="color:#6b6b80;font-size:12px;margin:0;">Â© ${new Date().getFullYear()} EQUINOXX</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[EMAIL] Post-expiry reminder sent to ${memberEmail}: ${info.messageId}`);
    return { success: true };
  } catch (error) {
    console.error(`[EMAIL] Post-expiry reminder failed for ${memberEmail}:`, error.message);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendWelcomeEmail,
  sendPaymentReceiptEmail,
  sendExpiryReminderEmail,
  sendOTPEmail,
  sendPasswordResetEmail,
  sendDunningEmail,
  sendPostExpiryEmail,
  transporter,
};
