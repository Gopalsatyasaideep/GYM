import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  TextField, Dialog, DialogTitle, DialogContent, DialogActions,
  Divider, Skeleton, CircularProgress, Alert,
} from '@mui/material';
import {
  Person, Email, Phone, FitnessCenter, CreditCard, Fingerprint,
  Edit, Save, Lock, Star, Print, CheckCircle, Close, SwapHoriz,
  Schedule, Cancel, TrendingUp, ArrowForward,
} from '@mui/icons-material';
import Barcode from 'react-barcode';
import { useAuth } from '../../contexts/AuthContext';
import { memberAPI, authAPI, subscriptionAPI } from '../../services/api';
import toast from 'react-hot-toast';

// ─── Design Tokens (Admin-matching) ──────────────────────────────────────────
const T = {
  mainBg:      '#09090b',
  cardBg:      '#1c1c1e',
  border:      '#27272a',
  textMain:    '#ffffff',
  textSub:     '#a1a1aa',
  textMuted:   '#71717a',
  accent:      '#FFC107',
  accentBg:    'rgba(255,193,7,0.08)',
  accentGreen: '#10b981',
  accentBlue:  '#3b82f6',
  accentPurple:'#8b5cf6',
  success:     '#10b981',
  error:       '#ef4444',
  warning:     '#f59e0b',
  info:        '#3b82f6',
  iconBg:      '#252528',
  inputBg:     '#131315',
  skeletonBg:  'rgba(255,255,255,0.06)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '14px', boxShadow: 'none' };

// BMI helper
const calcBMI = (h, w) => {
  if (!h || !w) return null;
  const m = h / 100;
  return (w / (m * m)).toFixed(1);
};
const bmiCategory = (bmi) => {
  if (bmi < 18.5) return { label: 'Underweight', color: T.info };
  if (bmi < 25) return { label: 'Normal', color: T.success };
  if (bmi < 30) return { label: 'Overweight', color: T.warning };
  return { label: 'Obese', color: T.error };
};

const darkInputStyle = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem',
    '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted },
    '&.Mui-focused fieldset': { borderColor: T.accent },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: T.accent },
};

