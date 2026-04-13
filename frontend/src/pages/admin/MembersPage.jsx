import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Button, Chip, TextField,
  InputAdornment, IconButton, Dialog, DialogTitle, DialogContent,
  DialogActions, Grid, MenuItem, Avatar, Pagination, Tooltip,
  Tabs, Tab, Divider, Select, FormControl, InputLabel,
} from '@mui/material';
import {
  Search, Visibility, PersonAdd, Download, FilterList,
  TrendingUp, People, PersonOff, Schedule, LocalOffer,
  Sort as SortIcon, Refresh, Male, Female, Bloodtype,
} from '@mui/icons-material';
import { memberAPI, subscriptionAPI, paymentAPI } from '../../services/api';
import toast from 'react-hot-toast';

// ─── Design Tokens ──────────────────────────────────────────────────────────
const T = {
  mainBg:         '#09090b',
  cardBg:         '#1c1c1e',
  border:         '#27272a',
  textMain:       '#ffffff',
  textSub:        '#a1a1aa',
  textMuted:      '#71717a',
  accent:   '#FFC107',
  accentLight:    'rgba(99, 102, 241, 0.1)',
  error:          '#ef4444',
  success:        '#10b981',
  warning:        '#f59e0b',
  info:           '#3b82f6',
  inputBg:        '#131315',
  hoverBg:        'rgba(255, 255, 255, 0.04)',
  skeletonBg:     'rgba(255, 255, 255, 0.06)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };

const statusConfig = {
  active: { label: 'Active', color: T.success, bg: 'rgba(16, 185, 129, 0.1)' },
  trial: { label: 'Trial', color: T.accentPurple, bg: T.accentLight },
  frozen: { label: 'Frozen', color: T.info, bg: 'rgba(59, 130, 246, 0.1)' },
  grace_period: { label: 'Grace Period', color: T.warning, bg: 'rgba(245, 158, 11, 0.1)' },
  expired: { label: 'Expired', color: T.error, bg: 'rgba(239, 68, 68, 0.1)' },
  cancelled: { label: 'Cancelled', color: T.textMuted, bg: 'rgba(113, 113, 122, 0.1)' },
};

const darkInputStyle = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem',
    '& fieldset': { borderColor: T.border },
    '&:hover fieldset': { borderColor: T.textMuted },
    '&.Mui-focused fieldset': { borderColor: T.accentPurple },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
  '& .MuiSvgIcon-root': { color: T.textMuted },
};

