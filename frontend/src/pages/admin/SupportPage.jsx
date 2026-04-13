import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Stack, Chip, TextField,
  Button, Select, MenuItem, FormControl, InputLabel, IconButton,
  CircularProgress, Divider, Dialog, DialogTitle, DialogContent,
  DialogActions, Grid, Badge, Collapse,
} from '@mui/material';
import {
  SupportAgent, ExpandMore, ExpandLess, Send, AccessTime,
  Person, Email, FilterList, Close, CheckCircle,
  ErrorOutline, HourglassTop,
} from '@mui/icons-material';
import { supportAPI } from '../../services/api';
import toast from 'react-hot-toast';

const T = {
  mainBg:    '#09090b',
  cardBg:    '#1a1a1d',
  border:    '#27272a',
  accent:    '#FFC107',
  accentBg:  'rgba(255,193,7,0.08)',
  textMain:  '#ffffff',
  textSub:   '#a1a1aa',
  textMuted: '#71717a',
  success:   '#10b981',
  error:     '#ef4444',
  warning:   '#f59e0b',
  info:      '#3b82f6',
};

const statusConfig = {
  open:        { color: T.accent,  icon: <ErrorOutline sx={{ fontSize: 16 }} />, label: 'Open' },
  in_progress: { color: T.info,    icon: <HourglassTop sx={{ fontSize: 16 }} />, label: 'In Progress' },
  resolved:    { color: T.success, icon: <CheckCircle sx={{ fontSize: 16 }} />,  label: 'Resolved' },
  closed:      { color: T.textMuted, icon: <Close sx={{ fontSize: 16 }} />,      label: 'Closed' },
};
const categoryLabels = { billing: 'Billing', equipment: 'Equipment', trainer: 'Trainer', membership: 'Membership', facility: 'Facility', other: 'Other' };
const priorityColors = { low: T.textMuted, medium: T.warning, high: T.error };

const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#111113', color: '#fff', fontSize: '0.82rem', borderRadius: '8px',
    '& fieldset': { borderColor: T.border },
    '&:hover fieldset': { borderColor: '#444' },
    '&.Mui-focused fieldset': { borderColor: T.accent },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.82rem', '&.Mui-focused': { color: T.accent } },
  '& .MuiSelect-select': { color: '#fff' },
};