export default function ClientProfile() {
  const { user, member, fetchUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [passwordDialog, setPasswordDialog] = useState(false);
  const [planDialog, setPlanDialog] = useState(false);
  const [memberData, setMemberData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({});
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [plans, setPlans] = useState([]);
  const [planLoading, setPlanLoading] = useState(false);
  const [changingPlan, setChangingPlan] = useState(false);

  const loadMember = () => {
    if (member?._id) {
      memberAPI.getById(member._id)
        .then(r => {
          setMemberData(r.data.data);
          setForm({
            phone: r.data.data.userId?.phone || '',
            height: r.data.data.height || '',
            weight: r.data.data.weight || '',
            fitnessGoal: r.data.data.fitnessGoal || '',
            emergencyContact: r.data.data.emergencyContact || '',
          });
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  };

  useEffect(() => { loadMember(); }, [member]);

  const handleSave = async () => {
    try {
      await memberAPI.update(member._id, {
        phone: form.phone,
        height: form.height ? parseFloat(form.height) : undefined,
        weight: form.weight ? parseFloat(form.weight) : undefined,
        fitnessGoal: form.fitnessGoal,
        emergencyContact: form.emergencyContact,
      });
      toast.success('Profile updated');
      setEditing(false);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    }
  };

  const handleChangePassword = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Passwords do not match'); return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast.error('Password must be at least 8 characters'); return;
    }
    try {
      await authAPI.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed');
      setPasswordDialog(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Password change failed');
    }
  };

  const openPlanDialog = async () => {
    setPlanDialog(true);
    setPlanLoading(true);
    try {
      const { data } = await subscriptionAPI.getPlans();
      setPlans(data.data || []);
    } catch {
      toast.error('Failed to load plans');
    } finally {
      setPlanLoading(false);
    }
  };

  const handleSchedulePlanChange = async (planId) => {
    setChangingPlan(true);
    try {
      const { data } = await subscriptionAPI.schedulePlanChange({ newPlanId: planId });
      toast.success(data.message || 'Plan change scheduled!');
      setPlanDialog(false);
      loadMember();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to schedule plan change');
    } finally {
      setChangingPlan(false);
    }
  };

  const handleCancelScheduledChange = async () => {
    try {
      await subscriptionAPI.cancelScheduledChange();
      toast.success('Scheduled plan change cancelled');
      loadMember();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to cancel');
    }
  };

  const plan = memberData?.currentPlan;
  const pendingPlan = memberData?.pendingDowngrade;
  const status = memberData?.subscriptionStatus;

  const tierOrder = { basic: 1, standard: 2, premium: 3, vip: 4 };
  const tierColor = (tier) => {
    switch (tier) {
      case 'basic': return '#71717a';
      case 'standard': return '#3b82f6';
      case 'premium': return '#f59e0b';
      case 'vip': return '#ef4444';
      default: return T.textMuted;
    }
  };

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px' }}>
          My Profile
        </Typography>
        <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>
          Manage your account, subscription and preferences
        </Typography>
      </Box>

      {/* Profile Header Card */}
      <Card sx={{
        ...cardStyle, mb: 3, overflow: 'hidden', position: 'relative',
        background: `linear-gradient(135deg, ${T.accent}15, ${T.cardBg})`,
        borderColor: `${T.accent}25`,
      }}>
        <CardContent sx={{ p: 3 }}>
          {loading ? (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
              <Skeleton variant="rounded" width={64} height={64} sx={{ bgcolor: T.skeletonBg, borderRadius: '14px' }} />
              <Box><Skeleton width={150} height={24} sx={{ bgcolor: T.skeletonBg }} /><Skeleton width={100} height={18} sx={{ bgcolor: T.skeletonBg, mt: 0.5 }} /></Box>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5, flexWrap: 'wrap' }}>
              <Avatar sx={{ width: 64, height: 64, fontSize: '1.5rem', borderRadius: '14px', bgcolor: T.accent, fontWeight: 700 }}>
                {user?.firstName?.[0]}{user?.lastName?.[0]}
              </Avatar>
              <Box sx={{ flex: 1, minWidth: 150 }}>
                <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.3px' }}>
                  {user?.firstName} {user?.lastName}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 0.5, flexWrap: 'wrap' }}>
                  <Chip label={memberData?.memberId} size="small"
                    sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: T.accentBg, color: T.accent, borderRadius: '5px' }} />
                  <Chip label={status?.replace(/_/g, ' ').toUpperCase() || 'N/A'} size="small"
                    sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, borderRadius: '4px',
                      bgcolor: status === 'active' ? `${T.success}15` : `${T.warning}15`,
                      color: status === 'active' ? T.success : T.warning,
                    }} />
                </Box>
              </Box>
              <Box sx={{ display: 'flex', gap: 3, mt: { xs: 1, sm: 0 } }}>
                {[
                  { value: memberData?.totalVisits || 0, label: 'Visits' },
                  { value: plan?.name || 'None', label: 'Plan' },
                  ...(calcBMI(memberData?.height, memberData?.weight) ? [{ value: calcBMI(memberData?.height, memberData?.weight), label: 'BMI' }] : []),
                ].map(s => (
                  <Box key={s.label} sx={{ textAlign: 'center' }}>
                    <Typography variant="body1" sx={{ fontWeight: 700, color: T.textMain, lineHeight: 1 }}>{s.value}</Typography>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase' }}>{s.label}</Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Pending Plan Change Banner */}
      {pendingPlan && (
        <Card sx={{
          ...cardStyle, mb: 3, borderColor: `${T.info}40`,
          background: `linear-gradient(135deg, ${T.info}08, ${T.cardBg})`,
        }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
              <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.info}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Schedule sx={{ fontSize: 16, color: T.info }} />
              </Box>
              <Typography variant="body2" sx={{ fontWeight: 700, color: T.info, fontSize: '0.78rem' }}>
                Scheduled Plan Change
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <Chip label={plan?.name} size="small"
                sx={{ height: 22, fontSize: '0.65rem', fontWeight: 700, bgcolor: `${tierColor(plan?.tier)}15`, color: tierColor(plan?.tier), borderRadius: '4px' }} />
              <ArrowForward sx={{ fontSize: 14, color: T.textMuted }} />
              <Chip label={pendingPlan?.name || 'New Plan'} size="small"
                sx={{ height: 22, fontSize: '0.65rem', fontWeight: 700, bgcolor: `${tierColor(pendingPlan?.tier)}15`, color: tierColor(pendingPlan?.tier), borderRadius: '4px' }} />
            </Box>
            <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.75rem', mb: 1.5 }}>
              Your current <strong style={{ color: T.textMain }}>{plan?.name}</strong> plan continues this month.{' '}
              <strong style={{ color: T.textMain }}>{pendingPlan?.name || 'New plan'}</strong> will activate on{' '}
              <strong style={{ color: T.info }}>
                {memberData?.subscriptionEnd ? new Date(memberData.subscriptionEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'next billing cycle'}
              </strong>.
            </Typography>
            <Button size="small" variant="outlined" startIcon={<Cancel sx={{ fontSize: 14 }} />}
              onClick={handleCancelScheduledChange}
              sx={{
                fontSize: '0.7rem', fontWeight: 600, textTransform: 'none', borderRadius: '6px',
                borderColor: `${T.error}40`, color: T.error,
                '&:hover': { borderColor: T.error, bgcolor: `${T.error}10` },
              }}>
              Cancel Change
            </Button>
          </CardContent>
        </Card>
      )}

      <Grid container spacing={2}>
        {/* Personal Information */}
        <Grid item xs={12} md={6}>
          <Card sx={{ ...cardStyle, height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Personal Information
                </Typography>
                <Button size="small" startIcon={editing ? <Save sx={{ fontSize: 14 }} /> : <Edit sx={{ fontSize: 14 }} />}
                  onClick={editing ? handleSave : () => setEditing(true)}
                  sx={{
                    fontSize: '0.7rem', fontWeight: 600, textTransform: 'none', borderRadius: '8px',
                    color: editing ? '#000' : T.accent, bgcolor: editing ? T.accent : 'transparent',
                    '&:hover': { bgcolor: editing ? '#FFD54F' : T.accentBg },
                  }}>
                  {editing ? 'Save' : 'Edit'}
                </Button>
              </Box>

              {loading ? (
                [0,1,2,3,4].map(i => <Skeleton key={i} height={48} sx={{ bgcolor: T.skeletonBg, mb: 0.5 }} />)
              ) : (
                [
                  { icon: <Email sx={{ fontSize: 16 }} />, label: 'Email', value: user?.email, editable: false },
                  { icon: <Phone sx={{ fontSize: 16 }} />, label: 'Phone', value: form.phone, field: 'phone', editable: true },
                  { icon: <FitnessCenter sx={{ fontSize: 16 }} />, label: 'Height (cm)', value: form.height, field: 'height', editable: true, type: 'number' },
                  { icon: <FitnessCenter sx={{ fontSize: 16 }} />, label: 'Weight (kg)', value: form.weight, field: 'weight', editable: true, type: 'number' },
                  { icon: <Star sx={{ fontSize: 16 }} />, label: 'Fitness Goal', value: form.fitnessGoal, field: 'fitnessGoal', editable: true },
                  { icon: <Phone sx={{ fontSize: 16 }} />, label: 'Emergency Contact', value: typeof form.emergencyContact === 'object' ? `${form.emergencyContact?.name || ''} - ${form.emergencyContact?.phone || ''}` : form.emergencyContact, editable: false },
                ].map((item) => (
                  <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1.25, borderBottom: `1px solid ${T.border}` }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.accent, flexShrink: 0 }}>
                      {item.icon}
                    </Box>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {item.label}
                      </Typography>
                      {editing && item.editable ? (
                        <TextField fullWidth size="small" variant="standard" type={item.type || 'text'}
                          value={item.value || ''} onChange={(e) => setForm({ ...form, [item.field]: e.target.value })}
                          sx={{
                            mt: -0.5,
                            '& .MuiInput-root': { color: T.textMain, fontSize: '0.85rem' },
                            '& .MuiInput-underline:before': { borderColor: T.border },
                            '& .MuiInput-underline:hover:before': { borderColor: T.accent },
                            '& .MuiInput-underline:after': { borderColor: T.accent },
                          }}
                        />
                      ) : (
                        <Typography variant="body2" sx={{ fontWeight: 500, color: T.textMain, fontSize: '0.82rem' }} noWrap>
                          {(typeof item.value === 'string' ? item.value?.replace(/_/g, ' ') : item.value) || '—'}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right Column */}
        <Grid item xs={12} md={6}>
          {/* Subscription */}
          {plan && (
            <Card sx={{ ...cardStyle, mb: 2 }}>
              <CardContent sx={{ p: 2.5 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Subscription Details
                  </Typography>
                  <Button size="small" startIcon={<SwapHoriz sx={{ fontSize: 14 }} />}
                    onClick={openPlanDialog}
                    sx={{
                      fontSize: '0.7rem', fontWeight: 600, textTransform: 'none', borderRadius: '8px',
                      color: T.accent, '&:hover': { bgcolor: T.accentBg },
                    }}>
                    Change Plan
                  </Button>
                </Box>
                {[
                  { label: 'Plan', value: plan.name },
                  { label: 'Tier', value: plan.tier?.toUpperCase() },
                  { label: 'Price', value: `₹${plan.totalPrice?.toLocaleString('en-IN')} / ${plan.durationType}` },
                  { label: 'Started', value: memberData?.subscriptionStart ? new Date(memberData.subscriptionStart).toLocaleDateString('en-IN') : '—' },
                  { label: 'Expires', value: memberData?.subscriptionEnd ? new Date(memberData.subscriptionEnd).toLocaleDateString('en-IN') : '—' },
                  { label: 'Class Bookings', value: `${plan.maxClassBookings === -1 ? 'Unlimited' : plan.maxClassBookings || 0} / month` },
                ].map((item) => (
                  <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75, borderBottom: `1px solid ${T.border}` }}>
                    <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.78rem' }}>{item.label}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.78rem' }}>{item.value}</Typography>
                  </Box>
                ))}
                {(plan.features || []).length > 0 && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 600, fontSize: '0.6rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                      Features
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.75 }}>
                      {plan.features.filter(f => f.included !== false).map((f, i) => (
                        <Chip key={i} label={f.name || f} size="small"
                          icon={<CheckCircle sx={{ fontSize: 12, color: `${T.success} !important` }} />}
                          sx={{ fontSize: '0.6rem', height: 22, bgcolor: T.iconBg, color: T.textSub, borderRadius: '6px' }} />
                      ))}
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>
          )}

          {/* Access Details */}
          <Card sx={{ ...cardStyle, mb: 2 }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, mb: 2 }}>
                Access Details
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.accent }}>
                      <Fingerprint sx={{ fontSize: 16 }} />
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase' }}>Biometric</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.78rem' }}>
                        {memberData?.biometricId ? 'Enrolled' : 'Not enrolled'}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
                <Grid item xs={6}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.accent }}>
                      <CreditCard sx={{ fontSize: 16 }} />
                    </Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase' }}>RFID Card</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.78rem' }}>
                        {memberData?.rfidTag || 'Not assigned'}
                      </Typography>
                    </Box>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Barcode */}
          {memberData?.barcode && (
            <Card sx={{ ...cardStyle, mb: 2 }}>
              <CardContent sx={{ p: 2.5, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, mb: 2 }}>
                  Member Barcode
                </Typography>
                <Box id="client-barcode-print" sx={{ bgcolor: '#fff', borderRadius: '8px', p: 2, display: 'inline-block', mb: 1.5 }}>
                  <Barcode value={memberData.barcode} width={1.8} height={55} fontSize={13} margin={8} displayValue={true} />
                </Box>
                <Typography variant="caption" sx={{ color: T.textMuted, mb: 1.5, display: 'block', fontSize: '0.7rem' }}>
                  Show this barcode at the front desk for quick check-in
                </Typography>
                <Button variant="outlined" size="small" startIcon={<Print sx={{ fontSize: 14 }} />}
                  onClick={() => {
                    const el = document.getElementById('client-barcode-print');
                    if (!el) return;
                    const win = window.open('', '_blank');
                    win.document.write(`<html><head><title>Member Barcode</title><style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;margin:0;font-family:sans-serif;}</style></head><body>`);
                    win.document.write(`<h3>${user?.firstName} ${user?.lastName}</h3>`);
                    win.document.write(`<p style="margin:2px 0;color:#666">${memberData.memberId}</p>`);
                    win.document.write(el.innerHTML);
                    win.document.write('</body></html>');
                    win.document.close(); win.focus();
                    setTimeout(() => { win.print(); win.close(); }, 500);
                  }}
                  sx={{
                    fontSize: '0.7rem', fontWeight: 600, textTransform: 'none', borderRadius: '8px',
                    borderColor: T.border, color: T.textSub,
                    '&:hover': { borderColor: T.accent, color: T.accent },
                  }}>
                  Print Barcode
                </Button>
              </CardContent>
            </Card>
          )}

          {/* BMI Card */}
          {calcBMI(memberData?.height, memberData?.weight) && (() => {
            const bmi = parseFloat(calcBMI(memberData?.height, memberData?.weight));
            const cat = bmiCategory(bmi);
            const pct = Math.min(((bmi - 10) / 30) * 100, 100);
            return (
              <Card sx={{ ...cardStyle, mb: 2 }}>
                <CardContent sx={{ p: 2.5 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${cat.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <FitnessCenter sx={{ fontSize: 14, color: cat.color }} />
                      </Box>
                      <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Body Mass Index
                      </Typography>
                    </Box>
                    <Chip label={cat.label} size="small" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: `${cat.color}15`, color: cat.color, borderRadius: '5px' }} />
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, mb: 1.5 }}>
                    <Typography variant="h4" sx={{ fontWeight: 800, color: T.textMain }}>{bmi}</Typography>
                    <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.75rem' }}>kg/m²</Typography>
                  </Box>
                  <Box sx={{ position: 'relative', height: 6, bgcolor: T.iconBg, borderRadius: 3, overflow: 'hidden' }}>
                    <Box sx={{
                      position: 'absolute', left: 0, top: 0, height: '100%', borderRadius: 3,
                      width: `${pct}%`, background: `linear-gradient(90deg, ${T.info}, ${T.success}, ${T.warning}, ${T.error})`,
                    }} />
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.55rem' }}>Underweight</Typography>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.55rem' }}>Normal</Typography>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.55rem' }}>Overweight</Typography>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.55rem' }}>Obese</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600 }}>HEIGHT</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 600 }}>{memberData?.height} cm</Typography>
                    </Box>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600 }}>WEIGHT</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 600 }}>{memberData?.weight} kg</Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            );
          })()}

          {/* Security */}
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, mb: 2 }}>
                Security
              </Typography>
              <Button variant="outlined" startIcon={<Lock sx={{ fontSize: 16 }} />} onClick={() => setPasswordDialog(true)} fullWidth
                sx={{
                  fontSize: '0.8rem', fontWeight: 600, textTransform: 'none', borderRadius: '8px',
                  borderColor: T.border, color: T.textSub, py: 1.2,
                  '&:hover': { borderColor: T.accent, color: T.accent, bgcolor: T.accentBg },
                }}>
                Change Password
              </Button>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ─── Change Plan Dialog ─────────────────────────────────────────────── */}
      <Dialog open={planDialog} onClose={() => setPlanDialog(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Change Plan
          <Button size="small" onClick={() => setPlanDialog(false)} sx={{ minWidth: 'auto', color: T.textMuted, p: 0.5 }}>
            <Close sx={{ fontSize: 18 }} />
          </Button>
        </DialogTitle>
        <DialogContent sx={{ px: 3, pb: 3 }}>
          <Alert severity="info" icon={<Schedule sx={{ fontSize: 18 }} />}
            sx={{
              mb: 2.5, bgcolor: `${T.info}08`, color: T.textSub,
              border: `1px solid ${T.info}25`, borderRadius: '8px',
              '& .MuiAlert-icon': { color: T.info },
              fontSize: '0.75rem',
            }}>
            Plan changes take effect at the start of your next billing cycle. Your current plan continues until then.
          </Alert>

          {planLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress size={32} sx={{ color: T.accent }} />
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {plans.map((p) => {
                const isCurrent = plan?._id?.toString() === p._id?.toString();
                const isPending = pendingPlan?._id?.toString() === p._id?.toString() || pendingPlan?.toString() === p._id?.toString();
                const isUpgrade = plan && tierOrder[p.tier] > tierOrder[plan.tier];
                const isDowngrade = plan && tierOrder[p.tier] < tierOrder[plan.tier];

                return (
                  <Box key={p._id} sx={{
                    border: `1px solid ${isCurrent ? T.accent : isPending ? T.info : T.border}`,
                    borderRadius: '10px', p: 2, position: 'relative', transition: 'all 0.2s',
                    bgcolor: isCurrent ? T.accentBg : isPending ? `${T.info}08` : 'transparent',
                    '&:hover': { borderColor: isCurrent ? T.accent : T.textMuted },
                  }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <Box sx={{ flex: 1 }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                          <Typography variant="body1" sx={{ fontWeight: 700, color: T.textMain, fontSize: '0.9rem' }}>
                            {p.name}
                          </Typography>
                          <Chip label={p.tier?.toUpperCase()} size="small"
                            sx={{ height: 18, fontSize: '0.55rem', fontWeight: 700, bgcolor: `${tierColor(p.tier)}15`, color: tierColor(p.tier), borderRadius: '4px' }} />
                          {isCurrent && (
                            <Chip label="CURRENT" size="small"
                              sx={{ height: 18, fontSize: '0.55rem', fontWeight: 700, bgcolor: T.accentBg, color: T.accent, borderRadius: '4px' }} />
                          )}
                          {isPending && (
                            <Chip label="SCHEDULED" size="small" icon={<Schedule sx={{ fontSize: 10, color: `${T.info} !important` }} />}
                              sx={{ height: 18, fontSize: '0.55rem', fontWeight: 700, bgcolor: `${T.info}15`, color: T.info, borderRadius: '4px' }} />
                          )}
                        </Box>
                        <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.72rem', mb: 0.5 }}>
                          {p.description || `${p.durationType} plan`}
                        </Typography>
                        {(p.features || []).length > 0 && (
                          <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 0.5 }}>
                            {p.features.filter(f => f.included !== false).slice(0, 4).map((f, i) => (
                              <Chip key={i} label={f.name || f} size="small"
                                sx={{ height: 18, fontSize: '0.5rem', bgcolor: T.iconBg, color: T.textMuted, borderRadius: '4px' }} />
                            ))}
                            {p.features.filter(f => f.included !== false).length > 4 && (
                              <Chip label={`+${p.features.filter(f => f.included !== false).length - 4} more`} size="small"
                                sx={{ height: 18, fontSize: '0.5rem', bgcolor: T.iconBg, color: T.textMuted, borderRadius: '4px' }} />
                            )}
                          </Box>
                        )}
                      </Box>
                      <Box sx={{ textAlign: 'right', ml: 2, flexShrink: 0 }}>
                        <Typography variant="h6" sx={{ fontWeight: 800, color: T.textMain, fontSize: '1.1rem', lineHeight: 1 }}>
                          ₹{p.totalPrice?.toLocaleString('en-IN')}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem' }}>
                          / {p.durationType}
                        </Typography>
                        {!isCurrent && !isPending && (
                          <Button size="small" variant={isUpgrade ? 'contained' : 'outlined'}
                            onClick={() => handleSchedulePlanChange(p._id)}
                            disabled={changingPlan}
                            startIcon={isUpgrade ? <TrendingUp sx={{ fontSize: 12 }} /> : null}
                            sx={{
                              mt: 1, fontSize: '0.65rem', fontWeight: 700, textTransform: 'none',
                              borderRadius: '6px', minWidth: 80,
                              ...(isUpgrade ? {
                                bgcolor: T.accent, color: '#000', boxShadow: 'none',
                                '&:hover': { bgcolor: '#FFD54F', boxShadow: 'none' },
                              } : {
                                borderColor: T.border, color: T.textSub,
                                '&:hover': { borderColor: T.accent, color: T.accent },
                              }),
                            }}>
                            {changingPlan ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : isUpgrade ? 'Upgrade' : isDowngrade ? 'Downgrade' : 'Switch'}
                          </Button>
                        )}
                      </Box>
                    </Box>
                  </Box>
                );
              })}
            </Box>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Change Password Dialog ─────────────────────────────────────────── */}
      <Dialog open={passwordDialog} onClose={() => setPasswordDialog(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          Change Password
          <Button size="small" onClick={() => setPasswordDialog(false)} sx={{ minWidth: 'auto', color: T.textMuted, p: 0.5 }}>
            <Close sx={{ fontSize: 18 }} />
          </Button>
        </DialogTitle>
        <DialogContent>
          <TextField fullWidth type="password" label="Current Password" value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            sx={{ ...darkInputStyle, mt: 1, mb: 2 }} size="small" />
          <TextField fullWidth type="password" label="New Password" value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            sx={{ ...darkInputStyle, mb: 2 }} size="small" helperText="Minimum 8 characters"
            FormHelperTextProps={{ sx: { color: T.textMuted } }} />
          <TextField fullWidth type="password" label="Confirm New Password" value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            error={!!passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword}
            helperText={passwordForm.confirmPassword && passwordForm.newPassword !== passwordForm.confirmPassword ? 'Passwords do not match' : ''}
            sx={darkInputStyle} size="small" />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setPasswordDialog(false)}
            sx={{ color: T.textMuted, fontSize: '0.8rem', textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleChangePassword}
            disabled={!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword}
            sx={{
              fontSize: '0.8rem', fontWeight: 700, borderRadius: '8px', textTransform: 'none',
              bgcolor: T.accent, color: '#000', boxShadow: 'none', px: 3,
              '&:hover': { bgcolor: '#FFD54F', boxShadow: 'none' },
              '&:disabled': { bgcolor: T.iconBg, color: T.textMuted },
            }}>
            Change Password
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