const darkMenuProps = {
  PaperProps: {
    sx: {
      bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      '& .MuiMenuItem-root': { color: T.textMain, fontSize: '0.85rem', '&:hover': { bgcolor: T.hoverBg }, '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple }, '&.Mui-selected:hover': { bgcolor: T.accentLight } },
    },
  },
};

const initialMember = {
  firstName: '', lastName: '', email: '', phone: '', planId: '', gender: '',
  dateOfBirth: '', bloodGroup: '', occupation: '',
  address: { street: '', city: 'Kakinada', state: 'Andhra Pradesh', pincode: '' },
  emergencyContact: { name: '', phone: '', relation: '' },
  height: '', weight: '', fitnessGoal: '', medicalNotes: '', allergies: '',
  source: '', preferredWorkoutTime: '', notes: '',
  paymentStatus: 'paid', paymentMethod: 'cash',
};

export default function MembersPage() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [addOpen, setAddOpen] = useState(false);
  const [addTab, setAddTab] = useState(0);
  const [plans, setPlans] = useState([]);
  const [stats, setStats] = useState(null);
  const [sortBy, setSortBy] = useState('-createdAt');
  const [newMember, setNewMember] = useState({ ...initialMember });

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, sort: sortBy };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await memberAPI.list(params);
      setMembers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load members');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const { data } = await memberAPI.getStats();
      setStats(data.data);
    } catch {}
  };

  useEffect(() => { fetchMembers(); }, [page, statusFilter, sortBy]);
  useEffect(() => {
    const timer = setTimeout(() => { if (search !== undefined) { setPage(1); fetchMembers(); } }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchStats();
    subscriptionAPI.getPlans().then(r => setPlans(r.data.data)).catch(() => {});
  }, []);

  const handleAddMember = async () => {
    try {
      const payload = {
        firstName: newMember.firstName,
        lastName: newMember.lastName,
        email: newMember.email,
        phone: newMember.phone,
        planId: newMember.planId || undefined,
        gender: newMember.gender || undefined,
        dateOfBirth: newMember.dateOfBirth || undefined,
        bloodGroup: newMember.bloodGroup || undefined,
        occupation: newMember.occupation || undefined,
        address: (newMember.address.street || newMember.address.pincode) ? newMember.address : undefined,
        emergencyContact: newMember.emergencyContact.name ? newMember.emergencyContact : undefined,
        height: newMember.height ? parseFloat(newMember.height) : undefined,
        weight: newMember.weight ? parseFloat(newMember.weight) : undefined,
        fitnessGoal: newMember.fitnessGoal || undefined,
        medicalNotes: newMember.medicalNotes || undefined,
        allergies: newMember.allergies || undefined,
        source: newMember.source || undefined,
        preferredWorkoutTime: newMember.preferredWorkoutTime || undefined,
        notes: newMember.notes || undefined,
      };
      const res = await memberAPI.create(payload);
      const createdMember = res.data.data;

      // Handle payment if plan is selected
      if (newMember.planId && createdMember) {
        const selectedPlan = plans.find(p => p._id === newMember.planId);
        if (selectedPlan) {
          try {
            await paymentAPI.create({
              memberId: createdMember._id,
              amount: selectedPlan.totalPrice,
              method: newMember.paymentMethod,
              type: 'subscription',
              planId: newMember.planId,
              status: newMember.paymentStatus === 'paid' ? 'completed' : 'pending',
              description: `Membership registration — ${selectedPlan.name}`,
            });
          } catch (payErr) {
            toast.error('Member created but payment recording failed');
          }
        }
      }
      toast.success(
        newMember.paymentStatus === 'paid'
          ? `Member created & payment recorded! Credentials sent to ${newMember.email}`
          : `Member created with pending payment! Credentials sent to ${newMember.email}`,
        { duration: 5000, icon: 'ðŸ“§' }
      );
      setAddOpen(false);
      setNewMember({ ...initialMember });
      setAddTab(0);
      fetchMembers();
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create member');
    }
  };

  const handleExportCSV = () => {
    if (members.length === 0) return;
    const headers = ['Member ID', 'Name', 'Email', 'Phone', 'Plan', 'Status', 'Visits', 'Joined', 'Expires'];
    const rows = members.map(m => {
      const u = m.userId || {};
      return [
        m.memberId, `${u.firstName} ${u.lastName}`, u.email, u.phone,
        m.currentPlan?.name || 'None', m.subscriptionStatus, m.totalVisits || 0,
        m.createdAt ? new Date(m.createdAt).toLocaleDateString('en-IN') : '',
        m.subscriptionEnd ? new Date(m.subscriptionEnd).toLocaleDateString('en-IN') : '',
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `members_${new Date().toISOString().split('T')[0]}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success('Members exported to CSV');
  };

  const updateNewMember = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setNewMember(prev => ({ ...prev, [parent]: { ...prev[parent], [child]: value } }));
    } else {
      setNewMember(prev => ({ ...prev, [field]: value }));
    }
  };

  const statCards = stats ? [
    { label: 'Total Members', value: stats.total, icon: <People sx={{ fontSize: 20 }} />, color: T.accentPurple },
    { label: 'Active', value: stats.active, icon: <TrendingUp sx={{ fontSize: 20 }} />, color: T.success },
    { label: 'Trial', value: stats.trial, icon: <Schedule sx={{ fontSize: 20 }} />, color: T.info },
    { label: 'Expired', value: stats.expired, icon: <PersonOff sx={{ fontSize: 20 }} />, color: T.error },
    { label: 'New This Month', value: stats.newThisMonth, icon: <PersonAdd sx={{ fontSize: 20 }} />, color: T.warning },
    { label: 'Expiring Soon', value: stats.expiringSoon, icon: <LocalOffer sx={{ fontSize: 20 }} />, color: '#FFAB00' },
  ] : [];

  return (
    <Box sx={{ pb: 5 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>Members Directory</Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mt: 0.25, fontSize: '0.8rem' }}>
            Manage gym memberships, profiles, and analytics
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Tooltip title="Export Members CSV">
            <Button variant="outlined" onClick={handleExportCSV}
              sx={{ borderColor: T.border, color: T.textSub, textTransform: 'none', fontWeight: 600, borderRadius: '8px', minWidth: 40, px: 1.5, '&:hover': { borderColor: T.textMuted, bgcolor: T.hoverBg } }}>
              <Download fontSize="small" />
            </Button>
          </Tooltip>
          <Tooltip title="Refresh">
            <Button variant="outlined" onClick={() => { fetchMembers(); fetchStats(); }}
              sx={{ borderColor: T.border, color: T.textSub, textTransform: 'none', fontWeight: 600, borderRadius: '8px', minWidth: 40, px: 1.5, '&:hover': { borderColor: T.textMuted, bgcolor: T.hoverBg } }}>
              <Refresh fontSize="small" />
            </Button>
          </Tooltip>
          <Button variant="contained" startIcon={<PersonAdd fontSize="small" />} onClick={() => setAddOpen(true)}
            sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, textTransform: 'none', borderRadius: '8px', px: 2.5, py: 0.75, fontSize: '0.85rem', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
            Add Member
          </Button>
        </Box>
      </Box>

      {/* Stats Cards */}
      {stats && (
        <Grid container spacing={2} sx={{ mb: 2.5 }}>
          {statCards.map((s) => (
            <Grid item xs={6} sm={4} md={2} key={s.label}>
              <Card sx={cardStyle}>
                <CardContent sx={{ p: 2, textAlign: 'center', '&:last-child': { pb: 2 } }}>
                  <Box sx={{ p: 0.75, bgcolor: `${s.color}15`, borderRadius: '8px', display: 'inline-flex', mb: 1 }}>
                    <Box sx={{ color: s.color }}>{s.icon}</Box>
                  </Box>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain }}>{s.value}</Typography>
                  <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 600 }}>{s.label}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Filters Card */}
      <Card sx={{ ...cardStyle, mb: 2.5 }}>
        <CardContent sx={{ p: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            size="small" placeholder="Search by name, email, phone..."
            value={search} onChange={(e) => setSearch(e.target.value)}
            sx={{ ...darkInputStyle, minWidth: { xs: '100%', sm: 280 } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> }}
          />
          <TextField select size="small" value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            sx={{ ...darkInputStyle, minWidth: { xs: '100%', sm: 160 } }} label="Status"
            SelectProps={{ MenuProps: darkMenuProps }}>
            <MenuItem value="">All Statuses</MenuItem>
            {Object.entries(statusConfig).map(([key, cfg]) => (
              <MenuItem key={key} value={key}>{cfg.label}</MenuItem>
            ))}
          </TextField>
          <TextField select size="small" value={sortBy}
            onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
            sx={{ ...darkInputStyle, minWidth: { xs: '100%', sm: 180 } }} label="Sort By"
            SelectProps={{ MenuProps: darkMenuProps }}>
            <MenuItem value="-createdAt">Newest First</MenuItem>
            <MenuItem value="createdAt">Oldest First</MenuItem>
            <MenuItem value="-totalVisits">Most Visits</MenuItem>
            <MenuItem value="-subscriptionEnd">Expiry (Latest)</MenuItem>
            <MenuItem value="subscriptionEnd">Expiry (Soonest)</MenuItem>
          </TextField>
          <Typography variant="body2" sx={{ color: T.textMuted, ml: { sm: 'auto' }, fontWeight: 600, fontSize: '0.8rem' }}>
            {pagination.total || 0} members total
          </Typography>
        </CardContent>
      </Card>

      {/* Members Table */}
      <Card sx={cardStyle}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: 'transparent' }}>
                {['Member', 'ID', 'Plan', 'Status', 'Visits', 'Joined', 'Expires', 'Actions'].map((head) => (
                  <TableCell key={head} align={head === 'Actions' ? 'right' : 'left'} sx={{
                    color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5,
                    borderBottom: `1px solid ${T.border}`, py: 1.5,
                  }}>{head}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 8 }).map((_, j) => (
                      <TableCell key={j} sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Box sx={{ height: 20, bgcolor: T.skeletonBg, borderRadius: 1 }} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : members.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6, color: T.textMuted, borderBottom: 'none' }}>
                    No members found matching your criteria.
                  </TableCell>
                </TableRow>
              ) : (
                members.map((member) => {
                  const user = member.userId || {};
                  const plan = member.currentPlan;
                  const status = statusConfig[member.subscriptionStatus] || statusConfig.expired;
                  return (
                    <TableRow key={member._id}
                      sx={{ cursor: 'pointer', transition: 'background-color 0.2s', '&:hover': { bgcolor: T.hoverBg } }}
                      onClick={() => navigate(`/admin/members/${member._id}`)}>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 36, height: 36, bgcolor: '#252528', color: T.textMain, fontWeight: 600, fontSize: '0.8rem', border: `1px solid ${T.border}` }}>
                            {user.firstName?.[0]}{user.lastName?.[0]}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{user.firstName} {user.lastName}</Typography>
                            <Typography variant="caption" sx={{ color: T.textSub }}>{user.email}</Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontWeight: 500, color: T.textMuted, fontSize: '0.8rem', fontFamily: 'monospace' }}>{member.memberId}</Typography>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.8rem' }}>{plan?.name || 'No Plan'}</Typography>
                        {plan && <Typography variant="caption" sx={{ color: T.textMuted }}>₹{plan.totalPrice?.toLocaleString('en-IN')} / {plan.durationType}</Typography>}
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Chip label={status.label} size="small" sx={{ bgcolor: status.bg, color: status.color, fontWeight: 700, fontSize: '0.7rem', borderRadius: '6px', height: '22px' }} />
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{member.totalVisits || 0}</Typography>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', color: T.textSub, fontWeight: 500 }}>
                          {member.createdAt ? new Date(member.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontSize: '0.8rem', color: T.textSub, fontWeight: 500 }}>
                          {member.subscriptionEnd ? new Date(member.subscriptionEnd).toLocaleDateString('en-IN') : '—'}
                        </Typography>
                      </TableCell>
                      <TableCell align="right" sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Tooltip title="View Details" placement="top">
                          <IconButton size="small"
                            sx={{ color: T.textSub, bgcolor: T.inputBg, border: `1px solid ${T.border}`, '&:hover': { bgcolor: T.hoverBg, color: T.textMain } }}
                            onClick={(e) => { e.stopPropagation(); navigate(`/admin/members/${member._id}`); }}>
                            <Visibility fontSize="small" sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {pagination.pages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2, borderTop: `1px solid ${T.border}` }}>
            <Pagination count={pagination.pages} page={page} onChange={(_, p) => setPage(p)} shape="rounded"
              sx={{
                '& .MuiPaginationItem-root': { color: T.textSub, fontWeight: 600, fontSize: '0.85rem' },
                '& .MuiPaginationItem-root:hover': { bgcolor: T.hoverBg },
                '& .Mui-selected': { bgcolor: T.accentLight + ' !important', color: T.accentPurple, border: `1px solid ${T.accentPurple}33` },
              }}
            />
          </Box>
        )}
      </Card>

      {/* ──────────────── Add Member Dialog (Enhanced - Multi-Tab) ──────────────── */}
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="md" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, backgroundImage: 'none', borderRadius: '12px', border: `1px solid ${T.border}`, boxShadow: '0 20px 40px rgba(0,0,0,0.6)' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, pb: 2, fontSize: '1.1rem' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ p: 0.75, bgcolor: T.inputBg, border: `1px solid ${T.border}`, borderRadius: '8px', display: 'flex' }}>
              <PersonAdd sx={{ color: T.textMain, fontSize: 18 }} />
            </Box>
            Add New Member
          </Box>
        </DialogTitle>
        
        <Tabs value={addTab} onChange={(_, v) => setAddTab(v)}
          sx={{
            borderBottom: `1px solid ${T.border}`, px: 3,
            '& .MuiTab-root': { color: T.textSub, textTransform: 'none', fontWeight: 600, fontSize: '0.82rem', minHeight: 44 },
            '& .Mui-selected': { color: T.accentPurple },
            '& .MuiTabs-indicator': { backgroundColor: T.accentPurple },
          }}>
          <Tab label="Basic Info" />
          <Tab label="Address & Emergency" />
          <Tab label="Health & Fitness" />
          <Tab label="Membership" />
          <Tab label="Payment" />
        </Tabs>

        <DialogContent sx={{ pt: 3, minHeight: 320 }}>
          {addTab === 0 && (
            <Box>
              <Box sx={{ mb: 3, p: 1.5, borderRadius: '8px', bgcolor: T.accentLight, border: `1px solid ${T.accentPurple}33` }}>
                <Typography variant="body2" sx={{ color: T.accentPurple, fontSize: '0.8rem', fontWeight: 600 }}>
                  A welcome email with login credentials will be automatically sent to the member&apos;s email address.
                </Typography>
              </Box>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="First Name *" value={newMember.firstName}
                    onChange={(e) => updateNewMember('firstName', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Last Name *" value={newMember.lastName}
                    onChange={(e) => updateNewMember('lastName', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth label="Email Address *" type="email" value={newMember.email}
                    onChange={(e) => updateNewMember('email', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Phone Number *" value={newMember.phone}
                    onChange={(e) => updateNewMember('phone', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth label="Gender" value={newMember.gender}
                    onChange={(e) => updateNewMember('gender', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                    <MenuItem value="">—</MenuItem>
                    <MenuItem value="Male">Male</MenuItem>
                    <MenuItem value="Female">Female</MenuItem>
                    <MenuItem value="Other">Other</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Date of Birth" type="date" InputLabelProps={{ shrink: true }}
                    value={newMember.dateOfBirth} onChange={(e) => updateNewMember('dateOfBirth', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth label="Blood Group" value={newMember.bloodGroup}
                    onChange={(e) => updateNewMember('bloodGroup', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                    <MenuItem value="">—</MenuItem>
                    {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map(bg => <MenuItem key={bg} value={bg}>{bg}</MenuItem>)}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField fullWidth label="Occupation" value={newMember.occupation}
                    onChange={(e) => updateNewMember('occupation', e.target.value)} sx={darkInputStyle} />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField select fullWidth label="How did they find us?" value={newMember.source}
                    onChange={(e) => updateNewMember('source', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                    <MenuItem value="">—</MenuItem>
                    <MenuItem value="walk_in">Walk-In</MenuItem>
                    <MenuItem value="referral">Referral</MenuItem>
                    <MenuItem value="social_media">Social Media</MenuItem>
                    <MenuItem value="website">Website</MenuItem>
                    <MenuItem value="advertisement">Advertisement</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </TextField>
                </Grid>
              </Grid>
            </Box>
          )}

          {addTab === 1 && (
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, mb: 1, display: 'block' }}>
                  Residential Address
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Street Address" value={newMember.address.street}
                  onChange={(e) => updateNewMember('address.street', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="City" value={newMember.address.city}
                  onChange={(e) => updateNewMember('address.city', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="State" value={newMember.address.state}
                  onChange={(e) => updateNewMember('address.state', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Pincode" value={newMember.address.pincode}
                  onChange={(e) => updateNewMember('address.pincode', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12}><Divider sx={{ borderColor: T.border, my: 1 }} /></Grid>
              <Grid item xs={12}>
                <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, mb: 1, display: 'block' }}>
                  Emergency Contact
                </Typography>
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Contact Name" value={newMember.emergencyContact.name}
                  onChange={(e) => updateNewMember('emergencyContact.name', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Contact Phone" value={newMember.emergencyContact.phone}
                  onChange={(e) => updateNewMember('emergencyContact.phone', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField select fullWidth label="Relation" value={newMember.emergencyContact.relation}
                  onChange={(e) => updateNewMember('emergencyContact.relation', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                  <MenuItem value="">—</MenuItem>
                  {['Parent', 'Spouse', 'Sibling', 'Friend', 'Guardian', 'Other'].map(r => <MenuItem key={r} value={r}>{r}</MenuItem>)}
                </TextField>
              </Grid>
            </Grid>
          )}

          {addTab === 2 && (
            <Grid container spacing={2.5}>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Height (cm)" type="number" value={newMember.height}
                  onChange={(e) => updateNewMember('height', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth label="Weight (kg)" type="number" value={newMember.weight}
                  onChange={(e) => updateNewMember('weight', e.target.value)} sx={darkInputStyle} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ p: 2, bgcolor: T.inputBg, border: `1px solid ${T.border}`, borderRadius: '8px', textAlign: 'center' }}>
                  <Typography variant="caption" sx={{ color: T.textMuted, display: 'block' }}>Estimated BMI</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain }}>
                    {newMember.height && newMember.weight
                      ? (parseFloat(newMember.weight) / ((parseFloat(newMember.height) / 100) ** 2)).toFixed(1)
                      : '—'}
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Fitness Goal" value={newMember.fitnessGoal}
                  onChange={(e) => updateNewMember('fitnessGoal', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                  <MenuItem value="">—</MenuItem>
                  <MenuItem value="weight_loss">Weight Loss</MenuItem>
                  <MenuItem value="muscle_gain">Muscle Gain</MenuItem>
                  <MenuItem value="endurance">Endurance</MenuItem>
                  <MenuItem value="flexibility">Flexibility</MenuItem>
                  <MenuItem value="general">General Fitness</MenuItem>
                  <MenuItem value="rehabilitation">Rehabilitation</MenuItem>
                  <MenuItem value="sports_training">Sports Training</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField select fullWidth label="Preferred Workout Time" value={newMember.preferredWorkoutTime}
                  onChange={(e) => updateNewMember('preferredWorkoutTime', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                  <MenuItem value="">—</MenuItem>
                  <MenuItem value="morning">Morning (6AM-10AM)</MenuItem>
                  <MenuItem value="afternoon">Afternoon (10AM-3PM)</MenuItem>
                  <MenuItem value="evening">Evening (3PM-7PM)</MenuItem>
                  <MenuItem value="night">Night (7PM-10PM)</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Medical Notes" multiline rows={2} value={newMember.medicalNotes}
                  onChange={(e) => updateNewMember('medicalNotes', e.target.value)} sx={darkInputStyle}
                  placeholder="Any medical conditions, medications, or health concerns..." />
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Known Allergies" value={newMember.allergies}
                  onChange={(e) => updateNewMember('allergies', e.target.value)} sx={darkInputStyle}
                  placeholder="e.g., dust, pollen, latex..." />
              </Grid>
            </Grid>
          )}

          {addTab === 3 && (
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField select fullWidth label="Membership Plan" value={newMember.planId}
                  onChange={(e) => updateNewMember('planId', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                  <MenuItem value="">No Plan (7-day Trial)</MenuItem>
                  {plans.map((plan) => (
                    <MenuItem key={plan._id} value={plan._id}>
                      {plan.name} — ₹{plan.totalPrice?.toLocaleString('en-IN')} / {plan.durationType}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <TextField fullWidth label="Admin Notes" multiline rows={3} value={newMember.notes}
                  onChange={(e) => updateNewMember('notes', e.target.value)} sx={darkInputStyle}
                  placeholder="Internal notes about this member (not visible to the member)..." />
              </Grid>
              {newMember.planId && (
                <Grid item xs={12}>
                  <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px' }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
                        Selected Plan Summary
                      </Typography>
                      {(() => {
                        const selected = plans.find(p => p._id === newMember.planId);
                        if (!selected) return null;
                        return (
                          <>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Plan</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selected.name}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Tier</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, textTransform: 'capitalize' }}>{selected.tier}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Duration</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selected.duration} days</Typography>
                            </Box>
                            <Divider sx={{ borderColor: T.border, my: 1 }} />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain }}>Total</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: T.success }}>₹{selected.totalPrice?.toLocaleString('en-IN')}</Typography>
                            </Box>
                          </>
                        );
                      })()}
                    </CardContent>
                  </Card>
                </Grid>
              )}
            </Grid>
          )}
          {addTab === 4 && (
            <Grid container spacing={2.5}>
              {!newMember.planId ? (
                <Grid item xs={12}>
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <Typography variant="body1" sx={{ color: T.textMuted, mb: 1 }}>
                      No plan selected. Go back to Membership tab to select a plan first.
                    </Typography>
                    <Button onClick={() => setAddTab(3)} sx={{ color: T.accentPurple, textTransform: 'none', fontWeight: 600 }}>
                      Go to Membership Tab
                    </Button>
                  </Box>
                </Grid>
              ) : (
                <>
                  <Grid item xs={12}>
                    {(() => {
                      const selected = plans.find(p => p._id === newMember.planId);
                      if (!selected) return null;
                      return (
                        <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px' }}>
                          <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                            <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>
                              Plan Summary
                            </Typography>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ color: T.textSub }}>Plan</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selected.name}</Typography>
                            </Box>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                              <Typography variant="body2" sx={{ color: T.textSub }}>Duration</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selected.duration} days ({selected.durationType})</Typography>
                            </Box>
                            <Divider sx={{ borderColor: T.border, my: 1 }} />
                            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain }}>Amount Due</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700, color: T.success }}>₹{selected.totalPrice?.toLocaleString('en-IN')}</Typography>
                            </Box>
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </Grid>
                  <Grid item xs={12}>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1.5 }}>
                      Payment Status
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 2 }}>
                      {[
                        { value: 'paid', label: 'Paid', icon: '✓', color: T.success, desc: 'Payment received now' },
                        { value: 'pending', label: 'Pending', icon: 'â³', color: T.warning, desc: 'Will pay later' },
                      ].map(opt => (
                        <Card key={opt.value} onClick={() => updateNewMember('paymentStatus', opt.value)}
                          sx={{
                            flex: 1, cursor: 'pointer',
                            bgcolor: newMember.paymentStatus === opt.value ? `${opt.color}15` : T.inputBg,
                            border: `2px solid ${newMember.paymentStatus === opt.value ? opt.color : T.border}`,
                            borderRadius: '10px', boxShadow: 'none', transition: 'all 0.2s',
                            '&:hover': { borderColor: opt.color },
                          }}>
                          <CardContent sx={{ p: 2, textAlign: 'center', '&:last-child': { pb: 2 } }}>
                            <Typography variant="h5" sx={{ mb: 0.5 }}>{opt.icon}</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: newMember.paymentStatus === opt.value ? opt.color : T.textMain }}>
                              {opt.label}
                            </Typography>
                            <Typography variant="caption" sx={{ color: T.textMuted }}>{opt.desc}</Typography>
                          </CardContent>
                        </Card>
                      ))}
                    </Box>
                  </Grid>
                  {newMember.paymentStatus === 'paid' && (
                    <Grid item xs={12}>
                      <TextField select fullWidth label="Payment Method" value={newMember.paymentMethod}
                        onChange={(e) => updateNewMember('paymentMethod', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                        {['cash', 'upi', 'card', 'net_banking', 'razorpay'].map(m => (
                          <MenuItem key={m} value={m}>{m.toUpperCase().replace(/_/g, ' ')}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  )}
                  <Grid item xs={12}>
                    <Box sx={{
                      p: 2, borderRadius: '8px',
                      bgcolor: newMember.paymentStatus === 'paid' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(245, 158, 11, 0.08)',
                      border: `1px solid ${newMember.paymentStatus === 'paid' ? T.success : T.warning}33`,
                    }}>
                      <Typography variant="body2" sx={{ color: newMember.paymentStatus === 'paid' ? T.success : T.warning, fontWeight: 600, fontSize: '0.85rem' }}>
                        {newMember.paymentStatus === 'paid'
                          ? `₹${plans.find(p => p._id === newMember.planId)?.totalPrice?.toLocaleString('en-IN')} will be recorded as PAID via ${newMember.paymentMethod.toUpperCase().replace(/_/g, ' ')}`
                          : `₹${plans.find(p => p._id === newMember.planId)?.totalPrice?.toLocaleString('en-IN')} will be marked as PENDING payment`
                        }
                      </Typography>
                    </Box>
                  </Grid>
                </>
              )}
            </Grid>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 3, pt: 1.5, borderTop: `1px solid ${T.border}`, justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', gap: 1 }}>
            {addTab > 0 && (
              <Button onClick={() => setAddTab(addTab - 1)} sx={{ color: T.textSub, fontWeight: 600, textTransform: 'none' }}>Back</Button>
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button onClick={() => setAddOpen(false)} sx={{ color: T.textSub, fontWeight: 600, textTransform: 'none' }}>Cancel</Button>
            {addTab < 4 ? (
              <Button variant="contained" onClick={() => setAddTab(addTab + 1)}
                sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, borderRadius: '8px', textTransform: 'none', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
                Next
              </Button>
            ) : (
              <Button variant="contained" onClick={handleAddMember} startIcon={<PersonAdd fontSize="small" />}
                disabled={!newMember.firstName || !newMember.lastName || !newMember.email || !newMember.phone}
                sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, borderRadius: '8px', textTransform: 'none', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' }, '&.Mui-disabled': { bgcolor: T.inputBg, color: T.textMuted, border: `1px solid ${T.border}` } }}>
                Create & Send Credentials
              </Button>
            )}
          </Box>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
