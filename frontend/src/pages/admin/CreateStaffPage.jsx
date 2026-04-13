import { useState, useEffect } from 'react';
import {
  Box, Typography, Grid, Card, CardContent, TextField, Button,
  InputAdornment, IconButton, Stack, Chip, Avatar, Divider,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Paper, Alert, CircularProgress, Dialog, DialogContent,
  DialogTitle, DialogActions, Tooltip, LinearProgress,
} from '@mui/material';
import {
  AdminPanelSettings, ManageAccounts, Business, FitnessCenter,
  SupportAgent, Visibility, VisibilityOff, Email, Person, Phone,
  Lock, Refresh, CheckCircle, WarningAmber, Close, Add, Badge,
} from '@mui/icons-material';
import { authAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';

// ── Design tokens ────────────────────────────────────────────────────────────
const T = {
  bg:     '#09090b', card:   '#131315', border: '#1f1f22',
  text:   '#ffffff', sub:    '#a1a1aa', muted:  '#52525b',
  purple: '#FFC107', purpleL:'#b388ff',
};

// ── Role definitions ──────────────────────────────────────────────────────────
const ROLES = [
  {
    value:   'SuperAdmin',
    label:   'Super Admin',
    Icon:    AdminPanelSettings,
    color:   '#ef4444',
    bg:      'rgba(239,68,68,0.08)',
    border:  'rgba(239,68,68,0.25)',
    desc:    'Full system access — all settings, all data, all permissions.',
    warn:    true,
    warnMsg: 'This role grants unrestricted access to the entire system including billing, staff, and security settings. Only assign to trusted personnel.',
    onlyFor: ['SuperAdmin'],
  },
  {
    value:  'RegionalManager',
    label:  'Regional Manager',
    Icon:   ManageAccounts,
    color:  '#f59e0b',
    bg:     'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.25)',
    desc:   'Oversees multiple locations, approves escalations, views cross-branch analytics.',
    onlyFor: ['SuperAdmin'],
  },
  {
    value:  'BranchManager',
    label:  'Branch Manager',
    Icon:   Business,
    color:  '#FFC107',
    bg:     'rgba(120,81,169,0.08)',
    border: 'rgba(120,81,169,0.3)',
    desc:   'Manages daily operations, members, payments, and branch-level staff.',
    onlyFor: ['SuperAdmin', 'RegionalManager'],
  },
  {
    value:  'Trainer',
    label:  'Trainer / Coach',
    Icon:   FitnessCenter,
    color:  '#22c55e',
    bg:     'rgba(34,197,94,0.08)',
    border: 'rgba(34,197,94,0.2)',
    desc:   'Conducts classes, tracks member workouts, and provides fitness guidance.',
    onlyFor: ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  },
  {
    value:  'FrontDesk',
    label:  'Front Desk',
    Icon:   SupportAgent,
    color:  '#3b82f6',
    bg:     'rgba(59,130,246,0.08)',
    border: 'rgba(59,130,246,0.2)',
    desc:   'Handles member check-ins, collects payments, and answers queries.',
    onlyFor: ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  },
];

const ROLE_COLOR = Object.fromEntries(ROLES.map(r => [r.value, r.color]));
const ROLE_LABEL = Object.fromEntries(ROLES.map(r => [r.value, r.label]));

// ── Password strength ─────────────────────────────────────────────────────────
function pwStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}
const STR_LABEL = ['', 'Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong'];
const STR_COLOR = ['', '#ef4444', '#f97316', '#eab308', '#22c55e', '#10b981'];

function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$';
  let pw = '';
  // Ensure complexity
  pw += 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)];
  pw += 'abcdefghjkmnpqrstuvwxyz'[Math.floor(Math.random() * 23)];
  pw += '23456789'[Math.floor(Math.random() * 8)];
  pw += '!@#$'[Math.floor(Math.random() * 4)];
  for (let i = 4; i < 12; i++) pw += chars[Math.floor(Math.random() * chars.length)];
  return pw.split('').sort(() => Math.random() - 0.5).join('');
}

