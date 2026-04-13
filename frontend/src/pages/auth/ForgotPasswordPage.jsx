import { useState, useRef, Fragment, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress, Stack, LinearProgress,
} from '@mui/material';
import {
  Email, Lock, ArrowBack,
  Visibility, VisibilityOff, CheckCircle,
} from '@mui/icons-material';
import { authAPI } from '../../services/api';
import toast from 'react-hot-toast';
import logo from '../../logo2.png';

// ── shared input styling ──────────────────────────────────────────────────────
const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#0f0f0f', color: '#ffffff', fontSize: '0.85rem', borderRadius: 1,
    '& fieldset': { borderColor: '#222' },
    '&:hover fieldset': { borderColor: '#444' },
    '&.Mui-focused fieldset': { borderColor: '#FFC107', borderWidth: '1px' },
  },
  '& input': { color: '#ffffff' },
  '& input::placeholder': { color: 'rgba(255,255,255,0.45)', opacity: 1 },
  '& input:-webkit-autofill': { WebkitBoxShadow: '0 0 0 100px #0f0f0f inset', WebkitTextFillColor: '#ffffff', caretColor: '#ffffff' },
  '& input:-webkit-autofill:focus': { WebkitBoxShadow: '0 0 0 100px #0f0f0f inset', WebkitTextFillColor: '#ffffff' },
};

// ── password strength ─────────────────────────────────────────────────────────
function getStrength(pw) {
  let score = 0;
  if (pw.length >= 8)              score++;
  if (/[A-Z]/.test(pw))            score++;
  if (/[a-z]/.test(pw))            score++;
  if (/\d/.test(pw))               score++;
  if (/[^A-Za-z0-9]/.test(pw))    score++;
  return score; // 0-5
}
const STRENGTH_LABEL = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
const STRENGTH_COLOR = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981'];

