import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress, Divider, Stack
} from '@mui/material';
import { Visibility, VisibilityOff, Email, Lock, ArrowBack } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import logo from '../../logo2.png';

// ── Google-style outlined floating label inputs ──────────────────────────────
const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: 'transparent', color: '#ffffff', fontSize: '0.9rem', borderRadius: '8px',
    height: 48,
    '& fieldset': { borderColor: '#333', borderWidth: '1.5px', transition: 'border-color 0.2s' },
    '&:hover fieldset': { borderColor: '#666' },
    '&.Mui-focused fieldset': { borderColor: '#FFC107', borderWidth: '2px' },
  },
  '& input': { color: '#ffffff', padding: '12px 14px', '&::placeholder': { opacity: 0 } },
  '& input:-webkit-autofill': {
    WebkitBoxShadow: '0 0 0 100px #0a0a0a inset',
    WebkitTextFillColor: '#ffffff', caretColor: '#ffffff',
    borderRadius: '8px',
  },
  '& input:-webkit-autofill:focus': {
    WebkitBoxShadow: '0 0 0 100px #0a0a0a inset',
    WebkitTextFillColor: '#ffffff',
  },
  '& .MuiInputLabel-root': {
    color: '#666', fontSize: '0.9rem', fontWeight: 400,
    '&.Mui-focused': { color: '#FFC107', fontWeight: 500 },
    '&.MuiFormLabel-filled': { color: '#999' },
  },
  '& .MuiInputLabel-shrink': {
    color: '#999', fontSize: '0.85rem',
    backgroundColor: '#050505', px: 0.5,
  },
  '& .MuiInputLabel-shrink.Mui-focused': {
    color: '#FFC107',
  },
};