// ── Shared input style ────────────────────────────────────────────────────────
const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#0f0f0f', color: '#fff', fontSize: '0.82rem', borderRadius: '8px',
    '& fieldset': { borderColor: '#222' },
    '&:hover fieldset': { borderColor: '#333' },
    '&.Mui-focused fieldset': { borderColor: T.purple, borderWidth: '1px' },
  },
  '& input': { color: '#fff' },
  '& .MuiInputLabel-root': { color: T.sub, fontSize: '0.8rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: T.purpleL },
};

// ── Status chip ───────────────────────────────────────────────────────────────
function StatusChip({ active }) {
  return (
    <Chip
      label={active ? 'Active' : 'Inactive'} size="small"
      sx={{
        fontSize: '0.65rem', fontWeight: 700, height: 20, px: 0.5,
        bgcolor: active ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)',
        color:   active ? '#4ade80'              : '#f87171',
        border: `1px solid ${active ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}`,
      }}
    />
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function CreateStaffPage() {
  const { user: currentUser } = useAuth();

  // available roles for this admin
  const availableRoles = ROLES.filter(r => r.onlyFor.includes(currentUser?.role));

  // ── form state ──────────────────────────────────────────────────────────────
  const [selectedRole, setSelectedRole]   = useState(null);
  const [warnOpen,     setWarnOpen]       = useState(false);
  const [pendingRole,  setPendingRole]    = useState(null);
  const [form,         setForm]           = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPwd,      setShowPwd]        = useState(false);
  const [showConfirm,  setShowConfirm]    = useState(false);
  const [submitting,   setSubmitting]     = useState(false);
  const [formError,    setFormError]      = useState('');
  const [successStaff, setSuccessStaff]  = useState(null); // created staff info

  // ── staff list state ────────────────────────────────────────────────────────
  const [staffList,    setStaffList]      = useState([]);
  const [listLoading,  setListLoading]    = useState(true);

  const strength    = pwStrength(form.password);
  const roleConfig  = ROLES.find(r => r.value === selectedRole);

  // ── load staff list ─────────────────────────────────────────────────────────
  const loadStaff = async () => {
    setListLoading(true);
    try {
      const { data } = await authAPI.getStaff();
      setStaffList(data.data || []);
    } catch { /* silently fail */ }
    finally { setListLoading(false); }
  };

  useEffect(() => { loadStaff(); }, []);

  // ── role selection ──────────────────────────────────────────────────────────
  const handleRoleSelect = (role) => {
    const cfg = ROLES.find(r => r.value === role);
    if (cfg?.warn) {
      setPendingRole(role);
      setWarnOpen(true);
    } else {
      setSelectedRole(role);
      setFormError('');
    }
  };

  const confirmRoleSelect = () => {
    setSelectedRole(pendingRole);
    setFormError('');
    setWarnOpen(false);
  };

  // ── field handlers ───────────────────────────────────────────────────────────
  const setField = (field, val) => setForm(prev => ({ ...prev, [field]: val }));

  const handleGenerate = () => {
    const pw = generatePassword();
    setForm(prev => ({ ...prev, password: pw, confirmPassword: pw }));
    setShowPwd(true);
  };

  // ── submit ───────────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!selectedRole) { setFormError('Please select a role.'); return; }
    if (form.password !== form.confirmPassword) { setFormError('Passwords do not match.'); return; }
    if (form.password.length < 8) { setFormError('Password must be at least 8 characters.'); return; }

    setSubmitting(true);
    try {
      const { data } = await authAPI.createStaff({ ...form, role: selectedRole });
      toast.success(`${ROLE_LABEL[selectedRole]} account created!`, {
        style: { background: '#0a0a0a', color: '#fff', border: '1px solid #FFC107' },
      });
      setSuccessStaff({ ...data.data, plainPassword: form.password });
      setForm({ firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' });
      setSelectedRole(null);
      loadStaff();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to create account.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSuccessStaff(null);
    setSelectedRole(null);
    setForm({ firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' });
    setFormError('');
  };

  // ── render ───────────────────────────────────────────────────────────────────
  return (
    <Box sx={{ p: { xs: 2, md: 3 }, bgcolor: T.bg, minHeight: '100%' }}>

      {/* Page header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ color: T.text, fontWeight: 800, letterSpacing: -0.3 }}>
          Staff Management
        </Typography>
        <Typography variant="body2" sx={{ color: T.sub, mt: 0.5 }}>
          Create and manage staff accounts for your gym.
        </Typography>
      </Box>

      <Grid container spacing={3} alignItems="flex-start">

        {/* ── LEFT: Creation form ─────────────────────────────────────── */}
        <Grid item xs={12} lg={7}>
          <Card sx={{ bgcolor: T.card, border: `1px solid ${T.border}`, borderRadius: 2 }}>
            <CardContent sx={{ p: 3 }}>

              {/* ── Success state ──────────────────────────────────────── */}
              {successStaff ? (
                <Box sx={{ textAlign: 'center', py: 2 }}>
                  <Box sx={{ width: 64, height: 64, borderRadius: '50%', bgcolor: 'rgba(34,197,94,0.1)', border: '2px solid rgba(34,197,94,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2.5 }}>
                    <CheckCircle sx={{ color: '#22c55e', fontSize: 32 }} />
                  </Box>
                  <Typography variant="h6" sx={{ color: T.text, fontWeight: 700, mb: 0.5 }}>
                    Account Created!
                  </Typography>
                  <Typography sx={{ color: T.sub, fontSize: '0.85rem', mb: 3 }}>
                    Save these credentials — the password cannot be recovered later.
                  </Typography>

                  <Box sx={{ bgcolor: '#0f0f0f', border: '1px solid #252530', borderRadius: 2, p: 2.5, textAlign: 'left', mb: 3 }}>
                    <Typography sx={{ color: T.muted, fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: 1, mb: 1.5 }}>
                      Login Credentials
                    </Typography>
                    {[
                      { label: 'Name',     val: `${successStaff.firstName} ${successStaff.lastName}` },
                      { label: 'Role',     val: ROLE_LABEL[successStaff.role] },
                      { label: 'Email',    val: successStaff.email },
                      { label: 'Password', val: successStaff.plainPassword },
                    ].map(row => (
                      <Box key={row.label} sx={{ display: 'flex', gap: 2, mb: 1.2 }}>
                        <Typography sx={{ color: T.muted, fontSize: '0.8rem', width: 70, flexShrink: 0 }}>{row.label}</Typography>
                        <Typography sx={{ color: row.label === 'Password' ? '#b388ff' : T.text, fontSize: '0.85rem', fontWeight: row.label === 'Password' ? 700 : 500, fontFamily: row.label === 'Password' ? 'monospace' : 'inherit', wordBreak: 'break-all' }}>
                          {row.val}
                        </Typography>
                      </Box>
                    ))}
                  </Box>

                  <Stack direction="row" spacing={1.5} justifyContent="center">
                    <Button onClick={resetForm} variant="outlined" size="small" startIcon={<Add />} sx={{ fontSize: '0.78rem', fontWeight: 700, color: T.purpleL, borderColor: 'rgba(120,81,169,0.4)', '&:hover': { borderColor: T.purple, bgcolor: 'rgba(120,81,169,0.08)' } }}>
                      Create Another
                    </Button>
                  </Stack>
                </Box>
              ) : (
                <>
                  {/* ── Role Selection ──────────────────────────────── */}
                  <Typography sx={{ color: T.text, fontWeight: 700, fontSize: '0.85rem', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    1 — Select Role
                  </Typography>

                  <Grid container spacing={1.5} sx={{ mb: 3 }}>
                    {availableRoles.map(role => (
                      <Grid item xs={12} sm={6} key={role.value}>
                        <Box
                          onClick={() => handleRoleSelect(role.value)}
                          sx={{
                            p: 1.5, borderRadius: 2, cursor: 'pointer', transition: 'all 0.18s',
                            bgcolor: selectedRole === role.value ? role.bg : '#0f0f0f',
                            border: `1.5px solid ${selectedRole === role.value ? role.border : '#1e1e1e'}`,
                            '&:hover': { bgcolor: role.bg, border: `1.5px solid ${role.border}` },
                          }}
                        >
                          <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
                            <Box sx={{ width: 34, height: 34, borderRadius: '8px', bgcolor: `${role.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, mt: 0.2 }}>
                              <role.Icon sx={{ fontSize: 18, color: role.color }} />
                            </Box>
                            <Box sx={{ flex: 1, minWidth: 0 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.3 }}>
                                <Typography sx={{ color: T.text, fontWeight: 700, fontSize: '0.82rem' }}>{role.label}</Typography>
                                {role.warn && <WarningAmber sx={{ fontSize: 13, color: '#ef4444' }} />}
                              </Box>
                              <Typography sx={{ color: T.sub, fontSize: '0.72rem', lineHeight: 1.4 }}>{role.desc}</Typography>
                            </Box>
                            {selectedRole === role.value && (
                              <CheckCircle sx={{ fontSize: 16, color: role.color, flexShrink: 0, mt: 0.5 }} />
                            )}
                          </Box>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>

                  {/* ── Details Form ────────────────────────────────── */}
                  {selectedRole && (
                    <>
                      <Divider sx={{ borderColor: T.border, mb: 3 }} />

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <Typography sx={{ color: T.text, fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                          2 — Account Details
                        </Typography>
                        <Chip
                          label={ROLE_LABEL[selectedRole]} size="small"
                          sx={{ fontSize: '0.65rem', fontWeight: 700, height: 18, bgcolor: `${roleConfig?.color}22`, color: roleConfig?.color, border: `1px solid ${roleConfig?.border || roleConfig?.color + '55'}` }}
                        />
                      </Box>

                      {formError && (
                        <Alert severity="error" icon={false} sx={{ mb: 2, py: 0.5, borderRadius: 1, bgcolor: 'rgba(255,71,87,0.08)', color: '#fff', fontSize: '0.8rem', border: '1px solid rgba(255,71,87,0.35)' }}>
                          {formError}
                        </Alert>
                      )}

                      <form onSubmit={handleSubmit}>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={6}>
                            <TextField fullWidth label="First Name" size="small" required value={form.firstName}
                              onChange={e => setField('firstName', e.target.value)} sx={inputSx}
                              InputProps={{ startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 16, color: T.muted }} /></InputAdornment> }} />
                          </Grid>
                          <Grid item xs={12} sm={6}>
                            <TextField fullWidth label="Last Name" size="small" required value={form.lastName}
                              onChange={e => setField('lastName', e.target.value)} sx={inputSx}
                              InputProps={{ startAdornment: <InputAdornment position="start"><Person sx={{ fontSize: 16, color: T.muted }} /></InputAdornment> }} />
                          </Grid>
                          <Grid item xs={12} sm={7}>
                            <TextField fullWidth label="Email Address" type="email" size="small" required value={form.email}
                              onChange={e => setField('email', e.target.value)} sx={inputSx}
                              InputProps={{ startAdornment: <InputAdornment position="start"><Email sx={{ fontSize: 16, color: T.muted }} /></InputAdornment> }} />
                          </Grid>
                          <Grid item xs={12} sm={5}>
                            <TextField fullWidth label="Phone" size="small" value={form.phone}
                              onChange={e => setField('phone', e.target.value)} sx={inputSx}
                              InputProps={{ startAdornment: <InputAdornment position="start"><Phone sx={{ fontSize: 16, color: T.muted }} /></InputAdornment> }} />
                          </Grid>

                          {/* Password + Generate */}
                          <Grid item xs={12}>
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                              <Box sx={{ flex: 1 }}>
                                <TextField fullWidth label="Password" type={showPwd ? 'text' : 'password'} size="small" required
                                  value={form.password} onChange={e => setField('password', e.target.value)} sx={inputSx}
                                  InputProps={{
                                    startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 16, color: T.muted }} /></InputAdornment>,
                                    endAdornment: (
                                      <InputAdornment position="end">
                                        <IconButton onClick={() => setShowPwd(!showPwd)} edge="end" size="small" sx={{ color: T.muted }}>
                                          {showPwd ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                                        </IconButton>
                                      </InputAdornment>
                                    ),
                                  }}
                                />
                                {form.password.length > 0 && (
                                  <Box sx={{ mt: 0.8 }}>
                                    <LinearProgress variant="determinate" value={strength * 20}
                                      sx={{ height: 2.5, borderRadius: 2, bgcolor: '#1a1a1a', '& .MuiLinearProgress-bar': { bgcolor: STR_COLOR[strength], borderRadius: 2 } }} />
                                    <Typography sx={{ color: STR_COLOR[strength], fontSize: '0.68rem', mt: 0.3, textAlign: 'right' }}>
                                      {STR_LABEL[strength]}
                                    </Typography>
                                  </Box>
                                )}
                              </Box>
                              <Tooltip title="Auto-generate a strong password">
                                <IconButton onClick={handleGenerate} size="small" sx={{ mt: 0.5, color: T.purpleL, bgcolor: 'rgba(120,81,169,0.1)', borderRadius: '8px', p: 1, '&:hover': { bgcolor: 'rgba(120,81,169,0.2)' } }}>
                                  <Refresh sx={{ fontSize: 18 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          </Grid>

                          <Grid item xs={12}>
                            <TextField fullWidth label="Confirm Password" type={showConfirm ? 'text' : 'password'} size="small" required
                              value={form.confirmPassword} onChange={e => setField('confirmPassword', e.target.value)}
                              sx={{
                                ...inputSx,
                                '& .MuiOutlinedInput-root': {
                                  ...inputSx['& .MuiOutlinedInput-root'],
                                  '& fieldset': { borderColor: form.confirmPassword.length > 0 ? (form.confirmPassword === form.password ? '#22c55e' : '#ef4444') : '#222' },
                                },
                              }}
                              InputProps={{
                                startAdornment: <InputAdornment position="start"><Lock sx={{ fontSize: 16, color: T.muted }} /></InputAdornment>,
                                endAdornment: (
                                  <InputAdornment position="end">
                                    <IconButton onClick={() => setShowConfirm(!showConfirm)} edge="end" size="small" sx={{ color: T.muted }}>
                                      {showConfirm ? <VisibilityOff sx={{ fontSize: 16 }} /> : <Visibility sx={{ fontSize: 16 }} />}
                                    </IconButton>
                                  </InputAdornment>
                                ),
                              }}
                            />
                          </Grid>

                          <Grid item xs={12}>
                            <Button type="submit" fullWidth disabled={submitting} sx={{
                              py: 1.1, fontSize: '0.82rem', fontWeight: 800, borderRadius: '8px', textTransform: 'uppercase', color: '#fff',
                              background: `linear-gradient(135deg, ${roleConfig?.color}99, ${roleConfig?.color})`,
                              boxShadow: `0 4px 16px ${roleConfig?.color}44`,
                              '&:hover': { opacity: 0.9 },
                              '&:disabled': { background: '#1a1a1a', color: '#444' },
                            }}>
                              {submitting ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : `Create ${ROLE_LABEL[selectedRole]} Account`}
                            </Button>
                          </Grid>
                        </Grid>
                      </form>
                    </>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* ── RIGHT: Staff list ───────────────────────────────────────── */}
        <Grid item xs={12} lg={5}>
          <Card sx={{ bgcolor: T.card, border: `1px solid ${T.border}`, borderRadius: 2 }}>
            <Box sx={{ px: 2.5, py: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${T.border}` }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Badge sx={{ fontSize: 16, color: T.purpleL }} />
                <Typography sx={{ color: T.text, fontWeight: 700, fontSize: '0.85rem' }}>Existing Staff</Typography>
                <Chip label={staffList.length} size="small" sx={{ height: 18, fontSize: '0.65rem', bgcolor: 'rgba(120,81,169,0.15)', color: T.purpleL }} />
              </Box>
              <Tooltip title="Refresh">
                <IconButton onClick={loadStaff} size="small" sx={{ color: T.muted, '&:hover': { color: T.text } }}>
                  <Refresh sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </Box>

            {listLoading ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <CircularProgress size={28} sx={{ color: T.purpleL }} />
              </Box>
            ) : staffList.length === 0 ? (
              <Box sx={{ p: 4, textAlign: 'center' }}>
                <Typography sx={{ color: T.muted, fontSize: '0.82rem' }}>No staff accounts found.</Typography>
              </Box>
            ) : (
              <Box sx={{ maxHeight: 520, overflowY: 'auto' }}>
                {staffList.map((member, idx) => (
                  <Box key={member._id} sx={{
                    px: 2.5, py: 2, display: 'flex', alignItems: 'center', gap: 2,
                    borderBottom: idx < staffList.length - 1 ? `1px solid ${T.border}` : 'none',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' }, transition: 'background 0.15s',
                  }}>
                    <Avatar sx={{ width: 36, height: 36, bgcolor: `${ROLE_COLOR[member.role] || T.purple}22`, color: ROLE_COLOR[member.role] || T.purpleL, fontSize: '0.8rem', fontWeight: 700, border: `1px solid ${ROLE_COLOR[member.role] || T.purple}44` }}>
                      {member.firstName?.[0]}{member.lastName?.[0]}
                    </Avatar>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ color: T.text, fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {member.firstName} {member.lastName}
                      </Typography>
                      <Typography sx={{ color: T.muted, fontSize: '0.72rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {member.email}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                      <Chip label={ROLE_LABEL[member.role] || member.role} size="small" sx={{ fontSize: '0.62rem', fontWeight: 700, height: 18, mb: 0.5, bgcolor: `${ROLE_COLOR[member.role] || T.purple}18`, color: ROLE_COLOR[member.role] || T.purpleL }} />
                      <br />
                      <StatusChip active={member.isActive !== false} />
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        </Grid>
      </Grid>

      {/* ── SuperAdmin Warning Dialog ───────────────────────────────────── */}
      <Dialog open={warnOpen} onClose={() => setWarnOpen(false)} PaperProps={{
        sx: { bgcolor: '#131315', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 2, maxWidth: 420 },
      }}>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
          <Box sx={{ width: 36, height: 36, borderRadius: '50%', bgcolor: 'rgba(239,68,68,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <WarningAmber sx={{ color: '#ef4444', fontSize: 20 }} />
          </Box>
          <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '0.95rem' }}>
            Super Admin Warning
          </Typography>
          <IconButton onClick={() => setWarnOpen(false)} size="small" sx={{ color: T.muted, ml: 'auto' }}>
            <Close sx={{ fontSize: 16 }} />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 0 }}>
          <Alert severity="error" icon={false} sx={{ bgcolor: 'rgba(239,68,68,0.08)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 1, fontSize: '0.8rem', lineHeight: 1.6 }}>
            {ROLES.find(r => r.value === 'SuperAdmin')?.warnMsg}
          </Alert>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setWarnOpen(false)} size="small" sx={{ color: T.sub, fontSize: '0.78rem' }}>
            Cancel
          </Button>
          <Button onClick={confirmRoleSelect} size="small" variant="contained" sx={{ bgcolor: '#ef4444', '&:hover': { bgcolor: '#dc2626' }, fontSize: '0.78rem', fontWeight: 700 }}>
            I Understand, Continue
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
