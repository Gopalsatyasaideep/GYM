import { useState, useEffect, useMemo } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  Pagination, LinearProgress, Divider, Tooltip, IconButton,
} from '@mui/material';
import {
  Add, Receipt, TrendingUp, AccountBalance, FileDownload,
  Refresh, Visibility, CalendarMonth, CurrencyRupee,
  PendingActions, CreditScore, ArrowDropUp, ArrowDropDown,
} from '@mui/icons-material';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip, ResponsiveContainer, Legend } from 'recharts';
import { paymentAPI, memberAPI, subscriptionAPI } from '../../services/api';
import toast from 'react-hot-toast';

// ─── Design Tokens ──────────────────────────────────────────────────────────
const T = {
  mainBg:       '#09090b',
  cardBg:       '#1c1c1e',
  border:       '#27272a',
  textMain:     '#ffffff',
  textSub:      '#a1a1aa',
  textMuted:    '#71717a',
  accent: '#FFC107',
  accentLight:  'rgba(99, 102, 241, 0.1)',
  error:        '#ef4444',
  success:      '#10b981',
  warning:      '#f59e0b',
  info:         '#3b82f6',
  inputBg:      '#131315',
  hoverBg:      'rgba(255, 255, 255, 0.04)',
};

const methodColors = { cash: T.success, upi: T.accentPurple, card: T.info, net_banking: T.warning, razorpay: '#FFAB00' };
const pieColors = [T.accentPurple, T.success, T.info, T.warning, '#FFAB00', T.error];
const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };
const darkInputStyle = {
  '& .MuiOutlinedInput-root': { borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem', '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted }, '&.Mui-focused fieldset': { borderColor: T.accentPurple } },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' }, '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
};
const darkMenuProps = { PaperProps: { sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)', '& .MuiMenuItem-root': { color: T.textMain, fontSize: '0.85rem', '&:hover': { bgcolor: T.hoverBg }, '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple }, '&.Mui-selected:hover': { bgcolor: T.accentLight } } } } };

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [revenue, setRevenue] = useState(null);
  const [methodFilter, setMethodFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dialog, setDialog] = useState(false);
  const [receiptDialog, setReceiptDialog] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [members, setMembers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState({ memberId: '', planId: '', amount: '', method: 'cash', type: 'subscription', description: '' });

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 15 };
      if (methodFilter) params.method = methodFilter;
      if (statusFilter) params.status = statusFilter;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
      const { data } = await paymentAPI.list(params);
      setPayments(data.data);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || data.data.length);
    } catch { toast.error('Failed to load payments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPayments(); }, [page, methodFilter, statusFilter, dateFrom, dateTo]);
  useEffect(() => { paymentAPI.getRevenue().then(r => setRevenue(r.data.data)).catch(() => {}); }, []);

  const openDialog = async () => {
    try { const { data } = await memberAPI.list({ limit: 200 }); setMembers(data.data); } catch {}
    try { const { data } = await subscriptionAPI.getPlans(); setPlans(data.data); } catch {}
    setForm({ memberId: '', planId: '', amount: '', method: 'cash', type: 'subscription', description: '' });
    setDialog(true);
  };

  // Auto-calculate amount when plan changes
  const handleFormChange = (field, value) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      // Auto-calc for subscription type when plan is selected
      if (next.type === 'subscription' && next.planId) {
        const selPlan = plans.find(p => p._id === next.planId);
        if (selPlan) {
          next.amount = String(selPlan.totalPrice || Math.round(selPlan.basePrice * 1.18));
        }
      }
      // If member changes, auto-select their current plan
      if (field === 'memberId' && value) {
        const selMember = members.find(m => m._id === value);
        if (selMember?.currentPlan?._id) {
          next.planId = selMember.currentPlan._id;
          if (next.type === 'subscription') {
            const plan = plans.find(p => p._id === selMember.currentPlan._id) || selMember.currentPlan;
            if (plan) next.amount = String(plan.totalPrice || Math.round(plan.basePrice * 1.18));
          }
        }
      }
      // Clear auto-calc when switching away from subscription
      if (field === 'type' && value !== 'subscription') {
        next.amount = '';
        next.planId = '';
      }
      return next;
    });
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        memberId: form.memberId,
        amount: parseFloat(form.amount),
        method: form.method,
        type: form.type,
        description: form.description,
      };
      if (form.planId) payload.planId = form.planId;
      await paymentAPI.create(payload);
      toast.success('Payment recorded & membership updated');
      setDialog(false);
      fetchPayments();
      paymentAPI.getRevenue().then(r => setRevenue(r.data.data));
    } catch (err) { toast.error(err.response?.data?.error || 'Payment failed'); }
  };

  const openReceipt = (payment) => { setSelectedPayment(payment); setReceiptDialog(true); };

  const handlePrintReceipt = () => {
    if (!selectedPayment) return;
    const p = selectedPayment;
    const memberName = p.memberId?.userId ? `${p.memberId.userId.firstName} ${p.memberId.userId.lastName}` : 'N/A';
    const win = window.open('', '_blank');
    win.document.write(`<html><head><title>Receipt ${p.invoiceNumber}</title><style>
      body{font-family:'Segoe UI',sans-serif;max-width:400px;margin:20px auto;padding:20px;color:#222;}
      .header{text-align:center;border-bottom:2px solid #333;padding-bottom:12px;margin-bottom:12px;}
      .header h2{margin:0;font-size:18px;} .header p{margin:4px 0;color:#666;font-size:12px;}
      .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;}
      .row.bold{font-weight:700;border-top:1px solid #ccc;padding-top:10px;margin-top:6px;}
      .divider{border-top:1px dashed #ccc;margin:10px 0;}
      .footer{text-align:center;color:#999;font-size:11px;margin-top:16px;}
    </style></head><body>
    <div class="header"><h2>EQUINOXX FITNESS</h2><p>Tax Invoice / Receipt</p><p>${p.invoiceNumber}</p></div>
    <div class="row"><span>Date</span><span>${new Date(p.createdAt).toLocaleDateString('en-IN')}</span></div>
    <div class="row"><span>Member</span><span>${memberName}</span></div>
    <div class="row"><span>Type</span><span>${(p.type || '').replace(/_/g, ' ').toUpperCase()}</span></div>
    <div class="row"><span>Method</span><span>${(p.method || '').toUpperCase()}</span></div>
    <div class="divider"></div>
    <div class="row"><span>Base Amount</span><span>₹${(p.baseAmount || 0).toLocaleString('en-IN')}</span></div>
    <div class="row"><span>CGST (9%)</span><span>₹${(p.cgst || 0).toFixed(2)}</span></div>
    <div class="row"><span>SGST (9%)</span><span>₹${(p.sgst || 0).toFixed(2)}</span></div>
    <div class="row bold"><span>Total</span><span>₹${(p.amount || 0).toLocaleString('en-IN')}</span></div>
    <div class="row"><span>Status</span><span>${(p.status || '').toUpperCase()}</span></div>
    ${p.description ? `<div class="divider"></div><div class="row"><span>Note</span><span>${p.description}</span></div>` : ''}
    <div class="footer"><p>Thank you for your payment!</p><p>GSTIN: 29AABCU9603R1ZM</p></div>
    </body></html>`);
    win.document.close(); win.focus();
    setTimeout(() => { win.print(); win.close(); }, 500);
  };

  const exportCSV = () => {
    if (payments.length === 0) return;
    const headers = ['Date', 'Invoice', 'Member', 'Type', 'Method', 'Base', 'CGST', 'SGST', 'Total', 'Status'];
    const rows = payments.map(p => [
      new Date(p.createdAt).toLocaleDateString('en-IN'),
      p.invoiceNumber,
      p.memberId?.userId ? `${p.memberId.userId.firstName} ${p.memberId.userId.lastName}` : p.memberId?.memberId || '',
      p.type, p.method, p.baseAmount || 0, p.cgst || 0, p.sgst || 0, p.amount || 0, p.status,
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `payments_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('CSV exported');
  };

  // Calculated stats
  const totalRevenue = revenue?.totalRevenue || 0;
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyData = (revenue?.monthlyRevenue || []).map(item => ({
    month: MONTH_NAMES[(item._id?.month || 1) - 1],
    total: item.total,
    count: item.count,
  }));
  const methodBreakdown = revenue?.byMethod || [];
  const completedPayments = payments.filter(p => p.status === 'completed');
  const pendingPayments = payments.filter(p => p.status === 'pending');
  const avgTransaction = completedPayments.length > 0 ? completedPayments.reduce((s, p) => s + (p.amount || 0), 0) / completedPayments.length : 0;
  const thisMonthTotal = revenue?.thisMonth?.revenue || 0;
  const lastMonthTotal = revenue?.lastMonth?.revenue || 0;
  const monthGrowth = revenue?.growthRate || 0;

  // Pie chart data for type breakdown
  const typeBreakdown = useMemo(() => {
    const map = {};
    payments.forEach(p => { const t = p.type || 'other'; map[t] = (map[t] || 0) + (p.amount || 0); });
    return Object.entries(map).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }));
  }, [payments]);

  return (
    <Box sx={{ pb: 5 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>Financial Ledger</Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mt: 0.25, fontSize: '0.8rem' }}>Track all financial transactions and revenue</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Button variant="outlined" size="small" startIcon={<FileDownload fontSize="small" />} onClick={exportCSV}
            sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', fontWeight: 600, borderRadius: '8px', fontSize: '0.85rem', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
            Export CSV
          </Button>
          <Button variant="outlined" size="small" startIcon={<Refresh fontSize="small" />} onClick={() => { fetchPayments(); paymentAPI.getRevenue().then(r => setRevenue(r.data.data)); }}
            sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', fontWeight: 600, borderRadius: '8px', fontSize: '0.85rem', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
            Refresh
          </Button>
          <Button variant="contained" startIcon={<Add fontSize="small" />} onClick={openDialog}
            sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, textTransform: 'none', borderRadius: '8px', px: 2.5, py: 0.75, fontSize: '0.85rem', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
            Record Payment
          </Button>
        </Box>
      </Box>

      {/* Revenue Summary Cards */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        {[
          { icon: <AccountBalance sx={{ color: T.accentPurple, fontSize: 22 }} />, label: 'Total Revenue', value: `₹${totalRevenue.toLocaleString('en-IN')}` },
          { icon: <TrendingUp sx={{ color: T.success, fontSize: 22 }} />, label: 'This Month', value: `₹${thisMonthTotal.toLocaleString('en-IN')}`, sub: monthGrowth > 0 ? `+${monthGrowth}%` : `${monthGrowth}%`, subColor: monthGrowth >= 0 ? T.success : T.error },
          { icon: <CurrencyRupee sx={{ color: T.info, fontSize: 22 }} />, label: 'Avg Transaction', value: `₹${avgTransaction.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` },
          { icon: <PendingActions sx={{ color: T.warning, fontSize: 22 }} />, label: 'Pending', value: pendingPayments.length, sub: `₹${pendingPayments.reduce((s, p) => s + (p.amount || 0), 0).toLocaleString('en-IN')}`, subColor: T.warning },
          { icon: <Receipt sx={{ color: '#FFAB00', fontSize: 22 }} />, label: 'Total Transactions', value: totalCount },
          { icon: <CreditScore sx={{ color: T.success, fontSize: 22 }} />, label: 'Growth Rate', value: revenue?.growthRate ? `${revenue.growthRate > 0 ? '+' : ''}${revenue.growthRate.toFixed(1)}%` : '—', valColor: (revenue?.growthRate || 0) >= 0 ? T.success : T.error },
        ].map((item, idx) => (
          <Grid item xs={6} sm={4} md={2} key={idx}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 2, textAlign: 'center' }}>
                <Box sx={{ p: 1, bgcolor: T.inputBg, borderRadius: '8px', display: 'inline-flex', mb: 1, border: `1px solid ${T.border}` }}>{item.icon}</Box>
                <Typography variant="caption" sx={{ color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, fontSize: '0.65rem', display: 'block', mb: 0.5 }}>{item.label}</Typography>
                <Typography variant="h6" sx={{ fontWeight: 800, color: item.valColor || T.textMain, fontSize: '1.1rem' }}>{item.value}</Typography>
                {item.sub && <Typography variant="caption" sx={{ color: item.subColor || T.textMuted, fontWeight: 600 }}>{item.sub}</Typography>}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        <Grid item xs={12} md={5}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>Monthly Revenue Trend</Typography>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={T.accentPurple} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={T.accentPurple} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} vertical={false} />
                  <XAxis dataKey="month" stroke={T.textMuted} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke={T.textMuted} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <RTooltip cursor={{ stroke: T.border }} contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }} formatter={v => [`₹${v.toLocaleString('en-IN')}`, 'Revenue']} />
                  <Area type="monotone" dataKey="total" stroke={T.accentPurple} fillOpacity={1} fill="url(#colorRevenue)" strokeWidth={2} activeDot={{ r: 4, fill: T.cardBg, stroke: T.accentPurple, strokeWidth: 2 }} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>Revenue by Method</Typography>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={methodBreakdown} layout="vertical" margin={{ top: 0, right: 0, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={T.border} horizontal={false} />
                  <XAxis type="number" stroke={T.textMuted} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => `₹${(v / 1000).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="_id" stroke={T.textMuted} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={70} />
                  <RTooltip cursor={{ fill: T.inputBg }} contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }} formatter={v => [`₹${v.toLocaleString('en-IN')}`, 'Amount']} />
                  <Bar dataKey="total" fill={T.accentPurple} radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>By Type</Typography>
              {typeBreakdown.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={typeBreakdown} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value" stroke="none">
                      {typeBreakdown.map((_, i) => <Cell key={i} fill={pieColors[i % pieColors.length]} />)}
                    </Pie>
                    <RTooltip contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }} formatter={v => `₹${v.toLocaleString('en-IN')}`} />
                    <Legend iconType="circle" iconSize={8} formatter={(val) => <span style={{ color: T.textSub, fontSize: '0.7rem', textTransform: 'capitalize' }}>{val}</span>} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <Box sx={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Typography variant="body2" sx={{ color: T.textMuted }}>No data</Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Card sx={{ ...cardStyle, mb: 2.5 }}>
        <CardContent sx={{ p: 2, display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: T.textSub, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: 0.5, mr: 0.5 }}>Filters:</Typography>
          <TextField select size="small" value={methodFilter} onChange={(e) => { setMethodFilter(e.target.value); setPage(1); }}
            sx={{ ...darkInputStyle, minWidth: 140 }} SelectProps={{ MenuProps: darkMenuProps }}>
            <MenuItem value="">All Methods</MenuItem>
            {['cash', 'upi', 'card', 'net_banking', 'razorpay'].map(m => <MenuItem key={m} value={m}>{m.toUpperCase().replace(/_/g, ' ')}</MenuItem>)}
          </TextField>
          <TextField select size="small" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            sx={{ ...darkInputStyle, minWidth: 140 }} SelectProps={{ MenuProps: darkMenuProps }}>
            <MenuItem value="">All Statuses</MenuItem>
            {['completed', 'pending', 'failed', 'refunded'].map(s => <MenuItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</MenuItem>)}
          </TextField>
          <TextField size="small" type="date" label="From" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            InputLabelProps={{ shrink: true }} sx={{ ...darkInputStyle, minWidth: 140 }} />
          <TextField size="small" type="date" label="To" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            InputLabelProps={{ shrink: true }} sx={{ ...darkInputStyle, minWidth: 140 }} />
          {(methodFilter || statusFilter || dateFrom || dateTo) && (
            <Button size="small" onClick={() => { setMethodFilter(''); setStatusFilter(''); setDateFrom(''); setDateTo(''); setPage(1); }}
              sx={{ color: T.error, textTransform: 'none', fontWeight: 600, fontSize: '0.8rem' }}>Clear All</Button>
          )}
        </CardContent>
      </Card>

      {/* Payment Table */}
      <Card sx={cardStyle}>
        {loading && <LinearProgress sx={{ '& .MuiLinearProgress-bar': { bgcolor: T.accentPurple } }} />}
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {['Date', 'Invoice', 'Member', 'Type', 'Method', 'Base', 'GST', 'Total', 'Status', ''].map(head => (
                  <TableCell key={head || 'action'} align={['Base', 'GST', 'Total'].includes(head) ? 'right' : head === '' ? 'center' : 'left'}
                    sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${T.border}`, py: 1.5 }}>
                    {head}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {payments.length === 0 && !loading ? (
                <TableRow><TableCell colSpan={10} align="center" sx={{ py: 6, color: T.textMuted, borderBottom: 'none' }}>No payments found matching criteria.</TableCell></TableRow>
              ) : payments.map((p) => (
                <TableRow key={p._id} sx={{ '&:hover': { bgcolor: T.hoverBg }, cursor: 'pointer' }} onClick={() => openReceipt(p)}>
                  <TableCell sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                    {new Date(p.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                  </TableCell>
                  <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace', fontSize: '0.8rem', color: T.textSub }}>{p.invoiceNumber}</Typography>
                  </TableCell>
                  <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Avatar sx={{ width: 24, height: 24, fontSize: '0.6rem', bgcolor: '#252528', border: `1px solid ${T.border}` }}>
                        {p.memberId?.userId?.firstName?.[0]}
                      </Avatar>
                      <Typography variant="body2" sx={{ color: T.textMain, fontSize: '0.85rem', fontWeight: 500 }}>
                        {p.memberId?.userId ? `${p.memberId.userId.firstName} ${p.memberId.userId.lastName}` : p.memberId?.memberId || '—'}
                      </Typography>
                    </Box>
                  </TableCell>
                  <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Chip label={p.type?.replace(/_/g, ' ')} size="small" sx={{ fontSize: '0.65rem', height: 22, textTransform: 'capitalize', bgcolor: T.inputBg, color: T.textSub, border: `1px solid ${T.border}` }} />
                  </TableCell>
                  <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Chip label={p.method?.toUpperCase()} size="small" sx={{ fontSize: '0.65rem', height: 22, fontWeight: 700, bgcolor: `${methodColors[p.method] || T.textMuted}15`, color: methodColors[p.method] || T.textMuted }} />
                  </TableCell>
                  <TableCell align="right" sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>₹{(p.baseAmount || 0).toLocaleString('en-IN')}</TableCell>
                  <TableCell align="right" sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>₹{((p.cgst || 0) + (p.sgst || 0)).toLocaleString('en-IN')}</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>₹{(p.amount || 0).toLocaleString('en-IN')}</TableCell>
                  <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Chip label={p.status} size="small" sx={{ fontWeight: 700, fontSize: '0.65rem', height: 22, textTransform: 'uppercase',
                      bgcolor: p.status === 'completed' ? 'rgba(16,185,129,0.1)' : p.status === 'pending' ? 'rgba(245,158,11,0.1)' : p.status === 'refunded' ? 'rgba(59,130,246,0.1)' : 'rgba(239,68,68,0.1)',
                      color: p.status === 'completed' ? T.success : p.status === 'pending' ? T.warning : p.status === 'refunded' ? T.info : T.error
                    }} />
                  </TableCell>
                  <TableCell align="center" sx={{ borderBottom: `1px solid ${T.border}` }}>
                    <Tooltip title="View Receipt">
                      <IconButton size="small" onClick={(e) => { e.stopPropagation(); openReceipt(p); }}
                        sx={{ color: T.textMuted, '&:hover': { color: T.accentPurple } }}>
                        <Visibility sx={{ fontSize: 16 }} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        {totalPages > 1 && (
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, borderTop: `1px solid ${T.border}` }}>
            <Typography variant="caption" sx={{ color: T.textMuted }}>Showing page {page} of {totalPages} ({totalCount} records)</Typography>
            <Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)} shape="rounded"
              sx={{ '& .MuiPaginationItem-root': { color: T.textSub, fontWeight: 600, fontSize: '0.85rem' }, '& .MuiPaginationItem-root:hover': { bgcolor: T.hoverBg }, '& .Mui-selected': { bgcolor: T.accentLight + ' !important', color: T.accentPurple, border: `1px solid ${T.accentPurple}33` } }} />
          </Box>
        )}
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>Record Payment</DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={2.5} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField select fullWidth label="Select Member" value={form.memberId} onChange={(e) => handleFormChange('memberId', e.target.value)} required sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {members.map(m => <MenuItem key={m._id} value={m._id}>{m.memberId} — {m.userId?.firstName} {m.userId?.lastName} {m.currentPlan ? `(${m.currentPlan.name})` : ''}</MenuItem>)}
              </TextField>
            </Grid>

            {/* Show remaining days info */}
            {form.memberId && (() => {
              const selMember = members.find(m => m._id === form.memberId);
              if (!selMember) return null;
              const subEnd = selMember.subscriptionEnd ? new Date(selMember.subscriptionEnd) : null;
              const now = new Date();
              const daysRemaining = subEnd ? Math.max(0, Math.ceil((subEnd - now) / (1000 * 60 * 60 * 24))) : 0;
              const isActive = selMember.subscriptionStatus === 'active' && daysRemaining > 0;
              return (
                <Grid item xs={12}>
                  <Card sx={{ bgcolor: isActive ? 'rgba(16, 185, 129, 0.06)' : 'rgba(245, 158, 11, 0.06)', border: `1px solid ${isActive ? T.success : T.warning}33`, boxShadow: 'none', borderRadius: '8px' }}>
                    <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5 }}>Current Membership Status</Typography>
                        <Chip label={selMember.subscriptionStatus?.toUpperCase()} size="small" sx={{ fontWeight: 700, fontSize: '0.6rem', height: 20,
                          bgcolor: isActive ? 'rgba(16,185,129,0.15)' : 'rgba(245,158,11,0.15)',
                          color: isActive ? T.success : T.warning }} />
                      </Box>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Current Plan</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{selMember.currentPlan?.name || 'None'}</Typography>
                      </Box>
                      {subEnd && (
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                          <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Expires</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: isActive ? T.success : T.error }}>
                            {subEnd.toLocaleDateString('en-IN')} ({daysRemaining > 0 ? `${daysRemaining} days left` : 'Expired'})
                          </Typography>
                        </Box>
                      )}
                      {isActive && daysRemaining > 0 && (
                        <Box sx={{ mt: 1, p: 1, borderRadius: '6px', bgcolor: 'rgba(99, 102, 241, 0.08)', border: `1px solid ${T.accentPurple}33` }}>
                          <Typography variant="body2" sx={{ color: T.accentPurple, fontSize: '0.8rem', fontWeight: 600 }}>
                            {daysRemaining} remaining days will be ADDED to the new subscription period
                          </Typography>
                        </Box>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              );
            })()}

            {/* Plan selection for subscription type */}
            {form.type === 'subscription' && (
              <Grid item xs={12}>
                <TextField select fullWidth label="Select Plan" value={form.planId} onChange={(e) => handleFormChange('planId', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                  <MenuItem value="">— Select a Plan —</MenuItem>
                  {(() => {
                    // Group plans by category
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
            )}

            {/* Show new expiry calculation */}
            {form.type === 'subscription' && form.memberId && form.planId && (() => {
              const selMember = members.find(m => m._id === form.memberId);
              const selPlan = plans.find(p => p._id === form.planId);
              if (!selMember || !selPlan) return null;
              const now = new Date();
              const subEnd = selMember.subscriptionEnd ? new Date(selMember.subscriptionEnd) : null;
              const daysRemaining = subEnd ? Math.max(0, Math.ceil((subEnd - now) / (1000 * 60 * 60 * 24))) : 0;
              const hasRemaining = daysRemaining > 0 && selMember.subscriptionStatus === 'active';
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
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.success }}>+{daysRemaining} days</Typography>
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
              <TextField fullWidth label="Amount (₹)" type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required sx={darkInputStyle}
                helperText={form.type === 'subscription' && form.planId ? 'Auto-calculated from plan. Override if needed.' : ''}
                FormHelperTextProps={{ sx: { color: T.textMuted, fontSize: '0.7rem' } }} />
            </Grid>
            <Grid item xs={6}>
              <TextField select fullWidth label="Method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {['cash', 'upi', 'card', 'net_banking', 'razorpay'].map(m => <MenuItem key={m} value={m}>{m.toUpperCase().replace(/_/g, ' ')}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField select fullWidth label="Transaction Type" value={form.type} onChange={(e) => handleFormChange('type', e.target.value)} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {['subscription', 'pos_sale', 'late_fee', 'manual'].map(t => <MenuItem key={t} value={t}>{t.replace(/_/g, ' ').toUpperCase()}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} sx={darkInputStyle} />
            </Grid>
            {form.amount && (
              <Grid item xs={12}>
                <Card sx={{ bgcolor: T.inputBg, border: `1px solid ${T.border}`, boxShadow: 'none' }}>
                  <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 700, display: 'block', mb: 1.5 }}>Tax Breakdown (18% GST)</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>Base Amount</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{(parseFloat(form.amount) / 1.18).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>CGST (9%)</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{((parseFloat(form.amount) - parseFloat(form.amount) / 1.18) / 2).toFixed(2)}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>SGST (9%)</Typography>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500 }}>₹{((parseFloat(form.amount) - parseFloat(form.amount) / 1.18) / 2).toFixed(2)}</Typography>
                    </Box>
                    <Divider sx={{ my: 1.5, borderColor: T.border }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain }}>Total Captured</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.success }}>₹{parseFloat(form.amount).toFixed(2)}</Typography>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            )}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button onClick={() => setDialog(false)} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!form.memberId || !form.amount}
            sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            Confirm Payment
          </Button>
        </DialogActions>
      </Dialog>

      {/* Receipt Detail Dialog */}
      <Dialog open={receiptDialog} onClose={() => setReceiptDialog(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1rem', pb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
          <Receipt sx={{ fontSize: 20 }} /> Payment Receipt
        </DialogTitle>
        {selectedPayment && (
          <DialogContent sx={{ pt: 3 }}>
            <Box sx={{ textAlign: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain }}>EQUINOXX FITNESS</Typography>
              <Typography variant="caption" sx={{ color: T.textMuted }}>Tax Invoice / Receipt</Typography>
            </Box>
            <Divider sx={{ borderColor: T.border, mb: 2 }} />
            {[
              { label: 'Invoice No.', value: selectedPayment.invoiceNumber },
              { label: 'Date', value: new Date(selectedPayment.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) },
              { label: 'Member', value: selectedPayment.memberId?.userId ? `${selectedPayment.memberId.userId.firstName} ${selectedPayment.memberId.userId.lastName}` : '—' },
              { label: 'Member ID', value: selectedPayment.memberId?.memberId || '—' },
              { label: 'Type', value: (selectedPayment.type || '').replace(/_/g, ' ').toUpperCase() },
              { label: 'Method', value: (selectedPayment.method || '').toUpperCase() },
            ].map((r, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75 }}>
                <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>{r.label}</Typography>
                <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500, fontSize: '0.85rem' }}>{r.value}</Typography>
              </Box>
            ))}
            <Divider sx={{ borderColor: T.border, my: 1.5, borderStyle: 'dashed' }} />
            {[
              { label: 'Base Amount', value: `₹${(selectedPayment.baseAmount || 0).toLocaleString('en-IN')}` },
              { label: 'CGST (9%)', value: `₹${(selectedPayment.cgst || 0).toFixed(2)}` },
              { label: 'SGST (9%)', value: `₹${(selectedPayment.sgst || 0).toFixed(2)}` },
            ].map((r, i) => (
              <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>{r.label}</Typography>
                <Typography variant="body2" sx={{ color: T.textMain, fontSize: '0.85rem' }}>{r.value}</Typography>
              </Box>
            ))}
            <Divider sx={{ borderColor: T.border, my: 1 }} />
            <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 1 }}>
              <Typography variant="body1" sx={{ fontWeight: 700, color: T.textMain }}>Total</Typography>
              <Typography variant="body1" sx={{ fontWeight: 700, color: T.success }}>₹{(selectedPayment.amount || 0).toLocaleString('en-IN')}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
              <Chip label={selectedPayment.status?.toUpperCase()} size="small"
                sx={{ fontWeight: 700, fontSize: '0.7rem',
                  bgcolor: selectedPayment.status === 'completed' ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.1)',
                  color: selectedPayment.status === 'completed' ? T.success : T.warning }} />
            </Box>
            {selectedPayment.description && (
              <Box sx={{ mt: 2, p: 1.5, bgcolor: T.inputBg, borderRadius: '8px', border: `1px solid ${T.border}` }}>
                <Typography variant="caption" sx={{ color: T.textMuted }}>Note:</Typography>
                <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.85rem' }}>{selectedPayment.description}</Typography>
              </Box>
            )}
          </DialogContent>
        )}
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2, justifyContent: 'center' }}>
          <Button variant="outlined" size="small" startIcon={<Receipt fontSize="small" />} onClick={handlePrintReceipt}
            sx={{ borderColor: T.border, color: T.textMain, textTransform: 'none', borderRadius: '8px', '&:hover': { borderColor: T.textSub, bgcolor: T.hoverBg } }}>
            Print Receipt
          </Button>
          <Button onClick={() => setReceiptDialog(false)} sx={{ color: T.textSub, textTransform: 'none' }}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
