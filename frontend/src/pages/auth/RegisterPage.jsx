import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Grid, TextField, Button, Typography, Alert,
  InputAdornment, IconButton, CircularProgress, Stack, LinearProgress,
} from '@mui/material';
import {
  Visibility, VisibilityOff, Email, Lock, Person, Phone, FitnessCenter,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

// ── shared input styling (matches Login / ForgotPassword) ─────────────────────
const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#0f0f0f', color: '#ffffff', fontSize: '0.85rem', borderRadius: 1,
    '& fieldset': { borderColor: '#222' },
    '&:hover fieldset': { borderColor: '#444' },
    '&.Mui-focused fieldset': { borderColor: '#7851A9', borderWidth: '1px' },
  },
  '& input': { color: '#ffffff' },
  '& input::placeholder': { color: 'rgba(255,255,255,0.45)', opacity: 1 },
  '& input:-webkit-autofill': { WebkitBoxShadow: '0 0 0 100px #0f0f0f inset', WebkitTextFillColor: '#ffffff', caretColor: '#ffffff' },
  '& input:-webkit-autofill:focus': { WebkitBoxShadow: '0 0 0 100px #0f0f0f inset', WebkitTextFillColor: '#ffffff' },
};

// ── password strength ─────────────────────────────────────────────────────────
function getStrength(pw) {
  let s = 0;
  if (pw.length >= 8)           s++;
  if (/[A-Z]/.test(pw))         s++;
  if (/[a-z]/.test(pw))         s++;
  if (/\d/.test(pw))            s++;
  if (/[^A-Za-z0-9]/.test(pw))  s++;
  return s;
}
const STR_LABEL = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
const STR_COLOR = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981'];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const pwStrength = getStrength(form.password);
  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) { setError('Passwords do not match'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters'); return; }
    setLoading(true);
    try {
      await register({ ...form, role: 'Member' });
      toast.success('Account created! Welcome to EQUINOXX', {
        style: { background: '#0a0a0a', color: '#ffffff', border: '1px solid #7851A9' },
      });
      navigate('/client');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Grid container sx={{ height: '100vh', overflow: 'hidden', bgcolor: '#000000' }}>
      {/* LEFT: gym image (hidden on mobile) */}
      <Grid item xs={false} sm={5} md={7} sx={{
        backgroundImage: `url('https://images.unsplash.com/photo-1571902943202-507ec2618e8f?q=80&w=1470&auto=format&fit=crop')`,
        backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative',
        display: { xs: 'none', sm: 'flex' }, flexDirection: 'column', justifyContent: 'space-between',
        p: { sm: 4, md: 6 },
        '&::before': {
          content: '""', position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'linear-gradient(135deg, rgba(0,0,0,0.95) 0%, rgba(120,81,169,0.5) 100%)', zIndex: 1,
        },
      }}>
        <Box sx={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <FitnessCenter sx={{ color: '#b388ff', fontSize: 28 }} />
          <Typography variant="h6" sx={{ color: '#ffffff', fontWeight: 800, letterSpacing: 1.5 }}>EQUINOXX</Typography>
        </Box>
        <Box sx={{ position: 'relative', zIndex: 2 }}>
          <Typography variant="h3" sx={{ color: '#ffffff', fontWeight: 800, mb: 2, textTransform: 'uppercase', lineHeight: 1.1 }}>
            Start Your <br /><Box component="span" sx={{ color: '#b388ff' }}>Journey.</Box>
          </Typography>
          <Typography variant="body1" sx={{ color: '#ffffff', opacity: 0.85, maxWidth: 380, lineHeight: 1.6 }}>
            "The body achieves what the mind believes. Your transformation starts today."
          </Typography>
        </Box>
      </Grid>

      {/* RIGHT: registration form */}
      <Grid item xs={12} sm={7} md={5} sx={{
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        bgcolor: '#050505', borderLeft: { sm: '1px solid rgba(120,81,169,0.2)' }, overflowY: 'auto',
      }}>
        <Box sx={{ width: '100%', display: 'flex', justifyContent: 'center', px: { xs: 3, sm: 5, md: 7 }, py: { xs: 5, sm: 4 } }}>
          <Box sx={{ width: '100%', maxWidth: 360 }}>

            {/* Header */}
            <Box sx={{ mb: 3, textAlign: 'center' }}>
              <FitnessCenter sx={{ color: '#7851A9', fontSize: 36, mb: 1, display: { xs: 'block', sm: 'none' }, mx: 'auto' }} />
              <Typography variant="h5" sx={{ fontWeight: 800, color: '#ffffff', mb: 0.5, textTransform: 'uppercase' }}>
                Create Account
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                Start your fitness journey today
              </Typography>
            </Box>

            {error && (
              <Alert severity="error" icon={false} sx={{
                mb: 2.5, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.1)',
                color: '#ffffff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.4)', textAlign: 'center',
              }}>
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit}>
              <Stack spacing={2}>
                {/* Name row */}
                <Box sx={{ display: 'flex', gap: 1.5 }}>
                  <TextField fullWidth placeholder="First Name" size="small" value={form.firstName}
                    onChange={update('firstName')} required variant="outlined"
                    InputProps={{ startAdornment: <InputAdornment position="start"><Person sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment> }}
                    sx={inputSx} />
                  <TextField fullWidth placeholder="Last Name" size="small" value={form.lastName}
                    onChange={update('lastName')} required variant="outlined" sx={inputSx} />
                </Box>

                {/* Email */}
                <TextField fullWidth placeholder="Email Address" type="email" size="small"
                  value={form.email} onChange={update('email')} required variant="outlined"
                  InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment> }}
                  sx={inputSx} />

                {/* Phone */}
                <TextField fullWidth placeholder="Phone Number" size="small"
                  value={form.phone} onChange={update('phone')} required variant="outlined"
                  InputProps={{ startAdornment: <InputAdornment position="start"><Phone sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment> }}
                  sx={inputSx} />

                {/* Password */}
                <Box>
                  <TextField fullWidth placeholder="Password" size="small"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password} onChange={update('password')} required variant="outlined"
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment>,
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                            {showPassword ? <VisibilityOff sx={{ fontSize: 18 }} /> : <Visibility sx={{ fontSize: 18 }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={inputSx} />
                  {form.password.length > 0 && (
                    <Box sx={{ mt: 0.75 }}>
                      <LinearProgress variant="determinate" value={pwStrength * 20}
                        sx={{ height: 3, borderRadius: 2, bgcolor: '#1a1a1a', '& .MuiLinearProgress-bar': { bgcolor: STR_COLOR[pwStrength], borderRadius: 2 } }} />
                      <Typography sx={{ color: STR_COLOR[pwStrength], fontSize: '0.65rem', mt: 0.3, textAlign: 'right' }}>
                        {STR_LABEL[pwStrength]}
                      </Typography>
                    </Box>
                  )}
                </Box>

                {/* Confirm Password */}
                <TextField fullWidth placeholder="Confirm Password" type="password" size="small"
                  value={form.confirmPassword} onChange={update('confirmPassword')} required variant="outlined"
                  InputProps={{ startAdornment: <InputAdornment position="start"><Lock sx={{ color: 'rgba(255,255,255,0.5)', fontSize: 18 }} /></InputAdornment> }}
                  sx={{
                    ...inputSx,
                    '& .MuiOutlinedInput-root': {
                      ...inputSx['& .MuiOutlinedInput-root'],
                      '& fieldset': {
                        borderColor: form.confirmPassword.length > 0
                          ? (form.confirmPassword === form.password ? '#22c55e' : '#ef4444')
                          : '#222',
                      },
                    },
                  }} />

                {/* Password requirements */}
                {form.password.length > 0 && (
                  <Box sx={{ bgcolor: '#0f0f0f', border: '1px solid #222', borderRadius: 1, p: 1.5 }}>
                    {[
                      { label: 'At least 8 characters', ok: form.password.length >= 8 },
                      { label: 'Uppercase letter', ok: /[A-Z]/.test(form.password) },
                      { label: 'Lowercase letter', ok: /[a-z]/.test(form.password) },
                      { label: 'Number', ok: /\d/.test(form.password) },
                    ].map(r => (
                      <Box key={r.label} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.3 }}>
                        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: r.ok ? '#22c55e' : '#333', flexShrink: 0 }} />
                        <Typography sx={{ fontSize: '0.7rem', color: r.ok ? '#22c55e' : '#555' }}>{r.label}</Typography>
                      </Box>
                    ))}
                  </Box>
                )}

                {/* Submit */}
                <Button type="submit" fullWidth disabled={loading} size="small" sx={{
                  mt: 0.5, py: 1.2, fontSize: '0.85rem', fontWeight: 800, borderRadius: 1,
                  textTransform: 'uppercase', color: '#ffffff',
                  background: 'linear-gradient(135deg, #5b3c82, #7851A9)',
                  boxShadow: '0 4px 12px rgba(120,81,169,0.3)',
                  '&:hover': { background: 'linear-gradient(135deg, #4a306b, #643e94)' },
                  '&:disabled': { background: '#1a1a1a', color: '#555' },
                }}>
                  {loading ? <CircularProgress size={18} sx={{ color: '#b388ff' }} /> : 'Create Account'}
                </Button>
              </Stack>
            </form>

            {/* Sign in link */}
            <Typography sx={{ mt: 3, textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: '0.8rem' }}>
              Already a member?{' '}
              <Box component="span" onClick={() => navigate('/login')}
                sx={{ color: '#b388ff', cursor: 'pointer', fontWeight: 600, '&:hover': { textDecoration: 'underline' } }}>
                Sign In
              </Box>
            </Typography>

          </Box>
        </Box>
      </Grid>
    </Grid>
  );
}
