import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, TextField, Button, Stack,
  Chip, Select, MenuItem, FormControl, InputLabel, Alert,
  CircularProgress, Divider, IconButton, Collapse, Grid, Tabs, Tab,
} from '@mui/material';
import {
  Send, HelpOutline, ExpandMore, ExpandLess, AccessTime,
  CheckCircle, Person, ReportProblem, QuestionAnswer,
  Schedule, SupportAgent, Phone, Email, LocationOn,
} from '@mui/icons-material';
import { supportAPI } from '../../services/api';
import toast from 'react-hot-toast';

const T = {
  mainBg:       '#09090b',
  cardBg:       '#1c1c1e',
  border:       '#27272a',
  accent:       '#FFC107',
  accentBg:     'rgba(255,193,7,0.08)',
  accentGreen:  '#10b981',
  accentBlue:   '#3b82f6',
  accentPurple: '#8b5cf6',
  textMain:     '#ffffff',
  textSub:      '#a1a1aa',
  textMuted:    '#71717a',
  success:      '#10b981',
  error:        '#ef4444',
  warning:      '#f59e0b',
  iconBg:       '#252528',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '14px', boxShadow: 'none' };

const statusColors = {
  open: T.accent,
  in_progress: T.accentBlue,
  resolved: T.success,
  closed: T.textMuted,
};
const statusLabels = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved', closed: 'Closed' };
const categoryLabels = { billing: 'Billing', equipment: 'Equipment', trainer: 'Trainer', membership: 'Membership', facility: 'Facility', other: 'Other' };

const inputSx = {
  '& .MuiOutlinedInput-root': {
    bgcolor: '#111113', color: '#fff', fontSize: '0.85rem', borderRadius: '8px',
    '& fieldset': { borderColor: T.border },
    '&:hover fieldset': { borderColor: '#444' },
    '&.Mui-focused fieldset': { borderColor: T.accent },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, '&.Mui-focused': { color: T.accent } },
  '& .MuiSelect-select': { color: '#fff' },
};

// ─── FAQ Data ────────────────────────────────────────────────────────────────
const faqs = [
  { q: 'How do I change my plan?', a: 'Go to Profile > Subscription Details > Change Plan. You can upgrade or downgrade, and the new plan will queue for next cycle.' },
  { q: 'How do I freeze or pause my membership?', a: 'Contact the front desk or raise a support ticket under "Membership" category to request a freeze. Freeze duration depends on your plan.' },
  { q: 'What are the gym timings?', a: 'The gym is open Monday–Saturday: 5:00 AM to 10:00 PM, and Sunday: 6:00 AM to 8:00 PM.' },
  { q: 'How do I update my personal details?', a: 'Go to Profile page and click the edit icon on any field to update your details. Changes are saved instantly.' },
  { q: 'I forgot my access credentials, what do I do?', a: 'Contact the front desk or raise a support ticket under "Membership" category and we\'ll help reset your access.' },
  { q: 'How does GST work on payments?', a: 'All plan prices include 18% GST (9% CGST + 9% SGST). GST breakdown is shown in your payment invoices.' },
];

