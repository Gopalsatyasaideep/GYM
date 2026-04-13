import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Switch, FormControlLabel, LinearProgress, IconButton, Tooltip,
  InputAdornment, ToggleButtonGroup, ToggleButton, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, Paper
} from '@mui/material';
import {
  Add, Edit, Star, FitnessCenter, Pool, Spa,
  ContentCopy, ToggleOn, Group, Search, ViewList, GridView, WorkspacePremium, CheckCircle
} from '@mui/icons-material';
import { subscriptionAPI } from '../../services/api';
import toast from 'react-hot-toast';

const T = {
  mainBg: '#09090b', cardBg: '#1c1c1e', border: '#27272a',
  textMain: '#ffffff', textSub: '#a1a1aa', textMuted: '#71717a',
  accent: '#FFC107', accentLight: 'rgba(99,102,241,0.1)',
  error: '#ef4444', success: '#10b981', warning: '#f59e0b', info: '#3b82f6',
  inputBg: '#131315', hoverBg: 'rgba(255,255,255,0.04)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };
const darkInputStyle = {
  '& .MuiOutlinedInput-root': { borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem', '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted }, '&.Mui-focused fieldset': { borderColor: T.accentPurple } },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' }, '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
  '& .MuiSwitch-root .MuiSwitch-switchBase.Mui-checked': { color: T.accentPurple },
};
const darkMenuProps = { PaperProps: { sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)', '& .MuiMenuItem-root': { color: T.textMain, fontSize: '0.85rem', '&:hover': { bgcolor: T.hoverBg }, '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple } } } } };

const tierIcons = { basic: <FitnessCenter />, standard: <Star />, premium: <Pool />, vip: <Spa /> };
const tierColors = { basic: T.accentPurple, standard: T.info, premium: '#FFAB00', vip: T.warning };
const tierGradients = {
  basic: `linear-gradient(135deg, ${T.accentPurple}18, ${T.accentPurple}05)`,
  standard: `linear-gradient(135deg, ${T.info}18, ${T.info}05)`,
  premium: `linear-gradient(135deg, #FFAB0018, #FFAB0005)`,
  vip: `linear-gradient(135deg, ${T.warning}18, ${T.warning}05)`,
};

const emptyForm = {
  name: '', tier: 'basic', duration: 30, durationType: 'monthly', basePrice: '',
  category: '', sessionDuration: '', features: '', isActive: true, isRecommended: false,
  maxClassBookings: 4, lockerAccess: false, spaAccess: false, multiLocationAccess: false, guestPasses: 0,
};