export default function SupportPage() {
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState({ open: 0, inProgress: 0, resolved: 0, closed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: '', category: '' });
  const [replyDialog, setReplyDialog] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState('');
  const [replying, setReplying] = useState(false);
  const [expandedId, setExpandedId] = useState(null);

  const fetchData = async () => {
    try {
      const [ticketsRes, statsRes] = await Promise.all([
        supportAPI.getAll(filter),
        supportAPI.getStats(),
      ]);
      setTickets(ticketsRes.data.data || []);
      setStats(statsRes.data.data || stats);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [filter]);

  const handleReply = async () => {
    if (!replyText.trim() && !replyStatus) return;
    setReplying(true);
    try {
      const update = {};
      if (replyText.trim()) update.adminReply = replyText.trim();
      if (replyStatus) update.status = replyStatus;
      await supportAPI.update(replyDialog._id, update);
      toast.success('Ticket updated!', { style: { background: '#1a1a1d', color: '#fff', border: '1px solid #FFC107' } });
      setReplyDialog(null);
      setReplyText('');
      setReplyStatus('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update ticket');
    } finally {
      setReplying(false);
    }
  };

  const statCards = [
    { label: 'Open', value: stats.open, color: T.accent, icon: <ErrorOutline sx={{ fontSize: 20, color: T.accent }} /> },
    { label: 'In Progress', value: stats.inProgress, color: T.info, icon: <HourglassTop sx={{ fontSize: 20, color: T.info }} /> },
    { label: 'Resolved', value: stats.resolved, color: T.success, icon: <CheckCircle sx={{ fontSize: 20, color: T.success }} /> },
    { label: 'Total', value: stats.total, color: T.textSub, icon: <SupportAgent sx={{ fontSize: 20, color: T.textSub }} /> },
  ];

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain }}>Support Tickets</Typography>
        <Typography variant="body2" sx={{ color: T.textSub, mt: 0.5 }}>Manage client help requests and issues</Typography>
      </Box>

      {/* Stats */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {statCards.map((s, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Card sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 3 }}>
              <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  {s.icon}
                  <Typography variant="h5" sx={{ fontWeight: 700, color: s.color }}>{s.value}</Typography>
                </Box>
                <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{s.label}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Filters */}
      <Card sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 3, mb: 3 }}>
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <FilterList sx={{ color: T.textMuted, fontSize: 18 }} />
            <FormControl size="small" sx={{ minWidth: 130, ...inputSx }}>
              <InputLabel>Status</InputLabel>
              <Select value={filter.status} label="Status" onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="open">Open</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
                <MenuItem value="resolved">Resolved</MenuItem>
                <MenuItem value="closed">Closed</MenuItem>
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 130, ...inputSx }}>
              <InputLabel>Category</InputLabel>
              <Select value={filter.category} label="Category" onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
                <MenuItem value="">All</MenuItem>
                <MenuItem value="billing">Billing</MenuItem>
                <MenuItem value="equipment">Equipment</MenuItem>
                <MenuItem value="trainer">Trainer</MenuItem>
                <MenuItem value="membership">Membership</MenuItem>
                <MenuItem value="facility">Facility</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </Select>
            </FormControl>
            {(filter.status || filter.category) && (
              <Button size="small" onClick={() => setFilter({ status: '', category: '' })} sx={{ color: T.accent, fontSize: '0.75rem' }}>
                Clear Filters
              </Button>
            )}
          </Stack>
        </CardContent>
      </Card>

      {/* Tickets */}
      {loading ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress size={32} sx={{ color: T.accent }} />
        </Box>
      ) : tickets.length === 0 ? (
        <Card sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 3 }}>
          <CardContent sx={{ textAlign: 'center', py: 6 }}>
            <SupportAgent sx={{ fontSize: 48, color: T.textMuted, mb: 2 }} />
            <Typography variant="h6" sx={{ color: T.textSub, fontWeight: 600 }}>No tickets found</Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {tickets.map((ticket) => {
            const sc = statusConfig[ticket.status] || statusConfig.open;
            const isExpanded = expandedId === ticket._id;
            return (
              <Card key={ticket._id} sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 3, overflow: 'hidden' }}>
                <CardContent sx={{ p: 0 }}>
                  <Box
                    onClick={() => setExpandedId(isExpanded ? null : ticket._id)}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 2, cursor: 'pointer',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                    }}
                  >
                    <Box sx={{ width: 4, height: 40, borderRadius: 2, bgcolor: sc.color, flexShrink: 0 }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.88rem' }} noWrap>{ticket.subject}</Typography>
                        <Chip label={ticket.ticketNumber} size="small" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: T.accentBg, color: T.accent }} />
                        <Chip label={ticket.priority} size="small"
                          sx={{ height: 18, fontSize: '0.55rem', fontWeight: 700, textTransform: 'uppercase',
                            bgcolor: `${priorityColors[ticket.priority]}15`, color: priorityColors[ticket.priority],
                            border: `1px solid ${priorityColors[ticket.priority]}30 ` }} />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Typography variant="caption" sx={{ color: T.textMuted }}>
                          <Person sx={{ fontSize: 12, mr: 0.3, verticalAlign: 'text-bottom' }} />
                          {ticket.userId?.firstName} {ticket.userId?.lastName}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.textMuted }}>
                          <Email sx={{ fontSize: 12, mr: 0.3, verticalAlign: 'text-bottom' }} />
                          {ticket.userId?.email}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.textMuted }}>
                          <AccessTime sx={{ fontSize: 12, mr: 0.3, verticalAlign: 'text-bottom' }} />
                          {new Date(ticket.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Typography>
                        <Chip label={categoryLabels[ticket.category]} size="small" sx={{ height: 18, fontSize: '0.55rem', bgcolor: 'rgba(255,255,255,0.05)', color: T.textSub }} />
                      </Box>
                    </Box>
                    <Chip icon={sc.icon} label={sc.label} size="small"
                      sx={{ fontWeight: 700, fontSize: '0.65rem', bgcolor: `${sc.color}15`, color: sc.color, border: `1px solid ${sc.color}30`, '& .MuiChip-icon': { color: sc.color } }} />
                    <IconButton size="small" sx={{ color: T.textMuted }}>
                      {isExpanded ? <ExpandLess sx={{ fontSize: 18 }} /> : <ExpandMore sx={{ fontSize: 18 }} />}
                    </IconButton>
                  </Box>

                  <Collapse in={isExpanded}>
                    <Divider sx={{ borderColor: T.border }} />
                    <Box sx={{ px: 2.5, py: 2 }}>
                      <Typography variant="body2" sx={{ color: T.textSub, mb: 2, lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                        {ticket.description}
                      </Typography>
                      {ticket.adminReply && (
                        <Box sx={{ bgcolor: 'rgba(255,193,7,0.05)', border: `1px solid ${T.accent}20`, borderRadius: 2, p: 2, mb: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Person sx={{ fontSize: 14, color: T.accent }} />
                            <Typography variant="caption" sx={{ fontWeight: 700, color: T.accent }}>
                              Your Reply {ticket.repliedBy ? `(${ticket.repliedBy.firstName})` : ''}
                            </Typography>
                          </Box>
                          <Typography variant="body2" sx={{ color: T.textSub, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{ticket.adminReply}</Typography>
                        </Box>
                      )}
                      <Button
                        size="small" variant="outlined"
                        startIcon={<Send sx={{ fontSize: 14 }} />}
                        onClick={(e) => { e.stopPropagation(); setReplyDialog(ticket); setReplyText(ticket.adminReply || ''); setReplyStatus(ticket.status); }}
                        sx={{ color: T.accent, borderColor: `${T.accent}40`, fontSize: '0.75rem', fontWeight: 700, borderRadius: '8px',
                          '&:hover': { borderColor: T.accent, bgcolor: T.accentBg } }}
                      >
                        {ticket.adminReply ? 'Update Reply' : 'Reply'}
                      </Button>
                    </Box>
                  </Collapse>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}

      {/* Reply Dialog */}
      <Dialog open={!!replyDialog} onClose={() => setReplyDialog(null)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 3 } }}>
        <DialogTitle sx={{ color: T.textMain, fontWeight: 700, pb: 1 }}>
          Reply to Ticket
          <Typography variant="caption" sx={{ display: 'block', color: T.accent, fontWeight: 600 }}>
            {replyDialog?.ticketNumber} — {replyDialog?.subject}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ mt: 1 }}>
            <FormControl fullWidth size="small" sx={inputSx}>
              <InputLabel>Update Status</InputLabel>
              <Select value={replyStatus} label="Update Status" onChange={(e) => setReplyStatus(e.target.value)}>
                <MenuItem value="open">Open</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
                <MenuItem value="resolved">Resolved</MenuItem>
                <MenuItem value="closed">Closed</MenuItem>
              </Select>
            </FormControl>
            <TextField
              fullWidth multiline rows={4} label="Admin Reply"
              value={replyText} onChange={(e) => setReplyText(e.target.value)}
              placeholder="Type your reply to the client..." sx={inputSx}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setReplyDialog(null)} sx={{ color: T.textMuted }}>Cancel</Button>
          <Button onClick={handleReply} disabled={replying} variant="contained"
            sx={{ bgcolor: T.accent, color: '#000', fontWeight: 700, borderRadius: '8px', '&:hover': { bgcolor: '#FFD54F' } }}>
            {replying ? <CircularProgress size={16} sx={{ color: '#000' }} /> : 'Send Reply'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