export default function LoginPage() {
  const { login, verifyOtp } = useAuth();
  const navigate = useNavigate();

  // Step 1
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);

  // Step 2 – OTP
  const [step, setStep] = useState(1); // 1 = credentials, 2 = OTP
  const [otpToken, setOtpToken] = useState('');
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const otpRefs = useRef([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [staffName, setStaffName] = useState('');

  // ── Step 1: email + password ─────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await login(form.email, form.password);
      if (result.requiresOtp) {
        setOtpToken(result.otpToken);
        setStaffName(result.user?.firstName || 'there');
        setStep(2);
        toast.success(`OTP sent to ${form.email}`, {
          style: { background: '#0a0a0a', color: '#ffffff', border: '1px solid #FFC107' }
        });
      } else {
        toast.success(`Welcome back, ${result.user.firstName}!`, {
          style: { background: '#0a0a0a', color: '#ffffff', border: '1px solid #FFC107' }
        });
        navigate(result.user.role === 'Member' ? '/client' : '/admin');
      }
    } catch (err) {
      const errorData = err.response?.data?.error;
      const msg = typeof errorData === 'string' ? errorData : (errorData?.message || 'Login failed. Check your credentials.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: OTP verify ───────────────────────────────────────
  const handleOTPInput = (idx, val) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otpDigits];
    next[idx] = val.slice(-1);
    setOtpDigits(next);
    if (val && idx < 5) otpRefs.current[idx + 1]?.focus();
  };

  const handleOTPKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOTPPaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtpDigits(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    const otp = otpDigits.join('');
    if (otp.length < 6) { setError('Please enter the full 6-digit OTP.'); return; }
    setError('');
    setLoading(true);
    try {
      const result = await verifyOtp(otpToken, otp);
      toast.success(`Welcome back, ${result.user.firstName}! Let's crush it.`, {
        style: { background: '#0a0a0a', color: '#ffffff', border: '1px solid #FFC107' }
      });
      navigate('/admin');
    } catch (err) {
      const msg = err.response?.data?.error || 'Invalid OTP. Please try again.';
      setError(msg);
      setOtpDigits(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError('');
    setLoading(true);
    setOtpDigits(['', '', '', '', '', '']);
    try {
      const result = await login(form.email, form.password);
      if (result.requiresOtp) {
        setOtpToken(result.otpToken);
        toast.success('New OTP sent to your email.', { style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' } });
      }
    } catch { setError('Failed to resend OTP.'); }
    finally { setLoading(false); }
  };

  return (
    <Grid container sx={{ height: '100vh', overflow: 'hidden', bgcolor: '#000000' }}>

      {/* LEFT: gym image */}
      <Grid item xs={false} sm={5} md={7} sx={{
        backgroundImage: `url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop')`,
        backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative',
        display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', justifyContent: 'space-between',
        p: { sm: 4, md: 6 },
        '&::before': { content: '""', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'linear-gradient(135deg, rgba(0,0,0,0.95) 0%, rgba(255,193,7,0.25) 100%)', zIndex: 1 }
      }}>
        <Box sx={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 48, width: 'auto' }} />
          <Typography variant="h6" sx={{ color: '#FFC107', fontWeight: 800, letterSpacing: 1.5 }}>EQUINOXX</Typography>
        </Box>
        <Box sx={{ position: 'relative', zIndex: 2 }}>
          <Typography variant="h3" sx={{ color: '#ffffff', fontWeight: 800, mb: 2, textTransform: 'uppercase', lineHeight: 1.1 }}>
            Push Your <br /><Box component="span" sx={{ color: '#FFC107' }}>Limits.</Box>
          </Typography>
          <Typography variant="body1" sx={{ color: '#ffffff', opacity: 0.85, maxWidth: 380, lineHeight: 1.6 }}>
            "The only bad workout is the one that didn't happen. Sweat, smile, and repeat."
          </Typography>
        </Box>
      </Grid>

      {/* RIGHT: form */}
      <Grid item xs={12} sm={7} md={5} sx={{
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        bgcolor: '#050505', borderLeft: { sm: '1px solid rgba(255,193,7,0.15)' }, overflowY: 'auto'
      }}>
        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', px: { xs: 4, sm: 6, md: 8 }, py: { xs: 6, sm: 0 } }}>
          <Box sx={{ width: '100%', maxWidth: 340 }}>

            {/* ── STEP 1: Credentials ── */}
            {step === 1 && (
              <>
                <Box sx={{ mb: 4, textAlign: 'center' }}>
                  <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 52, mb: 1, display: { xs: 'block', sm: 'none' }, mx: 'auto' }} />
                  <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff', mb: 0.5, textTransform: 'uppercase' }}>
                    Welcome Back
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                    Sign in to fuel your fitness goals
                  </Typography>
                </Box>

                {error && (
                  <Alert severity="error" icon={false} sx={{ mb: 3, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)', color: '#ffffff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center' }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleSubmit}>
                  <Stack spacing={2.5}>
                    <TextField
                      fullWidth label="Email Address" type="email"
                      value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required variant="outlined"
                      InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ color: '#555', fontSize: 18 }} /></InputAdornment> }}
                      sx={inputSx}
                    />
                    <TextField
                      fullWidth label="Password" type={showPassword ? 'text' : 'password'}
                      value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required variant="outlined"
                      InputProps={{
                        startAdornment: <InputAdornment position="start"><Lock sx={{ color: '#555', fontSize: 18 }} /></InputAdornment>,
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: '#555', '&:hover': { color: '#FFC107' } }}>
                              {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                            </IconButton>
                          </InputAdornment>
                        ),
                      }}
                      sx={inputSx}
                    />
                    <Button type="submit" fullWidth disabled={loading} sx={{
                      mt: 1, py: 1.3, fontSize: '0.88rem', fontWeight: 800, borderRadius: '8px', textTransform: 'uppercase', color: '#ffffff',
                      background: 'linear-gradient(135deg, #FFC107, #FF8F00)', color: '#000', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                      '&:hover': { background: 'linear-gradient(135deg, #FFAB00, #FFC107)' },
                      '&:disabled': { background: '#1a1a1a', color: '#555' },
                    }}>
                      {loading ? <CircularProgress size={20} sx={{ color: '#FFC107' }} /> : 'Sign In'}
                    </Button>
                    <Box sx={{ textAlign: 'right' }}>
                      <Box component="span" onClick={() => navigate('/forgot-password')}
                        sx={{ color: '#FFC107', fontSize: '0.75rem', cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}>
                        Forgot password?
                      </Box>
                    </Box>
                  </Stack>
                </form>

                <Divider sx={{ my: 4, '&::before, &::after': { borderColor: 'rgba(255,193,7,0.3)' } }}>
                  <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.7rem', fontWeight: 700, letterSpacing: 1 }}>STAY CONSISTENT</Typography>
                </Divider>
                <Typography sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem', textAlign: 'center', lineHeight: 1.6 }}>
                  "Discipline is the bridge between goals and accomplishment."<br />
                  Use the credentials provided by the gym.
                </Typography>
              </>
            )}

            {/* ── STEP 2: OTP ── */}
            {step === 2 && (
              <>
                <Box sx={{ mb: 1 }}>
                  <IconButton onClick={() => { setStep(1); setError(''); setOtpDigits(['','','','','','']); }} size="small" sx={{ color: 'rgba(255,255,255,0.4)', mb: 2, '&:hover': { color: '#FFC107' } }}>
                    <ArrowBack fontSize="small" />
                  </IconButton>
                </Box>

                <Box sx={{ mb: 4, textAlign: 'center' }}>
                  <Box sx={{ width: 56, height: 56, borderRadius: '50%', bgcolor: 'rgba(255,193,7,0.15)', border: '1px solid rgba(255,193,7,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2 }}>
                    <Email sx={{ color: '#FFC107', fontSize: 24 }} />
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff', mb: 0.5, textTransform: 'uppercase' }}>
                    Check Your Email
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.55)', lineHeight: 1.6 }}>
                    Hi {staffName}, we sent a 6-digit OTP to
                    <br />
                    <Box component="span" sx={{ color: '#FFC107', fontWeight: 600 }}>{form.email}</Box>
                  </Typography>
                </Box>

                {error && (
                  <Alert severity="error" icon={false} sx={{ mb: 3, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)', color: '#ffffff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center' }}>
                    {error}
                  </Alert>
                )}

                <form onSubmit={handleOTPSubmit}>
                  {/* 6 OTP digit boxes */}
                  <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center', mb: 3 }} onPaste={handleOTPPaste}>
                    {otpDigits.map((digit, i) => (
                      <Box
                        key={i}
                        component="input"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        ref={el => otpRefs.current[i] = el}
                        onChange={e => handleOTPInput(i, e.target.value)}
                        onKeyDown={e => handleOTPKeyDown(i, e)}
                        sx={{
                          width: 44, height: 52, textAlign: 'center', fontSize: '1.4rem', fontWeight: 700,
                          bgcolor: '#0f0f0f', color: '#ffffff', border: `1.5px solid ${digit ? '#FFC107' : '#2a2a2a'}`,
                          borderRadius: '8px', outline: 'none', caretColor: '#FFC107',
                          fontFamily: 'monospace',
                          '&:focus': { borderColor: '#FFC107', boxShadow: '0 0 0 2px rgba(255,193,7,0.25)' },
                          transition: 'border-color 0.15s, box-shadow 0.15s',
                        }}
                      />
                    ))}
                  </Box>

                  <Button type="submit" fullWidth disabled={loading || otpDigits.join('').length < 6} sx={{
                    py: 1.3, fontSize: '0.88rem', fontWeight: 800, borderRadius: '8px', textTransform: 'uppercase', color: '#ffffff',
                    background: 'linear-gradient(135deg, #5b3c82, #FFC107)', boxShadow: '0 4px 12px rgba(255,193,7,0.3)',
                    '&:hover': { background: 'linear-gradient(135deg, #4a306b, #643e94)' },
                    '&:disabled': { background: '#1a1a1a', color: '#555' },
                  }}>
                    {loading ? <CircularProgress size={18} sx={{ color: '#FFC107' }} /> : 'Verify & Sign In'}
                  </Button>
                </form>

                <Box sx={{ mt: 3, textAlign: 'center' }}>
                  <Typography sx={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.78rem' }}>
                    Didn't receive it?{' '}
                    <Box component="span" onClick={handleResendOTP}
                      sx={{ color: '#FFC107', cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}>
                      Resend OTP
                    </Box>
                  </Typography>
                </Box>
              </>
            )}

          </Box>
        </Box>
      </Grid>
    </Grid>
  );
}