export default function ClientHelp() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [form, setForm] = useState({ subject: '', description: '', category: 'other', priority: 'medium' });
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const fetchTickets = async () => {
    try {
      const { data } = await supportAPI.getMyTickets();
      setTickets(data.data || []);
    } catch { /* ignore */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTickets(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.subject.trim() || !form.description.trim()) {
      setError('Please fill in subject and description.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await supportAPI.create(form);
      toast.success('Ticket submitted! We\'ll get back to you soon.', {
        style: { background: '#1c1c1e', color: '#fff', border: '1px solid #FFC107' },
      });
      setForm({ subject: '', description: '', category: 'other', priority: 'medium' });
      setShowForm(false);
      fetchTickets();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTickets = statusFilter === 'all' ? tickets : tickets.filter(t => t.status === statusFilter);

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px' }}>Help & Support</Typography>
          <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>Report issues, ask questions, or browse FAQs</Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={showForm ? <ExpandLess /> : <HelpOutline />}
          onClick={() => setShowForm(!showForm)}
          sx={{
            bgcolor: T.accent, color: '#000', fontWeight: 700, borderRadius: '10px', px: 3,
            textTransform: 'none', '&:hover': { bgcolor: '#FFD54F' },
          }}
        >
          {showForm ? 'Cancel' : 'New Ticket'}
        </Button>
      </Box>

      {/* Quick Contact Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { icon: <Phone sx={{ fontSize: 18 }} />, label: 'Call Us', value: '+91 97031 28877', color: T.accentGreen, href: 'tel:+919703128877' },
          { icon: <Email sx={{ fontSize: 18 }} />, label: 'Email', value: 'support@equinoxx.in', color: T.accentBlue, href: 'mailto:support@equinoxx.in' },
          { icon: <Schedule sx={{ fontSize: 18 }} />, label: 'Gym Hours', value: 'Mon–Sat: 5AM–10PM', color: T.accent },
        ].map((c) => (
          <Grid item xs={12} sm={4} key={c.label}>
            <Card sx={{
              ...cardStyle, cursor: c.href ? 'pointer' : 'default',
              '&:hover': c.href ? { borderColor: `${c.color}40` } : {},
            }}
              onClick={() => c.href && window.open(c.href)}
            >
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{
                  width: 36, height: 36, borderRadius: '10px',
                  bgcolor: `${c.color}12`, border: `1px solid ${c.color}20`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color,
                }}>
                  {c.icon}
                </Box>
                <Box>
                  <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.62rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {c.label}
                  </Typography>
                  <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 600, fontSize: '0.8rem' }}>
                    {c.value}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Create Ticket Form */}
      <Collapse in={showForm}>
        <Card sx={{ ...cardStyle, mb: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: T.textMain, mb: 2 }}>
              <ReportProblem sx={{ fontSize: 18, color: T.accent, mr: 1, verticalAlign: 'text-bottom' }} />
              Submit a Support Ticket
            </Typography>
            {error && <Alert severity="error" sx={{ mb: 2, bgcolor: 'rgba(239,68,68,0.1)', color: T.error, border: `1px solid ${T.error}30` }}>{error}</Alert>}
            <form onSubmit={handleSubmit}>
              <Stack spacing={2.5}>
                <TextField
                  fullWidth label="Subject" value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  required placeholder="Brief summary of your issue" sx={inputSx}
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <FormControl fullWidth sx={inputSx}>
                    <InputLabel>Category</InputLabel>
                    <Select value={form.category} label="Category" onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <MenuItem value="billing">Billing</MenuItem>
                      <MenuItem value="equipment">Equipment</MenuItem>
                      <MenuItem value="trainer">Trainer</MenuItem>
                      <MenuItem value="membership">Membership</MenuItem>
                      <MenuItem value="facility">Facility</MenuItem>
                      <MenuItem value="other">Other</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl fullWidth sx={inputSx}>
                    <InputLabel>Priority</InputLabel>
                    <Select value={form.priority} label="Priority" onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      <MenuItem value="low">Low</MenuItem>
                      <MenuItem value="medium">Medium</MenuItem>
                      <MenuItem value="high">High</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>
                <TextField
                  fullWidth label="Description" value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  required multiline rows={4} placeholder="Describe your issue in detail..." sx={inputSx}
                />
                <Button
                  type="submit" variant="contained" disabled={submitting}
                  startIcon={submitting ? <CircularProgress size={16} sx={{ color: '#000' }} /> : <Send />}
                  sx={{
                    bgcolor: T.accent, color: '#000', fontWeight: 700, borderRadius: '10px', alignSelf: 'flex-end', px: 4,
                    textTransform: 'none', '&:hover': { bgcolor: '#FFD54F' }, '&:disabled': { bgcolor: '#333', color: '#666' },
                  }}
                >
                  Submit Ticket
                </Button>
              </Stack>
            </form>
          </CardContent>
        </Card>
      </Collapse>

      {/* FAQ Section */}
      <Card sx={{ ...cardStyle, mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.accentPurple}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <QuestionAnswer sx={{ fontSize: 16, color: T.accentPurple }} />
            </Box>
            <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              Frequently Asked Questions
            </Typography>
          </Box>
          {faqs.map((faq, i) => (
            <Box key={i}>
              <Box
                onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                sx={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  py: 1.5, cursor: 'pointer', '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                  px: 1, borderRadius: '8px',
                }}
              >
                <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 600, fontSize: '0.82rem', flex: 1 }}>
                  {faq.q}
                </Typography>
                {expandedFaq === i ? <ExpandLess sx={{ fontSize: 18, color: T.textMuted }} /> : <ExpandMore sx={{ fontSize: 18, color: T.textMuted }} />}
              </Box>
              <Collapse in={expandedFaq === i}>
                <Box sx={{ px: 1, pb: 1.5 }}>
                  <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.8rem', lineHeight: 1.6 }}>
                    {faq.a}
                  </Typography>
                </Box>
              </Collapse>
              {i < faqs.length - 1 && <Divider sx={{ borderColor: T.border }} />}
            </Box>
          ))}
        </CardContent>
      </Card>

      {/* Tickets List */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <SupportAgent sx={{ fontSize: 16, color: T.accent }} />
          </Box>
          <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            My Tickets ({tickets.length})
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 0.5 }}>
          {['all', 'open', 'in_progress', 'resolved'].map(s => (
            <Chip key={s} label={s === 'all' ? 'All' : statusLabels[s]} size="small"
              onClick={() => setStatusFilter(s)}
              sx={{
                height: 24, fontSize: '0.62rem', fontWeight: 600, borderRadius: '6px', cursor: 'pointer',
                bgcolor: statusFilter === s ? `${s === 'all' ? T.accent : statusColors[s]}15` : T.iconBg,
                color: statusFilter === s ? (s === 'all' ? T.accent : statusColors[s]) : T.textMuted,
                border: `1px solid ${statusFilter === s ? (s === 'all' ? T.accent : statusColors[s]) : T.border}25`,
              }}
            />
          ))}
        </Box>
      </Box>

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <CircularProgress size={32} sx={{ color: T.accent }} />
        </Box>
      ) : filteredTickets.length === 0 ? (
        <Card sx={cardStyle}>
          <CardContent sx={{ textAlign: 'center', py: 5 }}>
            <HelpOutline sx={{ fontSize: 40, color: T.textMuted, mb: 1.5 }} />
            <Typography variant="body1" sx={{ color: T.textSub, fontWeight: 600, mb: 0.5 }}>
              {statusFilter !== 'all' ? `No ${statusLabels[statusFilter]?.toLowerCase()} tickets` : 'No tickets yet'}
            </Typography>
            <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.8rem' }}>
              Click "New Ticket" to report an issue or ask for help.
            </Typography>
          </CardContent>
        </Card>
      ) : (
        <Stack spacing={1.5}>
          {filteredTickets.map((ticket) => {
            const isExpanded = expandedId === ticket._id;
            return (
              <Card key={ticket._id} sx={{ ...cardStyle, overflow: 'hidden' }}>
                <CardContent sx={{ p: 0 }}>
                  <Box
                    onClick={() => setExpandedId(isExpanded ? null : ticket._id)}
                    sx={{
                      display: 'flex', alignItems: 'center', gap: 2, px: 2.5, py: 2, cursor: 'pointer',
                      '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                    }}
                  >
                    <Box sx={{
                      width: 4, height: 36, borderRadius: 2,
                      bgcolor: statusColors[ticket.status] || T.accent, flexShrink: 0,
                    }} />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
                        <Typography sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.9rem' }} noWrap>{ticket.subject}</Typography>
                        <Chip label={ticket.ticketNumber} size="small"
                          sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: T.accentBg, color: T.accent, borderRadius: '5px' }} />
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Typography variant="caption" sx={{ color: T.textMuted }}>
                          <AccessTime sx={{ fontSize: 12, mr: 0.3, verticalAlign: 'text-bottom' }} />
                          {new Date(ticket.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </Typography>
                        <Chip label={categoryLabels[ticket.category]} size="small" sx={{ height: 18, fontSize: '0.6rem', bgcolor: 'rgba(255,255,255,0.05)', color: T.textSub, borderRadius: '4px' }} />
                      </Box>
                    </Box>
                    <Chip
                      label={statusLabels[ticket.status]}
                      size="small"
                      sx={{ fontWeight: 700, fontSize: '0.62rem', bgcolor: `${statusColors[ticket.status]}12`, color: statusColors[ticket.status], border: `1px solid ${statusColors[ticket.status]}25`, borderRadius: '5px' }}
                    />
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
                        <Box sx={{ bgcolor: `${T.accent}05`, border: `1px solid ${T.accent}20`, borderRadius: '10px', p: 2 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                            <Person sx={{ fontSize: 16, color: T.accent }} />
                            <Typography variant="caption" sx={{ fontWeight: 700, color: T.accent }}>
                              Admin Reply {ticket.repliedBy ? `— ${ticket.repliedBy.firstName} ${ticket.repliedBy.lastName}` : ''}
                            </Typography>
                            {ticket.repliedAt && (
                              <Typography variant="caption" sx={{ color: T.textMuted, ml: 'auto' }}>
                                {new Date(ticket.repliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </Typography>
                            )}
                          </Box>
                          <Typography variant="body2" sx={{ color: T.textSub, lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                            {ticket.adminReply}
                          </Typography>
                        </Box>
                      )}
                      {!ticket.adminReply && ticket.status === 'open' && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1.5, borderRadius: '8px', bgcolor: `${T.accent}05`, border: `1px solid ${T.accent}15` }}>
                          <AccessTime sx={{ fontSize: 14, color: T.accent }} />
                          <Typography variant="caption" sx={{ color: T.textMuted }}>Awaiting admin response...</Typography>
                        </Box>
                      )}
                    </Box>
                  </Collapse>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
}
