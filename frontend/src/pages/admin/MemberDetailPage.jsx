import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  Divider, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Tab, Tabs, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, MenuItem, LinearProgress, Tooltip,
} from '@mui/material';
import {
  ArrowBack, Edit, CreditCard, Fingerprint, AcUnit, PlayArrow,
  QrCode2, Download, Print, LocalHospital, Bloodtype, Work,
  AccessTime, FitnessCenter, LocalOffer,
} from '@mui/icons-material';
import Barcode from 'react-barcode';
import { memberAPI, paymentAPI, subscriptionAPI, checkinAPI } from '../../services/api';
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
};

const statusConfig = {
  active: { label: 'Active', color: T.success, bg: 'rgba(16, 185, 129, 0.1)' },
  trial: { label: 'Trial', color: T.accentPurple, bg: T.accentLight },
  frozen: { label: 'Frozen', color: T.info, bg: 'rgba(59, 130, 246, 0.1)' },
  grace_period: { label: 'Grace Period', color: T.warning, bg: 'rgba(245, 158, 11, 0.1)' },
  expired: { label: 'Expired', color: T.error, bg: 'rgba(239, 68, 68, 0.1)' },
  cancelled: { label: 'Cancelled', color: T.textMuted, bg: 'rgba(113, 113, 122, 0.1)' },
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };
const darkInputStyle = {
  '& .MuiOutlinedInput-root': { borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem', '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted }, '&.Mui-focused fieldset': { borderColor: T.accentPurple } },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' }, '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
};
const darkMenuProps = { PaperProps: { sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)', '& .MuiMenuItem-root': { color: T.textMain, fontSize: '0.85rem', '&:hover': { bgcolor: T.hoverBg }, '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple }, '&.Mui-selected:hover': { bgcolor: T.accentLight } } } } };

function InfoRow({ label, value, color }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1.25, borderBottom: `1px solid ${T.border}` }}>
      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>{label}</Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, color: color || T.textMain, textTransform: 'capitalize', fontSize: '0.85rem' }}>{value || '—'}</Typography>
    </Box>
  );
}