export default function PlansPage() {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  
  const [viewMode, setViewMode] = useState('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState('all');

  const fetchPlans = async () => {
    try { 
      const { data } = await subscriptionAPI.getPlans(); 
      setPlans(data.data || []); 
    } catch { 
      toast.error('Failed to load plans'); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { fetchPlans(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditId(null); setDialog(true); };
  
  const openEdit = (plan) => {
    setForm({
      ...emptyForm,
      ...plan,
      features: (plan.features || []).map(f => typeof f === 'string' ? f : f.name).join('\n'),
    });
    setEditId(plan._id); 
    setDialog(true);
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        ...form, basePrice: parseFloat(form.basePrice), duration: parseInt(form.duration),
        guestPasses: parseInt(form.guestPasses), maxClassBookings: parseInt(form.maxClassBookings),
        sessionDuration: form.sessionDuration ? parseInt(form.sessionDuration) : undefined,
        category: form.category || undefined,
        features: form.features.split('\n').map(f => f.trim()).filter(Boolean).map(name => ({ name, included: true })),
      };
      if (editId) { await subscriptionAPI.updatePlan(editId, payload); toast.success('Plan updated'); }
      else { await subscriptionAPI.createPlan(payload); toast.success('Plan created'); }
      setDialog(false); fetchPlans();
    } catch (err) { toast.error(err.response?.data?.error || 'Operation failed'); }
  };

  const duplicatePlan = (plan) => {
    openEdit(plan);
    setForm(prev => ({ ...prev, name: `${prev.name} (Copy)`, isActive: false }));
    setEditId(null);
  };

  if (loading) return <LinearProgress sx={{ mt: 2, '& .MuiLinearProgress-bar': { bgcolor: T.accentPurple } }} />;

  const activePlans = plans.filter(p => p.isActive);
  const filteredPlans = plans.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = tierFilter === 'all' || p.tier === tierFilter;
    return matchesSearch && matchesTier;
  });

  return (
    <Box sx={{ pb: 5 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>Subscription Plans</Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mt: 0.25, fontSize: '0.8rem' }}>{plans.length} total · {activePlans.length} active · GST @ 18%</Typography>
        </Box>
        <Button variant="contained" startIcon={<Add fontSize="small" />} onClick={openCreate}
          sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, textTransform: 'none', borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
          Create Plan
        </Button>
      </Box>

      {/* Stats Summary */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { label: 'Total Plans', value: plans.length, icon: <FitnessCenter sx={{ fontSize: 20, color: T.accentPurple }} /> },
          { label: 'Active Plans', value: activePlans.length, icon: <ToggleOn sx={{ fontSize: 20, color: T.success }} /> },
          { label: 'Tiers Available', value: new Set(plans.map(p => p.tier)).size, icon: <Star sx={{ fontSize: 20, color: T.warning }} /> },
          { label: 'Highest Price', value: `₹${Math.max(0, ...plans.map(p => p.totalPrice || p.basePrice * 1.18)).toLocaleString('en-IN')}`, icon: <Group sx={{ fontSize: 20, color: T.info }} />, valueSize: '0.9rem' },
        ].map((item, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ p: 1, bgcolor: T.inputBg, borderRadius: '8px', display: 'flex', border: `1px solid ${T.border}` }}>{item.icon}</Box>
                <Box>
                  <Typography variant="caption" sx={{ color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, fontSize: '0.65rem' }}>{item.label}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain, lineHeight: 1.2, fontSize: item.valueSize || '1.1rem' }}>{item.value}</Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Toolbar */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flex: 1, minWidth: '300px' }}>
          <TextField size="small" placeholder="Search plans..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
            sx={{ ...darkInputStyle, maxWidth: '300px', flex: 1 }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search sx={{ color: T.textMuted, fontSize: 20 }} /></InputAdornment> }} />
          <TextField select size="small" value={tierFilter} onChange={(e) => setTierFilter(e.target.value)}
            sx={{ ...darkInputStyle, width: '150px' }} SelectProps={{ MenuProps: darkMenuProps }}>
            <MenuItem value="all">All Tiers</MenuItem>
            {['basic', 'standard', 'premium', 'vip'].map(t => (
              <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>
            ))}
          </TextField>
        </Box>

        <ToggleButtonGroup value={viewMode} exclusive onChange={(e, val) => val && setViewMode(val)} size="small"
          sx={{ '& .MuiToggleButton-root': { color: T.textSub, borderColor: T.border, '&.Mui-selected': { color: T.accentPurple, bgcolor: T.accentLight } } }}>
          <ToggleButton value="grid"><GridView fontSize="small" /></ToggleButton>
          <ToggleButton value="list"><ViewList fontSize="small" /></ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Dynamic Views */}
      {viewMode === 'grid' ? (
        <Grid container spacing={3} alignItems="stretch">
          {filteredPlans.map(plan => {
            const gst = plan.totalPrice ? plan.totalPrice - plan.basePrice : plan.basePrice * 0.18;
            const color = tierColors[plan.tier] || T.accentPurple;
            const isHighlighted = plan.isRecommended;
            return (
              <Grid item xs={12} md={6} lg={4} key={plan._id} sx={{ display: 'flex' }}>
                <Card sx={{
                  width: '100%', display: 'flex', flexDirection: 'column', position: 'relative',
                  bgcolor: isHighlighted ? T.accentPurple : T.cardBg,
                  border: `1px solid ${isHighlighted ? T.accentPurple : T.border}`,
                  borderRadius: '16px', boxShadow: isHighlighted ? '0 8px 32px rgba(99,102,241,0.35)' : 'none',
                }}>
                  {plan.isRecommended && (
                    <Chip icon={<WorkspacePremium sx={{ fontSize: '13px !important' }} />} label="RECOMMENDED" size="small"
                      sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', bgcolor: '#4f46e5', color: '#fff', fontWeight: 700, fontSize: '0.6rem', height: 22, px: 1, zIndex: 1 }} />
                  )}
                  {!plan.isActive && (
                    <Chip label="INACTIVE" size="small" sx={{ position: 'absolute', top: 14, right: 14, bgcolor: 'rgba(239,68,68,0.18)', color: T.error, fontWeight: 700, fontSize: '0.6rem', height: 20 }} />
                  )}

                  <CardContent sx={{ p: 3.5, pt: plan.isRecommended ? 4.5 : 3.5, display: 'flex', flexDirection: 'column', flexGrow: 1 }}>

                    {/* Plan Name + Tier */}
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="h6" sx={{ fontWeight: 700, color: isHighlighted ? '#fff' : T.textMain, fontSize: '1.1rem', mb: 0.5 }}>
                        {plan.name}
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'center' }}>
                        <Chip label={plan.tier.toUpperCase()} size="small"
                          sx={{ fontWeight: 700, fontSize: '0.6rem', height: 20,
                            bgcolor: isHighlighted ? 'rgba(255,255,255,0.2)' : `${color}18`,
                            color: isHighlighted ? '#fff' : color }} />
                        {plan.sessionDuration && (
                          <Chip label={plan.sessionDuration >= 60 ? `${Math.floor(plan.sessionDuration/60)}h${plan.sessionDuration%60?` ${plan.sessionDuration%60}m`:''}` : `${plan.sessionDuration}m`} size="small"
                            sx={{ fontWeight: 600, fontSize: '0.6rem', height: 20,
                              bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg,
                              color: isHighlighted ? 'rgba(255,255,255,0.8)' : T.textSub,
                              border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />
                        )}
                      </Box>
                    </Box>

                    {/* Big Price */}
                    <Box sx={{ mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.25 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: '1.4rem', color: isHighlighted ? 'rgba(255,255,255,0.7)' : T.textMuted, mt: 0.8, lineHeight: 1 }}>₹</Typography>
                        <Typography sx={{ fontWeight: 800, fontSize: '3.2rem', color: isHighlighted ? '#fff' : T.textMain, letterSpacing: '-2px', lineHeight: 1 }}>
                          {Math.round(plan.totalPrice || plan.basePrice * 1.18).toLocaleString('en-IN')}
                        </Typography>
                      </Box>
                      <Typography variant="caption" sx={{ color: isHighlighted ? 'rgba(255,255,255,0.6)' : T.textSub, fontSize: '0.75rem', fontWeight: 500 }}>
                        per {plan.durationType} · {plan.duration} days
                      </Typography>
                    </Box>

                    {/* CTA Button */}
                    <Button fullWidth variant={isHighlighted ? 'contained' : 'outlined'} onClick={() => openEdit(plan)}
                      sx={{
                        mb: 3, py: 1.25, borderRadius: '10px', textTransform: 'none', fontWeight: 700, fontSize: '0.9rem',
                        ...(isHighlighted
                          ? { bgcolor: '#fff', color: T.accentPurple, boxShadow: 'none', '&:hover': { bgcolor: 'rgba(255,255,255,0.9)', boxShadow: 'none' } }
                          : { borderColor: color, color: color, '&:hover': { bgcolor: `${color}10`, borderColor: color } })
                      }}>
                      Edit Plan
                    </Button>

                    {/* Divider */}
                    <Box sx={{ borderTop: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}`, mb: 2.5 }} />

                    {/* GST breakdown inline */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                      <Typography variant="caption" sx={{ color: isHighlighted ? 'rgba(255,255,255,0.55)' : T.textMuted, fontSize: '0.7rem' }}>Base + GST (18%)</Typography>
                      <Typography variant="caption" sx={{ color: isHighlighted ? 'rgba(255,255,255,0.75)' : T.textSub, fontSize: '0.7rem', fontWeight: 600 }}>
                        ₹{plan.basePrice?.toLocaleString('en-IN')} + ₹{gst.toFixed(0)}
                      </Typography>
                    </Box>

                    {/* Access badges */}
                    {(plan.lockerAccess || plan.spaAccess || plan.multiLocationAccess || plan.guestPasses > 0) && (
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 2.5 }}>
                        {plan.lockerAccess && <Chip label="Locker" size="small" sx={{ height: 20, fontSize: '0.6rem', bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg, color: isHighlighted ? '#fff' : T.textSub, border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />}
                        {plan.spaAccess && <Chip label="Spa" size="small" sx={{ height: 20, fontSize: '0.6rem', bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg, color: isHighlighted ? '#fff' : T.textSub, border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />}
                        {plan.multiLocationAccess && <Chip label="Multi-Loc" size="small" sx={{ height: 20, fontSize: '0.6rem', bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg, color: isHighlighted ? '#fff' : T.textSub, border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />}
                        {plan.guestPasses > 0 && <Chip label={`${plan.guestPasses} guests`} size="small" sx={{ height: 20, fontSize: '0.6rem', bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg, color: isHighlighted ? '#fff' : T.textSub, border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />}
                        <Chip label={`${plan.maxClassBookings || 0} classes`} size="small" sx={{ height: 20, fontSize: '0.6rem', bgcolor: isHighlighted ? 'rgba(255,255,255,0.15)' : T.inputBg, color: isHighlighted ? '#fff' : T.textSub, border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}` }} />
                      </Box>
                    )}

                    {/* Feature List */}
                    <Box sx={{ flexGrow: 1 }}>
                      {(plan.features || []).map((f, i) => (
                        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.6,
                          borderBottom: i < (plan.features.length - 1) ? `1px solid ${isHighlighted ? 'rgba(255,255,255,0.1)' : T.border}` : 'none' }}>
                          <CheckCircle sx={{ fontSize: 15, color: isHighlighted ? 'rgba(255,255,255,0.7)' : color, flexShrink: 0 }} />
                          <Typography variant="body2" sx={{ color: isHighlighted ? 'rgba(255,255,255,0.85)' : T.textSub, fontSize: '0.82rem', lineHeight: 1.4 }}>
                            {typeof f === 'string' ? f : f.name}
                          </Typography>
                        </Box>
                      ))}
                    </Box>

                    {/* Duplicate action */}
                    <Box sx={{ mt: 2.5, display: 'flex', justifyContent: 'flex-end' }}>
                      <Tooltip title="Duplicate Plan">
                        <IconButton size="small" onClick={() => duplicatePlan(plan)}
                          sx={{ borderRadius: '8px', border: `1px solid ${isHighlighted ? 'rgba(255,255,255,0.2)' : T.border}`,
                            color: isHighlighted ? 'rgba(255,255,255,0.6)' : T.textSub,
                            '&:hover': { bgcolor: isHighlighted ? 'rgba(255,255,255,0.1)' : T.hoverBg, color: isHighlighted ? '#fff' : T.accentPurple } }}>
                          <ContentCopy sx={{ fontSize: 15 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>

                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      ) : (
        <TableContainer component={Paper} sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' }}>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: T.inputBg, '& th': { color: T.textSub, fontWeight: 600, borderBottom: `1px solid ${T.border}`, py: 2 } }}>
                <TableCell>Plan Name</TableCell>
                <TableCell>Tier</TableCell>
                <TableCell>Pricing</TableCell>
                <TableCell>Duration</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredPlans.map((plan) => (
                <TableRow key={plan._id} sx={{ '& td': { color: T.textMain, borderBottom: `1px solid ${T.border}`, py: 1.5 }, '&:last-child td': { borderBottom: 0 }, '&:hover': { bgcolor: T.hoverBg } }}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600 }}>{plan.name}</Typography>
                      {plan.isRecommended && <WorkspacePremium sx={{ fontSize: 16, color: tierColors[plan.tier] || T.accentPurple }} />}
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Chip label={plan.tier.toUpperCase()} size="small" sx={{ fontWeight: 700, fontSize: '0.6rem', bgcolor: `${tierColors[plan.tier]}18`, color: tierColors[plan.tier], height: 20 }} />
                  </TableCell>
                  <TableCell>
                    <Typography variant="caption" sx={{ fontWeight: 600, fontSize: '0.75rem' }}>₹{(plan.totalPrice || plan.basePrice * 1.18).toLocaleString('en-IN')}</Typography>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem', display: 'block' }}>Base: ₹{plan.basePrice?.toLocaleString('en-IN')}</Typography>
                  </TableCell>
                  <TableCell>
                     <Typography variant="body2">{plan.duration} Days</Typography>
                     <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'capitalize' }}>{plan.durationType}</Typography>
                  </TableCell>
                  <TableCell>
                     <Chip label={plan.isActive ? 'ACTIVE' : 'INACTIVE'} size="small" sx={{ bgcolor: plan.isActive ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: plan.isActive ? T.success : T.error, fontWeight: 700, fontSize: '0.6rem', height: 20 }} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="Edit">
                      <IconButton size="small" onClick={() => openEdit(plan)} sx={{ color: T.textSub, '&:hover': { color: T.accentPurple } }}><Edit fontSize="small" /></IconButton>
                    </Tooltip>
                    <Tooltip title="Duplicate">
                      <IconButton size="small" onClick={() => duplicatePlan(plan)} sx={{ color: T.textSub, '&:hover': { color: T.info } }}><ContentCopy fontSize="small" /></IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="md" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>
          {editId ? 'Edit Plan' : 'Create New Plan'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={3} sx={{ mt: 0.5 }}>
            <Grid item xs={12} md={7}>
               <Typography variant="caption" sx={{ color: T.textSub, fontWeight: 700, textTransform: 'uppercase', mb: 2, display: 'block' }}>Core Details</Typography>
               <Grid container spacing={2}>
                  <Grid item xs={8}>
                    <TextField fullWidth label="Plan Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required sx={darkInputStyle} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField select fullWidth label="Tier" value={form.tier} onChange={(e) => setForm({ ...form, tier: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                      {['basic', 'standard', 'premium', 'vip'].map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={4}>
                    <TextField fullWidth label="Base Price (₹)" type="number" value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} required sx={darkInputStyle}
                      helperText={form.basePrice ? <span style={{ color: T.textMuted, fontSize: '0.7rem' }}>Total: ₹{(parseFloat(form.basePrice) * 1.18).toFixed(2)}</span> : ''} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField fullWidth label="Duration (days)" type="number" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} required sx={darkInputStyle} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField select fullWidth label="Duration Type" value={form.durationType} onChange={(e) => setForm({ ...form, durationType: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                      {[{ value: 'daily', label: 'DAILY' }, { value: 'weekly', label: 'WEEKLY' }, { value: 'monthly', label: 'MONTHLY' }, { value: 'quarterly', label: 'QUARTERLY' }, { value: 'semi_annual', label: 'HALF YEARLY' }, { value: 'annual', label: 'ANNUAL' }, { value: 'custom', label: 'CUSTOM' }]
                      .map(d => <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth label="Category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} sx={darkInputStyle} placeholder="e.g. General, Personal Training" />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth label="Session Duration (min)" type="number" value={form.sessionDuration} onChange={(e) => setForm({ ...form, sessionDuration: e.target.value })} sx={darkInputStyle} />
                  </Grid>
               </Grid>
            </Grid>

            <Grid item xs={12} md={5}>
               <Typography variant="caption" sx={{ color: T.textSub, fontWeight: 700, textTransform: 'uppercase', mb: 2, display: 'block' }}>Access & Features</Typography>
               <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <TextField fullWidth label="Classes/Mo" type="number" value={form.maxClassBookings} onChange={(e) => setForm({ ...form, maxClassBookings: e.target.value })} sx={darkInputStyle} />
                  </Grid>
                  <Grid item xs={6}>
                    <TextField fullWidth label="Guest Passes" type="number" value={form.guestPasses} onChange={(e) => setForm({ ...form, guestPasses: e.target.value })} sx={darkInputStyle} />
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Box sx={{ p: 2, bgcolor: T.inputBg, border: `1px solid ${T.border}`, borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: 1 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <FormControlLabel control={<Switch size="small" checked={form.lockerAccess} onChange={(e) => setForm({ ...form, lockerAccess: e.target.checked })} sx={{ '& .Mui-checked': { color: T.accentPurple }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: T.accentPurple } }} />} label={<Typography variant="body2" sx={{ color: T.textMain }}>Locker Access</Typography>} />
                        <FormControlLabel control={<Switch size="small" checked={form.spaAccess} onChange={(e) => setForm({ ...form, spaAccess: e.target.checked })} sx={{ '& .Mui-checked': { color: T.accentPurple }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: T.accentPurple } }} />} label={<Typography variant="body2" sx={{ color: T.textMain }}>Spa Access</Typography>} />
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <FormControlLabel control={<Switch size="small" checked={form.multiLocationAccess} onChange={(e) => setForm({ ...form, multiLocationAccess: e.target.checked })} sx={{ '& .Mui-checked': { color: T.accentPurple }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: T.accentPurple } }} />} label={<Typography variant="body2" sx={{ color: T.textMain }}>Multi-Location</Typography>} />
                        <FormControlLabel control={<Switch size="small" checked={form.isRecommended} onChange={(e) => setForm({ ...form, isRecommended: e.target.checked })} sx={{ '& .Mui-checked': { color: T.warning }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: T.warning } }} />} label={<Typography variant="body2" sx={{ color: T.textMain }}>Recommended</Typography>} />
                      </Box>
                      <Box sx={{ borderTop: `1px solid ${T.border}`, mt: 1, pt: 1 }}>
                         <FormControlLabel control={<Switch size="small" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} sx={{ '& .Mui-checked': { color: T.success }, '& .Mui-checked + .MuiSwitch-track': { bgcolor: T.success } }} />} label={<Typography variant="body2" sx={{ color: T.textMain }}>Plan is Active</Typography>} />
                      </Box>
                    </Box>
                  </Grid>

                  <Grid item xs={12}>
                    <TextField fullWidth multiline rows={3} label="Custom Features (one per line)" value={form.features} onChange={(e) => setForm({ ...form, features: e.target.value })} placeholder={"Gym access\nCardio zone\nPersonal training"} sx={darkInputStyle} />
                  </Grid>
               </Grid>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button onClick={() => setDialog(false)} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!form.name || !form.basePrice}
            sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}