// ── StepIndicator ─────────────────────────────────────────────────────────────
function StepDot({ n, current }) {
  const done = n < current;
  const active = n === current;
  return (
    <Box sx={{
      width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: '0.7rem', fontWeight: 700,
      bgcolor: done ? '#FFC107' : active ? 'rgba(255,193,7,0.2)' : '#1a1a1a',
      border: `2px solid ${done || active ? '#FFC107' : '#2a2a2a'}`,
      color: done || active ? '#ffffff' : '#555',
      transition: 'all 0.25s',
    }}>
      {done ? '✓' : n}
    </Box>
  );
}
function StepLine({ done }) {
  return <Box sx={{ flex: 1, height: 2, bgcolor: done ? '#FFC107' : '#1a1a1a', mx: 0.5, transition: 'background 0.25s' }} />;
}

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  // step: 1 = email, 2 = OTP, 3 = new password, 4 = success
  const [step, setStep] = useState(1);
  const [email,        setEmail]        = useState('');
  const [resetToken,   setResetToken]   = useState('');
  const [confirmToken, setConfirmToken] = useState('');
  const [otpDigits,    setOtpDigits]    = useState(['', '', '', '', '', '']);
  const [newPassword,  setNewPassword]  = useState('');
  const [confirmPwd,   setConfirmPwd]   = useState('');
  const [showPwd,      setShowPwd]      = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [loading,      setLoading]      = useState(false);
  const [error,        setError]        = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  const otpRefs = useRef([]);
  const pwStrength = getStrength(newPassword);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  // ── Step 1: send OTP ────────────────────────────────────────────────────────
  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.forgotPassword({ email: email.trim().toLowerCase() });
      if (data.resetToken) {
        setResetToken(data.resetToken);
        setStep(2);
        setResendCooldown(60);
        toast.success('OTP sent! Check your email.', { style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' } });
      } else {
        // Server returns success (no token) when email not found — prevent enumeration
        setResetToken('');
        setStep(2);
        setResendCooldown(60);
        toast.success('If this email is registered, an OTP has been sent.', { style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' } });
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: verify OTP ──────────────────────────────────────────────────────
  const handleOTPInput = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otpDigits];
    next[idx] = val.slice(-1);
    setOtpDigits(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };
  const handleOTPKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) otpRefs.current[idx - 1]?.focus();
  };
  const handleOTPPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) { setOtpDigits(pasted.split('')); otpRefs.current[5]?.focus(); }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length < 6) { setError('Enter the full 6-digit OTP.'); return; }
    setError('');
    setLoading(true);
    try {
      const { data } = await authAPI.verifyResetOtp({ resetToken, otp });
      setConfirmToken(data.confirmToken);
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP. Try again.');
      setOtpDigits(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setLoading(true);
    setOtpDigits(['', '', '', '', '', '']);
    try {
      const { data } = await authAPI.forgotPassword({ email });
      if (data.resetToken) setResetToken(data.resetToken);
      setResendCooldown(60);
      toast.success('New OTP sent!', { style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' } });
    } catch { setError('Failed to resend.'); }
    finally { setLoading(false); }
  };

  // ── Step 3: reset password ──────────────────────────────────────────────────
  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPwd) { setError('Passwords do not match.'); return; }
    if (newPassword.length < 8)    { setError('Password must be at least 8 characters.'); return; }
    setError('');
    setLoading(true);
    try {
      await authAPI.resetPassword({ confirmToken, newPassword, confirmPassword: confirmPwd });
      setStep(4);
      toast.success('Password reset! Please log in.', { style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' } });
    } catch (err) {
      setError(err.response?.data?.error || 'Reset failed. Please start over.');
    } finally {
      setLoading(false);
    }
  };

  // ── Left panel ──────────────────────────────────────────────────────────────
  const LeftPanel = () => (
    <Grid item xs={false} sm={5} md={7} sx={{
      display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', justifyContent: 'space-between',
      backgroundImage: `url('https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1470&auto=format&fit=crop')`,
      backgroundSize: 'cover', backgroundPosition: 'center', p: { sm: 4, md: 6 }, position: 'relative',
      '&::before': { content: '""', position: 'absolute', inset: 0, background: 'linear-gradient(135deg,rgba(0,0,0,0.95) 0%,rgba(255,193,7,0.5) 100%)', zIndex: 1 },
    }}>
      <Box sx={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 48, width: 'auto' }} />
        <Typography variant="h6" sx={{ color: '#FFC107', fontWeight: 800, letterSpacing: 1.5 }}>EQUINOXX</Typography>
      </Box>
      <Box sx={{ position: 'relative', zIndex: 2 }}>
        <Typography variant="h3" sx={{ color: '#fff', fontWeight: 800, mb: 2, textTransform: 'uppercase', lineHeight: 1.1 }}>
          Reset Your<br /><Box component="span" sx={{ color: '#FFC107' }}>Access.</Box>
        </Typography>
        <Typography variant="body1" sx={{ color: '#fff', opacity: 0.8, maxWidth: 380, lineHeight: 1.6 }}>
          A new password, a new start. Keep your momentum going.
        </Typography>
      </Box>
    </Grid>
  );

  // ── Step indicator ──────────────────────────────────────────────────────────
  const Stepper = () => (
    <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
      {[1, 2, 3].map((n, i) => (
        <Fragment key={n}>
          <StepDot n={n} current={step > 3 ? 4 : step} />
          {i < 2 && <StepLine done={step > n + 1 || (step === n + 1)} />}
        </Fragment>
      ))}
    </Box>
  );

  return (
    <Grid container sx={{ height: '100vh', overflow: 'hidden', bgcolor: '#000' }}>
      <LeftPanel />

      {/* Right panel */}
      <Grid item xs={12} sm={7} md={5} sx={{
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        bgcolor: '#050505', borderLeft: { sm: '1px solid rgba(255,193,7,0.2)' }, overflowY: 'auto',
      }}>
        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', px: { xs: 4, sm: 6, md: 8 }, py: { xs: 6, sm: 0 } }}>
          <Box sx={{ width: '100%', maxWidth: 340 }}>

            {/* Back to login (step 1 only) */}
            {step < 4 && (
              <IconButton
                onClick={() => step === 1 ? navigate('/login') : setStep(step - 1)}
                size="small"
                sx={{ color: 'rgba(255,255,255,0.4)', mb: 2, '&:hover': { color: '#FFC107' } }}
              >
                <ArrowBack fontSize="small" />
              </IconButton>
            )}

            {/* ── STEP 1: Email ────────────────────────────────────────── */}
            {step === 1 && (
              <>
                <Box sx={{ mb: 3, textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff', mb: 0.5, textTransform: 'uppercase' }}>
                    Forgot Password
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)' }}>
                    Enter your registered email address and we'll send a one-time code.
                  </Typography>
                </Box>

                <Stepper />

                {error && (
                  <Alert severity="error" icon={false} sx={{ mb: 2.5, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)', color: '#fff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center' }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleSendOTP}>
                  <Stack spacing={2.5}>
                    <TextField
                      fullWidth placeholder="Email Address" type="email" size="small"
                      value={email} onChange={e => setEmail(e.target.value)} required variant="outlined"
                      InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment> }}
                      sx={inputSx}
                    />
                    <Button type="submit" fullWidth disabled={loading} size="small" sx={{
                      py: 1.2, fontSize: '0.85rem', fontWeight: 800, borderRadius: 1, textTransform: 'uppercase', color: '#fff',
                      background: 'linear-gradient(135deg,#FFC107,#FFC107)', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                      '&:hover': { background: 'linear-gradient(135deg,#FFAB00,#FF8F00)' },
                      '&:disabled': { background: '#1a1a1a', color: '#555' },
                    }}>
                      {loading ? <CircularProgress size={18} sx={{ color: '#FFC107' }} /> : 'Send OTP'}
                    </Button>
                  </Stack>
                </form>

                <Typography sx={{ mt: 3, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>
                  Remember your password?{' '}
                  <Box component="span" onClick={() => navigate('/login')}
                    sx={{ color: '#FFC107', cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}>
                    Sign In
                  </Box>
                </Typography>
              </>
            )}

            {/* ── STEP 2: OTP ─────────────────────────────────────────── */}
            {step === 2 && (
              <>
                <Box sx={{ mb: 3, textAlign: 'center' }}>
                  <Box sx={{ width: 52, height: 52, borderRadius: '50%', bgcolor: 'rgba(255,193,7,0.15)', border: '1px solid rgba(255,193,7,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
                    <Email sx={{ color: '#FFC107', fontSize: 22 }} />
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff', mb: 0.5, textTransform: 'uppercase' }}>
                    Check Your Email
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>
                    OTP sent to{' '}
                    <Box component="span" sx={{ color: '#FFC107', fontWeight: 600 }}>{email}</Box>
                    <br />
                    <Box component="span" sx={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.72rem' }}>
                      Not in inbox? Check your <strong style={{ color: 'rgba(255,255,255,0.5)' }}>Spam / Junk</strong> folder.
                    </Box>
                  </Typography>
                </Box>

                <Stepper />

                {error && (
                  <Alert severity="error" icon={false} sx={{ mb: 2.5, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)', color: '#fff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center' }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleVerifyOTP}>
                  <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 3 }} onPaste={handleOTPPaste}>
                    {otpDigits.map((digit, i) => (
                      <Box key={i} component="input" inputMode="numeric" maxLength={1} value={digit}
                        ref={el => otpRefs.current[i] = el}
                        onChange={e => handleOTPInput(i, e.target.value)}
                        onKeyDown={e => handleOTPKeyDown(i, e)}
                        sx={{
                          width: 44, height: 52, textAlign: 'center', fontSize: '1.4rem', fontWeight: 700,
                          bgcolor: '#0f0f0f', color: '#ffffff', border: `1.5px solid ${digit ? '#FFC107' : '#2a2a2a'}`,
                          borderRadius: '8px', outline: 'none', caretColor: '#FFC107', fontFamily: 'monospace',
                          '&:focus': { borderColor: '#FFC107', boxShadow: '0 0 0 2px rgba(255,193,7,0.25)' },
                        }}
                      />
                    ))}
                  </Box>

                  <Button type="submit" fullWidth disabled={loading || otpDigits.join('').length < 6} size="small" sx={{
                    py: 1.2, fontSize: '0.85rem', fontWeight: 800, borderRadius: 1, textTransform: 'uppercase', color: '#fff',
                    background: 'linear-gradient(135deg,#FFC107,#FFC107)', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                    '&:hover': { background: 'linear-gradient(135deg,#FFAB00,#FF8F00)' },
                    '&:disabled': { background: '#1a1a1a', color: '#555' },
                  }}>
                    {loading ? <CircularProgress size={18} sx={{ color: '#FFC107' }} /> : 'Verify OTP'}
                  </Button>
                </form>

                <Typography sx={{ mt: 3, textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: '0.8rem' }}>
                  Didn't get it?{' '}
                  <Box component="span"
                    onClick={resendCooldown > 0 || loading ? undefined : handleResend}
                    sx={{
                      color: resendCooldown > 0 ? 'rgba(255,255,255,0.25)' : '#FFC107',
                      cursor: resendCooldown > 0 ? 'default' : 'pointer',
                      fontWeight: 600,
                      '&:hover': resendCooldown > 0 ? {} : { textDecoration: 'underline' },
                    }}>
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </Box>
                </Typography>
              </>
            )}

            {/* ── STEP 3: New Password ─────────────────────────────────── */}
            {step === 3 && (
              <>
                <Box sx={{ mb: 3, textAlign: 'center' }}>
                  <Box sx={{ width: 52, height: 52, borderRadius: '50%', bgcolor: 'rgba(255,193,7,0.15)', border: '1px solid rgba(255,193,7,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
                    <Lock sx={{ color: '#FFC107', fontSize: 22 }} />
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff', mb: 0.5, textTransform: 'uppercase' }}>
                    New Password
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)' }}>
                    Choose a strong password for your account.
                  </Typography>
                </Box>

                <Stepper />

                {error && (
                  <Alert severity="error" icon={false} sx={{ mb: 2.5, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)', color: '#fff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center' }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleReset}>
                  <Stack spacing={2}>
                    <Box>
                      <TextField
                        fullWidth placeholder="New Password" type={showPwd ? 'text' : 'password'} size="small"
                        value={newPassword} onChange={e => setNewPassword(e.target.value)} required variant="outlined"
                        InputProps={{
                          startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment>,
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton onClick={() => setShowPwd(!showPwd)} edge="end" size="small" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                                {showPwd ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        }}
                        sx={inputSx}
                      />
                      {/* Strength bar */}
                      {newPassword.length > 0 && (
                        <Box sx={{ mt: 1 }}>
                          <LinearProgress
                            variant="determinate" value={pwStrength * 20}
                            sx={{ height: 3, borderRadius: 2, bgcolor: '#1a1a1a', '& .MuiLinearProgress-bar': { bgcolor: STRENGTH_COLOR[pwStrength], borderRadius: 2 } }}
                          />
                          <Typography sx={{ color: STRENGTH_COLOR[pwStrength], fontSize: '0.7rem', mt: 0.5, textAlign: 'right' }}>
                            {STRENGTH_LABEL[pwStrength]}
                          </Typography>
                        </Box>
                      )}
                    </Box>

                    <TextField
                      fullWidth placeholder="Confirm Password" type={showConfirm ? 'text' : 'password'} size="small"
                      value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} required variant="outlined"
                      InputProps={{
                        startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment>,
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowConfirm(!showConfirm)} edge="end" size="small" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                              {showConfirm ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                      sx={{
                        ...inputSx,
                        '& .MuiOutlinedInput-root': {
                          ...inputSx['& .MuiOutlinedInput-root'],
                          '& fieldset': { borderColor: confirmPwd.length > 0 ? (confirmPwd === newPassword ? '#22c55e' : '#ef4444') : '#222' },
                        },
                      }}
                    />

                    <Box sx={{ bgcolor: '#0f0f0f', border: '1px solid #222', borderRadius: 1, p: 1.5 }}>
                      {[
                        { label: 'At least 8 characters', ok: newPassword.length >= 8 },
                        { label: 'Uppercase letter',       ok: /[A-Z]/.test(newPassword) },
                        { label: 'Lowercase letter',       ok: /[a-z]/.test(newPassword) },
                        { label: 'Number',                 ok: /\d/.test(newPassword)    },
                      ].map(r => (
                        <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: r.ok ? '#22c55e' : '#333', flexShrink: 0 }} />
                          <Typography sx={{ fontSize: '0.72rem', color: r.ok ? '#22c55e' : '#555' }}>{r.label}</Typography>
                        </Box>
                      ))}
                    </Box>

                    <Button type="submit" fullWidth disabled={loading || pwStrength < 2} size="small" sx={{
                      py: 1.2, fontSize: '0.85rem', fontWeight: 800, borderRadius: 1, textTransform: 'uppercase', color: '#fff',
                      background: 'linear-gradient(135deg,#FFC107,#FFC107)', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                      '&:hover': { background: 'linear-gradient(135deg,#FFAB00,#FF8F00)' },
                      '&:disabled': { background: '#1a1a1a', color: '#555' },
                    }}>
                      {loading ? <CircularProgress size={18} sx={{ color: '#FFC107' }} /> : 'Reset Password'}
                    </Button>
                  </Stack>
                </form>
              </>
            )}

            {/* ── STEP 4: Success ──────────────────────────────────────── */}
            {step === 4 && (
              <Box sx={{ textAlign: 'center' }}>
                <Box sx={{
                  width: 72, height: 72, borderRadius: '50%', bgcolor: 'rgba(34,197,94,0.12)', border: '2px solid rgba(34,197,94,0.4)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 3,
                }}>
                  <CheckCircle sx={{ color: '#22c55e', fontSize: 36 }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 800, color: '#fff', mb: 1, textTransform: 'uppercase' }}>
                  Password Reset!
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)', mb: 4, lineHeight: 1.7 }}>
                  Your password has been updated successfully.<br />
                  All existing sessions have been signed out for security.
                </Typography>
                <Button fullWidth size="small" onClick={() => navigate('/login')} sx={{
                  py: 1.2, fontSize: '0.85rem', fontWeight: 800, borderRadius: 1, textTransform: 'uppercase', color: '#fff',
                  background: 'linear-gradient(135deg,#FFC107,#FFC107)', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                  '&:hover': { background: 'linear-gradient(135deg,#FFAB00,#FF8F00)' },
                }}>
                  Back to Login
                </Button>
              </Box>
            )}

          </Box>
        </Box>
      </Grid>
    </Grid>
  );
}