export default function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [payments, setPayments] = useState([]);
  const [plans, setPlans] = useState([]);
  const [checkins, setCheckins] = useState([]);
  const [paymentDialog, setPaymentDialog] = useState(false);
  const [upgradeDialog, setUpgradeDialog] = useState(false);
  const [barcodeDialog, setBarcodeDialog] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ amount: '', method: 'cash', description: '', planId: '' });
  const [selectedPlan, setSelectedPlan] = useState('');

  const fetchMember = async () => {
    try {
      const { data } = await memberAPI.getById(id);
      setMember(data.data);
    } catch {
      toast.error('Failed to load member');
      navigate('/admin/members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMember();
    paymentAPI.list({ memberId: id }).then(r => setPayments(r.data.data)).catch(() => {});
    subscriptionAPI.getPlans().then(r => setPlans(r.data.data)).catch(() => {});
    checkinAPI.list({ memberId: id, limit: 20 }).then(r => setCheckins(r.data.data || [])).catch(() => {});
  }, [id]);

  const handleRecordPayment = async () => {
    try {
      const payload = {
        memberId: id,
        amount: parseFloat(paymentForm.amount),
        method: paymentForm.method,
        type: 'subscription',
        description: paymentForm.description,
      };
      if (paymentForm.planId) payload.planId = paymentForm.planId;
      else if (member.currentPlan?._id) payload.planId = member.currentPlan._id;
      await paymentAPI.create(payload);
      toast.success('Payment recorded & membership updated');
      setPaymentDialog(false);
      fetchMember();
      paymentAPI.list({ memberId: id }).then(r => setPayments(r.data.data));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment failed');
    }
  };

  const handleFreeze = async () => {
    try { await memberAPI.freeze(id, {}); toast.success('Membership frozen'); fetchMember(); } catch (err) { toast.error(err.response?.data?.error || 'Failed to freeze'); }
  };

  const handleUnfreeze = async () => {
    try { await memberAPI.unfreeze(id); toast.success('Membership unfrozen'); fetchMember(); } catch (err) { toast.error(err.response?.data?.error || 'Failed to unfreeze'); }
  };

  const handleAssignPlan = async (forceImmediate = false) => {
    try {
      const { data } = await subscriptionAPI.assignPlan({ memberId: id, planId: selectedPlan, forceImmediate });
      toast.success(data.message || 'Plan updated');
      setUpgradeDialog(false);
      setSelectedPlan('');
      fetchMember();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to assign plan'); }
  };

  const handlePrintBarcode = () => {
    const barcodeEl = document.getElementById('member-barcode-print');
    if (!barcodeEl) return;
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>Barcode - ${member.memberId}</title><style>body{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;margin:0;font-family:sans-serif;}h3{margin:4px 0;}</style></head><body>`);
    win.document.write(`<h3>${member.userId?.firstName} ${member.userId?.lastName}</h3>`);
    win.document.write(`<p style="margin:2px 0;color:#666">${member.memberId}</p>`);
    win.document.write(barcodeEl.innerHTML);
    win.document.write('</body></html>');
    win.document.close();
    win.focus();
    setTimeout(() => { win.print(); win.close(); }, 500);
  };

  if (loading) return <LinearProgress sx={{ mt: 2, '& .MuiLinearProgress-bar': { bgcolor: T.accentPurple } }} />;
  if (!member) return null;

  const user = member.userId || {};
  const plan = member.currentPlan;
  const status = statusConfig[member.subscriptionStatus] || statusConfig.expired;
  const daysRemaining = member.subscriptionEnd ? Math.max(0, Math.ceil((new Date(member.subscriptionEnd) - new Date()) / (1000 * 60 * 60 * 24))) : 0;

  return (
    <Box sx={{ pb: 5 }}>
      <Button startIcon={<ArrowBack fontSize="small" />} onClick={() => navigate('/admin/members')}
        sx={{ mb: 2, color: T.textSub, textTransform: 'none', fontWeight: 600, fontSize: '0.85rem', '&:hover': { color: T.textMain, bgcolor: 'transparent' } }}>
        Back to Directory
      </Button>

      {/* Header Profile Card */}
      <Card sx={{ ...cardStyle, mb: 2.5 }}>
        <CardContent sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap', alignItems: 'center' }}>
            <Avatar sx={{ width: 64, height: 64, fontSize: '1.5rem', bgcolor: '#252528', color: T.textMain, border: `1px solid ${T.border}` }}>
              {user.firstName?.[0]}{user.lastName?.[0]}
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 200 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5, flexWrap: 'wrap' }}>
                <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain }}>{user.firstName} {user.lastName}</Typography>
                <Chip label={status.label} size="small" sx={{ bgcolor: status.bg, color: status.color, fontWeight: 700, fontSize: '0.7rem', height: '22px' }} />
                <Chip label={member.memberId} size="small" sx={{ bgcolor: T.accentLight, color: T.accentPurple, fontWeight: 700, fontSize: '0.7rem', height: '22px' }} />
                {member.tags?.length > 0 && member.tags.map(tag => (
                  <Chip key={tag} label={tag} size="small" sx={{ bgcolor: 'rgba(139, 92, 246, 0.1)', color: '#FFAB00', fontWeight: 700, fontSize: '0.65rem', height: '20px' }} />
                ))}
              </Box>
              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>{user.email} {user.phone ? `· ${user.phone}` : ''}</Typography>
              <Typography variant="caption" sx={{ color: T.textMuted, mt: 0.5, display: 'block' }}>
                Joined {new Date(user.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                {member.source ? ` · Source: ${member.source.replace(/_/g, ' ')}` : ''}
              </Typography>
            </Box>

            {/* Barcode Preview */}
            <Box sx={{ textAlign: 'center', cursor: 'pointer' }} onClick={() => setBarcodeDialog(true)}>
              <Box sx={{ bgcolor: '#fff', borderRadius: '8px', p: 0.75, display: 'inline-block' }}>
                <Barcode value={member.barcode || member.memberId} width={1.2} height={40} fontSize={10} margin={4} displayValue={true} />
              </Box>
              <Typography variant="caption" sx={{ display: 'block', color: T.textMuted, mt: 0.5, fontSize: '0.65rem' }}>Click to enlarge / print</Typography>
            </Box>

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
              <Button variant="contained" size="small" startIcon={<CreditCard fontSize="small" />} onClick={() => {
                const price = member?.currentPlan?.totalPrice;
                setPaymentForm({ amount: price ? String(price) : '', method: 'cash', description: '', planId: member?.currentPlan?._id || '' });
                setPaymentDialog(true);
              }}
                sx={{ bgcolor: T.accentPurple, color: '#fff', textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
                Record Payment
              </Button>
              <Button variant="outlined" size="small" onClick={() => setUpgradeDialog(true)}
                sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', fontWeight: 600, borderRadius: '8px', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
                Change Plan
              </Button>
              <Tooltip title="Print Barcode">
                <Button variant="outlined" size="small" onClick={handlePrintBarcode}
                  sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', borderRadius: '8px', minWidth: 40, '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
                  <Print fontSize="small" />
                </Button>
              </Tooltip>
              {member.subscriptionStatus === 'frozen' ? (
                <Button variant="outlined" size="small" color="success" startIcon={<PlayArrow fontSize="small" />} onClick={handleUnfreeze} sx={{ borderRadius: '8px', textTransform: 'none' }}>Unfreeze</Button>
              ) : member.subscriptionStatus === 'active' ? (
                <Button variant="outlined" size="small" color="info" startIcon={<AcUnit fontSize="small" />} onClick={handleFreeze} sx={{ borderRadius: '8px', textTransform: 'none' }}>Freeze</Button>
              ) : null}
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* Stats Row */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        {[
          { label: 'Current Plan', value: plan?.name || 'None', sub: plan ? `₹${plan.totalPrice?.toLocaleString('en-IN')}` : 'No billing' },
          { label: 'Days Remaining', value: daysRemaining, sub: member.subscriptionEnd ? `Expires ${new Date(member.subscriptionEnd).toLocaleDateString('en-IN')}` : 'No end date' },
          { label: 'Total Visits', value: member.totalVisits || 0, sub: member.lastVisit ? `Last: ${new Date(member.lastVisit).toLocaleDateString('en-IN')}` : 'Never' },
          { label: 'Outstanding', value: `₹${member.outstandingBalance || 0}`, sub: member.dunningStage > 0 ? `Dunning Stage ${member.dunningStage}` : 'Cleared', valColor: member.outstandingBalance > 0 ? T.error : T.textMain },
        ].map((item) => (
          <Grid item xs={6} sm={3} key={item.label}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 2, textAlign: 'center' }}>
                <Typography variant="caption" sx={{ color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, display: 'block', mb: 0.5 }}>{item.label}</Typography>
                <Typography variant="h5" sx={{ fontWeight: 700, color: item.valColor || T.textMain }}>{item.value}</Typography>
                <Typography variant="caption" sx={{ color: T.textMuted, mt: 0.5, display: 'block' }}>{item.sub}</Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Tabs Section */}
      <Card sx={cardStyle}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}
          sx={{
            borderBottom: `1px solid ${T.border}`, px: 2,
            '& .MuiTab-root': { color: T.textSub, textTransform: 'none', fontWeight: 600, fontSize: '0.85rem' },
            '& .Mui-selected': { color: T.accentPurple },
            '& .MuiTabs-indicator': { backgroundColor: T.accentPurple },
          }}>
          <Tab label="Personal & Health" />
          <Tab label="Subscription" />
          <Tab label="Payment History" />
          <Tab label="Check-in Log" />
          <Tab label="Barcode & Access" />
        </Tabs>

        <CardContent sx={{ p: 3 }}>
          {/* TAB 0: Personal & Health */}
          {tab === 0 && (
            <Grid container spacing={4}>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Personal Information</Typography>
                <InfoRow label="Gender" value={member.gender} />
                <InfoRow label="Date of Birth" value={member.dateOfBirth ? new Date(member.dateOfBirth).toLocaleDateString('en-IN') : null} />
                <InfoRow label="Blood Group" value={member.bloodGroup} />
                <InfoRow label="Occupation" value={member.occupation} />
                <InfoRow label="Source" value={member.source?.replace(/_/g, ' ')} />
                <InfoRow label="Preferred Time" value={member.preferredWorkoutTime?.replace(/_/g, ' ')} />
                <InfoRow label="Referral Code" value={member.referralCode} />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Health & Fitness</Typography>
                <InfoRow label="Height" value={member.height ? `${member.height} cm` : null} />
                <InfoRow label="Weight" value={member.weight ? `${member.weight} kg` : null} />
                <InfoRow label="BMI" value={member.bmi ? member.bmi.toFixed(1) : null} />
                <InfoRow label="Body Fat" value={member.bodyFat ? `${member.bodyFat}%` : null} />
                <InfoRow label="Fitness Goal" value={member.fitnessGoal?.replace(/_/g, ' ')} />
                <InfoRow label="Allergies" value={member.allergies} />
                <InfoRow label="Medical Notes" value={member.medicalNotes} />
                
                {member.measurements?.chest && (
                  <Box sx={{ mt: 2 }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 1, display: 'block' }}>Body Measurements</Typography>
                    <Grid container spacing={1}>
                      {[
                        { label: 'Chest', value: member.measurements.chest },
                        { label: 'Waist', value: member.measurements.waist },
                        { label: 'Hips', value: member.measurements.hips },
                        { label: 'Biceps', value: member.measurements.biceps },
                        { label: 'Thighs', value: member.measurements.thighs },
                        { label: 'Calves', value: member.measurements.calves },
                      ].filter(m => m.value).map(m => (
                        <Grid item xs={4} key={m.label}>
                          <Box sx={{ p: 1, bgcolor: T.inputBg, borderRadius: '6px', textAlign: 'center', border: `1px solid ${T.border}` }}>
                            <Typography variant="caption" sx={{ color: T.textMuted }}>{m.label}</Typography>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{m.value} cm</Typography>
                          </Box>
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                )}
              </Grid>
              
              {/* Address & Emergency */}
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Address</Typography>
                <InfoRow label="Street" value={member.address?.street} />
                <InfoRow label="City" value={member.address?.city} />
                <InfoRow label="State" value={member.address?.state} />
                <InfoRow label="Pincode" value={member.address?.pincode} />
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Emergency Contact</Typography>
                <InfoRow label="Name" value={member.emergencyContact?.name} />
                <InfoRow label="Phone" value={member.emergencyContact?.phone} />
                <InfoRow label="Relation" value={member.emergencyContact?.relation} />
              </Grid>
            </Grid>
          )}

          {/* TAB 1: Subscription */}
          {tab === 1 && (
            <Grid container spacing={4}>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Subscription Details</Typography>
                <InfoRow label="Current Plan" value={plan?.name} />
                <InfoRow label="Plan Tier" value={plan?.tier} />
                <InfoRow label="Price" value={plan ? `₹${plan.totalPrice?.toLocaleString('en-IN')}` : null} />
                <InfoRow label="Start Date" value={member.subscriptionStart ? new Date(member.subscriptionStart).toLocaleDateString('en-IN') : null} />
                <InfoRow label="Expiry Date" value={member.subscriptionEnd ? new Date(member.subscriptionEnd).toLocaleDateString('en-IN') : null} />
                <InfoRow label="Billing Anchor" value={member.billingCycleAnchor ? new Date(member.billingCycleAnchor).toLocaleDateString('en-IN') : null} />
                <InfoRow label="Waiver Signed" value={member.waiverSigned ? 'Yes' : 'No'} />
                {member.pendingDowngrade && (
                  <InfoRow label="Next Plan (Queued)" value={typeof member.pendingDowngrade === 'object' ? member.pendingDowngrade.name : 'Pending'} color={T.info} />
                )}
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Billing Status</Typography>
                <InfoRow label="Outstanding Balance" value={`₹${member.outstandingBalance || 0}`} color={member.outstandingBalance > 0 ? T.error : T.success} />
                <InfoRow label="Last Payment" value={member.lastPaymentDate ? new Date(member.lastPaymentDate).toLocaleDateString('en-IN') : null} />
                <InfoRow label="Dunning Stage" value={member.dunningStage > 0 ? `Stage ${member.dunningStage}` : 'None'} />
                <InfoRow label="Grace Period End" value={member.gracePeriodEnd ? new Date(member.gracePeriodEnd).toLocaleDateString('en-IN') : null} />
                {member.frozenAt && <InfoRow label="Frozen Since" value={new Date(member.frozenAt).toLocaleDateString('en-IN')} />}
                {member.frozenUntil && <InfoRow label="Frozen Until" value={new Date(member.frozenUntil).toLocaleDateString('en-IN')} />}
              </Grid>
            </Grid>
          )}

          {/* TAB 2: Payments */}
          {tab === 2 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {['Date', 'Invoice ID', 'Type', 'Method', 'Amount', 'Status'].map(head => (
                      <TableCell key={head} align={head === 'Amount' ? 'right' : 'left'} sx={{ color: T.textMuted, fontWeight: 600, borderBottom: `1px solid ${T.border}`, py: 1.5, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>{head}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow><TableCell colSpan={6} align="center" sx={{ py: 6, color: T.textMuted, borderBottom: 'none' }}>No payment records.</TableCell></TableRow>
                  ) : payments.map((p) => (
                    <TableRow key={p._id} sx={{ '&:hover': { bgcolor: T.hoverBg } }}>
                      <TableCell sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>{new Date(p.createdAt).toLocaleDateString('en-IN')}</TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}><Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: T.textSub }}>{p.invoiceNumber}</Typography></TableCell>
                      <TableCell sx={{ textTransform: 'capitalize', color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>{p.type?.replace(/_/g, ' ')}</TableCell>
                      <TableCell sx={{ textTransform: 'uppercase', color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.8rem', fontWeight: 600 }}>{p.method}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>₹{p.amount?.toLocaleString('en-IN')}</TableCell>
                      <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                        <Chip label={p.status} size="small" sx={{ fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase', height: '20px', bgcolor: p.status === 'completed' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: p.status === 'completed' ? T.success : T.error }} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 3: Check-in Log */}
          {tab === 3 && (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    {['Date', 'Check-In Time', 'Check-Out Time', 'Duration', 'Method'].map(head => (
                      <TableCell key={head} sx={{ color: T.textMuted, fontWeight: 600, borderBottom: `1px solid ${T.border}`, py: 1.5, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>{head}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {checkins.length === 0 ? (
                    <TableRow><TableCell colSpan={5} align="center" sx={{ py: 6, color: T.textMuted, borderBottom: 'none' }}>No check-in records.</TableCell></TableRow>
                  ) : checkins.map((c) => {
                    const dur = c.checkOutTime ? ((new Date(c.checkOutTime) - new Date(c.checkInTime)) / 3600000).toFixed(1) : null;
                    return (
                      <TableRow key={c._id} sx={{ '&:hover': { bgcolor: T.hoverBg } }}>
                        <TableCell sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                          {new Date(c.checkInTime).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </TableCell>
                        <TableCell sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                          {new Date(c.checkInTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                          {c.checkOutTime ? new Date(c.checkOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                        </TableCell>
                        <TableCell sx={{ color: T.textMain, fontWeight: 600, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                          {dur ? `${dur} hrs` : 'Active'}
                        </TableCell>
                        <TableCell sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem', textTransform: 'capitalize' }}>
                          {c.method || 'manual'}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* TAB 4: Barcode & Access */}
          {tab === 4 && (
            <Box>
              <Grid container spacing={3}>
                {/* Barcode Card */}
                <Grid item xs={12} md={6}>
                  <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px' }}>
                    <CardContent sx={{ p: 3, textAlign: 'center' }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', fontWeight: 700, letterSpacing: 0.5 }}>Member Barcode</Typography>
                      <Box id="member-barcode-print" sx={{ mt: 2, mb: 2, bgcolor: '#fff', borderRadius: '8px', p: 2, display: 'inline-block' }}>
                        <Barcode value={member.barcode || member.memberId} width={2} height={60} fontSize={14} margin={8} displayValue={true} />
                      </Box>
                      <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, mb: 2 }}>{member.memberId}</Typography>
                      <Box sx={{ display: 'flex', gap: 1, justifyContent: 'center' }}>
                        <Button variant="outlined" size="small" startIcon={<Print fontSize="small" />} onClick={handlePrintBarcode}
                          sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', borderRadius: '8px', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
                          Print
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {/* Access Credentials */}
                <Grid item xs={12} md={6}>
                  <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700, mb: 2, display: 'block' }}>Facility Access</Typography>
                  <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px', mb: 2 }}>
                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ p: 1, bgcolor: T.accentLight, borderRadius: '8px', display: 'flex' }}>
                        <Fingerprint sx={{ color: T.accentPurple, fontSize: 24 }} />
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>Biometric Scanner ID</Typography>
                        <Typography variant="caption" sx={{ color: T.textSub }}>{member.biometricId || 'Not enrolled'}</Typography>
                      </Box>
                    </CardContent>
                  </Card>
                  <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px', mb: 2 }}>
                    <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ p: 1, bgcolor: 'rgba(59, 130, 246, 0.1)', borderRadius: '8px', display: 'flex' }}>
                        <CreditCard sx={{ color: T.info, fontSize: 24 }} />
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>RFID Keyfob</Typography>
                        <Typography variant="caption" sx={{ color: T.textSub }}>{member.rfidTag || 'No tag assigned'}</Typography>
                      </Box>
                    </CardContent>
                  </Card>
                  {member.lockerNumber && (
                    <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px' }}>
                      <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 2, '&:last-child': { pb: 2 } }}>
                        <Box sx={{ p: 1, bgcolor: 'rgba(245, 158, 11, 0.1)', borderRadius: '8px', display: 'flex' }}>
                          <LocalOffer sx={{ color: T.warning, fontSize: 24 }} />
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>Locker Number</Typography>
                          <Typography variant="caption" sx={{ color: T.textSub }}>{member.lockerNumber}</Typography>
                        </Box>
                      </CardContent>
                    </Card>
                  )}
                </Grid>
              </Grid>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Barcode Full View Dialog */}
      <Dialog open={barcodeDialog} onClose={() => setBarcodeDialog(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, textAlign: 'center', borderBottom: `1px solid ${T.border}` }}>
          <QrCode2 sx={{ mr: 1, verticalAlign: 'middle' }} /> Member Barcode
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain, mb: 1 }}>{user.firstName} {user.lastName}</Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mb: 3 }}>{member.memberId}</Typography>
          <Box sx={{ bgcolor: '#fff', borderRadius: '12px', p: 3, display: 'inline-block' }}>
            <Barcode value={member.barcode || member.memberId} width={2.5} height={80} fontSize={16} margin={10} displayValue={true} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: 'center', pb: 3, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button variant="outlined" startIcon={<Print />} onClick={handlePrintBarcode}
            sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', borderRadius: '8px', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
            Print Barcode
          </Button>
          <Button onClick={() => setBarcodeDialog(false)} sx={{ color: T.textSub, textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Record Payment Dialog */}
      <Dialog open={paymentDialog} onClose={() => setPaymentDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>Record Payment — {user.firstName} {user.lastName}</DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
            {/* Remaining days info */}
            {(() => {
              const subEnd = member.subscriptionEnd ? new Date(member.subscriptionEnd) : null;
              const now = new Date();
              const remainingDays = subEnd ? Math.max(0, Math.ceil((subEnd - now) / (1000 * 60 * 60 * 24))) : 0;
              const isActive = member.subscriptionStatus === 'active' && remainingDays > 0;
              return (
                <Grid item xs={12}>
                  <Card sx={{ bgcolor: isActive ? 'rgba(16, 185, 129, 0.06)' : 'rgba(245, 158, 11, 0.06)', border: `1px solid ${isActive ? T.success : T.warning}33`, boxShadow: 'none', borderRadius: '8px' }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Current Status</Typography>
                        <Chip label={member.subscriptionStatus?.toUpperCase()} size="small" sx={{ fontWeight: 700, fontSize: '0.6rem', height: 20,
                          bgcolor: isActive ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                          color: isActive ? T.success : T.warning }} />
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Current Plan</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{plan?.name || 'None'}</Typography>
                      </Box>
                      {subEnd && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Expires</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: isActive ? T.success : T.error }}>
                            {subEnd.toLocaleDateString('en-IN')} ({remainingDays > 0 ? `${remainingDays} days left` : 'Expired'})
                          </Typography>
                        </Box>
                      )}
                      {isActive && remainingDays > 0 && (
                        <Box sx={{ mt: 1, p: 1, borderRadius: '6px', bgcolor: 'rgba(99, 102, 241, 0.08)', border: `1px solid ${T.accentPurple}33` }}>
                          <Typography variant="body2" sx={{ color: T.accentPurple, fontSize: '0.8rem', fontWeight: 600 }}>
                            {remainingDays} remaining days will be ADDED to the new subscription period
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })()}

            {/* Plan dropdown */}
            <Grid item xs={12}>
              <TextField select fullWidth label="Select Plan" value={paymentForm.planId}
                onChange={(e) => {
                  const selPlan = plans.find(p => p._id === e.target.value);
                  setPaymentForm(prev => ({
                    ...prev,
                    planId: e.target.value,
                    amount: selPlan ? String(selPlan.totalPrice || Math.round(selPlan.basePrice * 1.18)) : '',
                  }));
                }}
                sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                <MenuItem value="">— Select a Plan —</MenuItem>
                {(() => {
                  const grouped = {};
                  plans.forEach(p => {
                    const cat = p.category || p.tier || 'Other';
                    if (!grouped[cat]) grouped[cat] = [];
                    grouped[cat].push(p);
                  });
                  const items = [];
                  Object.entries(grouped).forEach(([cat, catPlans]) => {
                    items.push(<MenuItem key={`cat-${cat}`} disabled sx={{ fontWeight: 700, color: T.accentPurple, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, opacity: '1 !important', pointerEvents: 'none' }}>{cat}{catPlans[0]?.sessionDuration ? ` — ${catPlans[0].sessionDuration >= 60 ? `${Math.floor(catPlans[0].sessionDuration/60)} Hr${catPlans[0].sessionDuration%60 ? ` ${catPlans[0].sessionDuration%60} Min` : ''}` : `${catPlans[0].sessionDuration} Min`}` : ''}</MenuItem>);
                    catPlans.forEach(p => {
                      const price = p.totalPrice || Math.round(p.basePrice * 1.18);
                      items.push(<MenuItem key={p._id} value={p._id} sx={{ pl: 3 }}>{p.name} — ₹{price.toLocaleString('en-IN')} / {p.duration} days</MenuItem>);
                    });
                  });
                  return items;
                })()}
              </TextField>
            </Grid>

            {/* Show new expiry calculation */}
            {paymentForm.planId && (() => {
              const selPlan = plans.find(p => p._id === paymentForm.planId);
              if (!selPlan) return null;
              const now = new Date();
              const subEnd = member.subscriptionEnd ? new Date(member.subscriptionEnd) : null;
              const remainingDays = subEnd ? Math.max(0, Math.ceil((subEnd - now) / (1000 * 60 * 60 * 24))) : 0;
              const hasRemaining = remainingDays > 0 && member.subscriptionStatus === 'active';
              const startFrom = hasRemaining ? subEnd : now;
              const newEnd = new Date(startFrom.getTime() + selPlan.duration * 24 * 60 * 60 * 1000);
              const totalDays = Math.ceil((newEnd - now) / (1000 * 60 * 60 * 24));
              return (
                <Grid item xs={12}>
                  <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none', borderRadius: '8px' }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 1 }}>Subscription Calculation</Typography>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Plan Duration</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selPlan.duration} days</Typography>
                      </Box>
                      {hasRemaining && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>+ Remaining Days</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.success }}>+{remainingDays} days</Typography>
                        </Box>
                      )}
                      <Divider sx={{ borderColor: T.border, my: 1 }} />
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain }}>New Expiry Date</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: T.accentPurple }}>{newEnd.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Typography>
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Total Active Days</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.success }}>{totalDays} days</Typography>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              );
            })()}

            <Grid item xs={6}>
              <TextField fullWidth label="Amount (₹)" type="number" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} required sx={darkInputStyle}
                helperText={paymentForm.planId ? 'Auto-calculated. Override if needed.' : ''}
                FormHelperTextProps={{ sx: { color: T.textMuted, fontSize: '0.7rem' } }} />
            </Grid>
            <Grid item xs={6}>
              <TextField select fullWidth label="Method" value={paymentForm.method} onChange={(e) => setPaymentForm({ ...paymentForm, method: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {['cash', 'upi', 'card', 'net_banking', 'razorpay'].map(m => <MenuItem key={m} value={m}>{m.toUpperCase().replace(/_/g, ' ')}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Reference / Description" value={paymentForm.description} onChange={(e) => setPaymentForm({ ...paymentForm, description: e.target.value })} sx={darkInputStyle} />
            </Grid>
            {paymentForm.amount && (
              <Grid item xs={12}>
                <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 700, display: 'block', mb: 1.5 }}>Tax Breakdown (18% GST)</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Base Amount</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{(parseFloat(paymentForm.amount) / 1.18).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>CGST (9%)</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{((parseFloat(paymentForm.amount) - parseFloat(paymentForm.amount) / 1.18) / 2).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>SGST (9%)</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{((parseFloat(paymentForm.amount) - parseFloat(paymentForm.amount) / 1.18) / 2).toFixed(2)}</Typography>
                    </Box>
                    <Divider sx={{ my: 1.5, borderColor: T.border }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain }}>Total</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.success }}>₹{parseFloat(paymentForm.amount).toFixed(2)}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button onClick={() => setPaymentDialog(false)} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleRecordPayment} disabled={!paymentForm.amount}
            sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            Record Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* Change Plan Dialog */}
      <Dialog open={upgradeDialog} onClose={() => { setUpgradeDialog(false); setSelectedPlan(''); }} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>Modify Subscription</DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Box sx={{ mb: 2, p: 1.5, borderRadius: '8px', bgcolor: T.inputBg, border: `1px solid ${T.border}` }}>
            <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>
              Current plan: <strong style={{ color: T.textMain }}>{plan?.name || 'None'}</strong>
              {member?.pendingDowngrade?.name && (
                <span style={{ color: T.warning }}> · Queued: {member.pendingDowngrade.name}</span>
              )}
            </Typography>
          </Box>
          {daysRemaining > 0 && (
            <Box sx={{ mb: 2, p: 1.5, borderRadius: '8px', bgcolor: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.25)' }}>
              <Typography variant="body2" sx={{ color: '#93c5fd', fontSize: '0.8rem' }}>
                <strong>Member has {daysRemaining} days remaining.</strong> Use <em>"Queue for Next Cycle"</em> to start the new plan after the current one ends. Use <em>"Activate Now"</em> to override immediately.
              </Typography>
            </Box>
          )}
          <TextField select fullWidth label="Select New Plan" value={selectedPlan} onChange={(e) => setSelectedPlan(e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
            {plans.map((p) => (
              <MenuItem key={p._id} value={p._id} disabled={p._id === plan?._id}>
                {p.name} — ₹{p.totalPrice?.toLocaleString('en-IN')} ({p.durationType}){p._id === plan?._id ? ' ✓ Current' : ''}
              </MenuItem>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2, gap: 1 }}>
          <Button onClick={() => { setUpgradeDialog(false); setSelectedPlan(''); }} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Box sx={{ flex: 1 }} />
          {daysRemaining > 0 && (
            <Button variant="outlined" onClick={() => handleAssignPlan(false)} disabled={!selectedPlan}
              sx={{ borderColor: T.info || '#3b82f6', color: T.info || '#3b82f6', textTransform: 'none', fontWeight: 600, borderRadius: '8px', fontSize: '0.8rem',
                '&:hover': { bgcolor: 'rgba(59,130,246,0.08)' }, '&.Mui-disabled': { borderColor: T.border, color: T.textMuted } }}>
              Queue for Next Cycle
            </Button>
          )}
          <Button variant="contained" onClick={() => handleAssignPlan(true)} disabled={!selectedPlan}
            sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', fontSize: '0.8rem',
              '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            Activate Now
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
