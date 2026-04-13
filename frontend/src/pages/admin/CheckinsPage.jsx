import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  LinearProgress, Pagination,
} from '@mui/material';
import {
  Login, Logout, Fingerprint, CreditCard, QrCode, PersonAdd,
  AccessTime, People, TrendingUp,
} from '@mui/icons-material';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { checkinAPI, memberAPI } from '../../services/api';
import toast from 'react-hot-toast';

// ─── Design Tokens (Jobsly Dark Theme - Compact) ──────────────────────────────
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
};

// Reusable Styles
const cardStyle = {
  bgcolor: T.cardBg,
  border: `1px solid ${T.border}`,
  borderRadius: '12px',
  boxShadow: 'none',
};

const darkInputStyle = {
  '& .MuiOutlinedInput-root': { 
    borderRadius: '8px', 
    bgcolor: T.inputBg,
    color: T.textMain,
    fontSize: '0.85rem',
    '& fieldset': { borderColor: T.border },
    '&:hover fieldset': { borderColor: T.textMuted },
    '&.Mui-focused fieldset': { borderColor: T.accentPurple },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
};

const darkMenuProps = {
  PaperProps: {
    sx: {
      bgcolor: T.cardBg,
      border: `1px solid ${T.border}`,
      boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
      '& .MuiMenuItem-root': {
        color: T.textMain,
        fontSize: '0.85rem',
        '&:hover': { bgcolor: T.hoverBg },
        '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple },
        '&.Mui-selected:hover': { bgcolor: T.accentLight },
      }
    }
  }
};

const methodIcons = {
  rfid: <CreditCard sx={{ fontSize: 16 }} />,
  biometric: <Fingerprint sx={{ fontSize: 16 }} />,
  qr: <QrCode sx={{ fontSize: 16 }} />,
  manual: <PersonAdd sx={{ fontSize: 16 }} />,
  otp_fallback: <AccessTime sx={{ fontSize: 16 }} />,
};

export default function CheckinsPage() {
  const [checkins, setCheckins] = useState([]);
  const [active, setActive] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [manualDialog, setManualDialog] = useState(false);
  const [members, setMembers] = useState([]);
  const [selectedMember, setSelectedMember] = useState('');
  const [searchMember, setSearchMember] = useState('');
  const [stats, setStats] = useState({ today: 0, currentlyIn: 0, avgDuration: 0 });

  const fetchCheckins = async () => {
    try {
      setLoading(true);
      const { data } = await checkinAPI.list({ page, limit: 20 });
      setCheckins(data.data);
      setTotalPages(data.pagination?.totalPages || 1);
      setStats(prev => ({ ...prev, today: data.pagination?.total || data.data.length }));
    } catch {
      toast.error('Failed to load check-ins');
    } finally {
      setLoading(false);
    }
  };

  const fetchActive = async () => {
    try {
      const { data } = await checkinAPI.getActive();
      setActive(data.data || []);
      setStats(prev => ({ ...prev, currentlyIn: data.data?.length || 0 }));
    } catch {}
  };

  useEffect(() => { fetchCheckins(); fetchActive(); }, [page]);

  const handleManualCheckin = async () => {
    try {
      await checkinAPI.checkin({ memberId: selectedMember, method: 'manual' });
      toast.success('Check-in recorded');
      setManualDialog(false);
      setSelectedMember('');
      fetchCheckins();
      fetchActive();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Check-in failed');
    }
  };

  const handleCheckout = async (checkinId) => {
    try {
      await checkinAPI.checkout(checkinId);
      toast.success('Checked out');
      fetchCheckins();
      fetchActive();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Checkout failed');
    }
  };

  const openManualDialog = async () => {
    try {
      const { data } = await memberAPI.list({ limit: 200, status: 'active' });
      setMembers(data.data);
    } catch {}
    setManualDialog(true);
  };

  const hourlyData = Array.from({ length: 16 }, (_, i) => {
    const hour = i + 5;
    const count = checkins.filter(c => {
      const h = new Date(c.checkInTime).getHours();
      return h === hour;
    }).length;
    return { hour: `${hour}:00`, count };
  });

  return (
    <Box sx={{ pb: 5 }}>
      {/* Header Section */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>
            Facility Check-ins
          </Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mt: 0.25, fontSize: '0.8rem' }}>
            Today's attendance • {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </Typography>
        </Box>
        <Button 
          variant="contained" 
          startIcon={<Login fontSize="small" />} 
          onClick={openManualDialog}
          sx={{ 
            bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, 
            textTransform: 'none', borderRadius: '8px', px: 2.5, py: 0.75,
            fontSize: '0.85rem', boxShadow: 'none',
            '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } 
          }}
        >
          Manual Check-in
        </Button>
      </Box>

      {/* Stats Cards Row */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        {[
          { icon: <People sx={{ color: T.accentPurple, fontSize: 24 }} />, val: stats.today || checkins.length, label: "Today's Check-ins" },
          { icon: <Login sx={{ color: T.success, fontSize: 24 }} />, val: active.length, label: "Currently In Gym", valColor: T.success },
          { icon: <Fingerprint sx={{ color: T.info, fontSize: 24 }} />, val: checkins.filter(c => c.method === 'biometric' || c.method === 'rfid').length, label: "Automated" },
          { icon: <TrendingUp sx={{ color: T.warning, fontSize: 24 }} />, val: (() => {
              const completed = checkins.filter(c => c.checkOutTime);
              if (completed.length === 0) return '—';
              const avg = completed.reduce((s, c) => s + (new Date(c.checkOutTime) - new Date(c.checkInTime)), 0) / completed.length;
              return `${Math.round(avg / 60000)}m`;
            })(), label: "Avg Duration" }
        ].map((item, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <Box sx={{ p: 1, bgcolor: T.inputBg, borderRadius: '8px', mb: 1, display: 'flex', border: `1px solid ${T.border}` }}>
                  {item.icon}
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 700, color: item.valColor || T.textMain, mb: 0.5 }}>{item.val}</Typography>
                <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{item.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Active Members & Hourly Chart Row */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        
        {/* Currently Active Area */}
        {active.length > 0 && (
          <Grid item xs={12} md={active.length > 0 ? 12 : 0}>
            <Card sx={{ ...cardStyle, border: `1px solid rgba(16, 185, 129, 0.3)` }}>
              <CardContent sx={{ p: 2.5 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 2, color: T.success, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Currently In Facility ({active.length})
                </Typography>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                  {active.map((c) => (
                    <Chip key={c._id}
                      avatar={
                        <Avatar sx={{ bgcolor: '#252528', color: T.textMain, width: 26, height: 26, fontSize: '0.75rem', border: `1px solid ${T.border}` }}>
                          {c.memberId?.userId?.firstName?.[0]}
                        </Avatar>
                      }
                      label={`${c.memberId?.userId?.firstName || ''} ${c.memberId?.userId?.lastName || ''}`}
                      onDelete={() => handleCheckout(c._id)}
                      deleteIcon={<Logout sx={{ fontSize: 16 }} />}
                      sx={{
                        bgcolor: 'rgba(16, 185, 129, 0.1)', color: T.textMain, fontWeight: 600, fontSize: '0.8rem', height: 32,
                        border: `1px solid rgba(16, 185, 129, 0.2)`,
                        '& .MuiChip-deleteIcon': { color: T.textSub, '&:hover': { color: T.error } },
                      }}
                    />
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )}

        <Grid item xs={12}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Hourly Distribution
              </Typography>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={hourlyData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} vertical={false} />
                  <XAxis dataKey="hour" stroke={T.textMuted} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke={T.textMuted} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip cursor={{ fill: T.inputBg }} contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }} />
                  <Bar dataKey="count" fill={T.accentPurple} radius={[4, 4, 0, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Check-in Log Table */}
      <Card sx={cardStyle}>
        {loading && <LinearProgress sx={{ '& .MuiLinearProgress-bar': { bgcolor: T.accentPurple } }} />}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['Member', 'Member ID', 'Method', 'Check-in', 'Check-out', 'Duration', 'Status', 'Action'].map(head => (
                  <TableCell key={head} align={head === 'Action' ? 'right' : 'left'} sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${T.border}`, py: 1.5 }}>
                    {head}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {checkins.length === 0 && !loading ? (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6, color: T.textMuted, borderBottom: 'none' }}>
                    No check-ins recorded today.
                  </TableCell>
                </TableRow>
              ) : (
                checkins.map((c) => {
                  const name = c.memberId?.userId ? `${c.memberId.userId.firstName} ${c.memberId.userId.lastName}` : '—';
                  const duration = c.checkOutTime
                    ? `${Math.round((new Date(c.checkOutTime) - new Date(c.checkInTime)) / 60000)} min`
                    : '—';

                  return (
                    <TableRow key={c._id} sx={{
                      transition: 'background-color 0.2s',
                      '&:hover': { bgcolor: T.hoverBg },
                      bgcolor: !c.checkOutTime ? 'rgba(16, 185, 129, 0.03)' : 'transparent',
                    }}>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Avatar sx={{ width: 32, height: 32, fontSize: '0.75rem', bgcolor: '#252528', color: T.textMain, border: `1px solid ${T.border}`, fontWeight: 600 }}>
                            {c.memberId?.userId?.firstName?.[0]}
                          </Avatar>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{name}</Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: T.textSub }}>
                          {c.memberId?.memberId}
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Box sx={{ color: T.textSub, display: 'flex' }}>{methodIcons[c.method] || null}</Box>
                          <Typography variant="body2" sx={{ textTransform: 'capitalize', fontSize: '0.8rem', color: T.textMain }}>
                            {c.method?.replace(/_/g, ' ')}
                          </Typography>
                        </Box>
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}`, color: T.textMain, fontSize: '0.85rem' }}>
                        {new Date(c.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}`, color: T.textSub, fontSize: '0.85rem' }}>
                        {c.checkOutTime ? new Date(c.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}`, color: T.textMain, fontSize: '0.85rem', fontWeight: 600 }}>
                        {duration}
                      </TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Chip size="small" label={c.checkOutTime ? 'Completed' : 'In Gym'}
                          sx={{
                            fontWeight: 700, fontSize: '0.65rem', height: 22, textTransform: 'uppercase',
                            bgcolor: c.checkOutTime ? 'rgba(113, 113, 122, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                            color: c.checkOutTime ? T.textMuted : T.success,
                          }}
                        />
                      </TableCell>
                      <TableCell align="right" sx={{ borderBottom: `1px solid ${T.border}` }}>
                        {!c.checkOutTime && (
                          <Button size="small" variant="outlined" startIcon={<Logout sx={{ fontSize: 14 }} />}
                            onClick={() => handleCheckout(c._id)}
                            sx={{ fontSize: '0.7rem', py: 0.3, color: T.textMain, borderColor: T.border, textTransform: 'none', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
                            Checkout
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 2, borderTop: `1px solid ${T.border}` }}>
            <Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)}
              shape="rounded"
              sx={{ 
                '& .MuiPaginationItem-root': { color: T.textSub, fontWeight: 600, fontSize: '0.85rem' }, 
                '& .MuiPaginationItem-root:hover': { bgcolor: T.hoverBg }, 
                '& .Mui-selected': { bgcolor: T.accentLight + ' !important', color: T.accentPurple, border: `1px solid ${T.accentPurple}33` } 
              }} 
            />
          </Box>
        )}
      </Card>

      {/* Manual Check-in Dialog */}
      <Dialog open={manualDialog} onClose={() => setManualDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>Manual Check-in Override</DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <TextField fullWidth label="Search Member" value={searchMember}
            onChange={(e) => setSearchMember(e.target.value)} sx={{ ...darkInputStyle, mt: 1, mb: 2.5 }}
            placeholder="Type to filter by name..." 
          />
          <TextField select fullWidth label="Select Member" value={selectedMember}
            onChange={(e) => setSelectedMember(e.target.value)} required sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
            {members
              .filter(m => {
                if (!searchMember) return true;
                const name = `${m.userId?.firstName || ''} ${m.userId?.lastName || ''} ${m.memberId || ''}`.toLowerCase();
                return name.includes(searchMember.toLowerCase());
              })
              .map((m) => (
                <MenuItem key={m._id} value={m._id}>
                  {m.memberId} — {m.userId?.firstName} {m.userId?.lastName}
                </MenuItem>
              ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button onClick={() => setManualDialog(false)} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleManualCheckin} disabled={!selectedMember} sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            Confirm Check-in
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}