import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Chip, Grid, Skeleton, Divider, Button,
  InputBase, Tabs, Tab,
} from '@mui/material';
import {
  Receipt, CreditCard, TrendingUp, ReceiptLong, Search, Download,
  FilterList, CheckCircle, Cancel, KeyboardArrowDown, KeyboardArrowUp,
} from '@mui/icons-material';
import { paymentAPI } from '../../services/api';

// ─── Design Tokens ───────────────────────────────────────────────────────────
const T = {
  mainBg:       '#09090b',
  cardBg:       '#1c1c1e',
  border:       '#27272a',
  textMain:     '#ffffff',
  textSub:      '#a1a1aa',
  textMuted:    '#71717a',
  accent:       '#FFC107',
  accentPurple: '#8b5cf6',
  success:      '#10b981',
  error:        '#ef4444',
  warning:      '#f59e0b',
  info:         '#3b82f6',
  iconBg:       '#252528',
  skeletonBg:   'rgba(255,255,255,0.06)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '14px', boxShadow: 'none' };

const methodColors = {
  cash: T.success, upi: T.accent, card: T.info, net_banking: T.warning, razorpay: '#FFAB00',
};

export default function ClientPayments() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [filterTab, setFilterTab] = useState(0); // 0=All, 1=Completed, 2=Failed
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    paymentAPI.list()
      .then(r => setPayments(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totalPaid = payments.filter(p => p.status === 'completed').reduce((s, p) => s + (p.amount || 0), 0);
  const totalGST = payments.filter(p => p.status === 'completed').reduce((s, p) => s + (p.cgst || 0) + (p.sgst || 0), 0);
  const avgPayment = payments.filter(p => p.status === 'completed').length > 0
    ? Math.round(totalPaid / payments.filter(p => p.status === 'completed').length) : 0;

  // Filter logic
  const filtered = payments.filter(p => {
    if (filterTab === 1 && p.status !== 'completed') return false;
    if (filterTab === 2 && p.status !== 'failed') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        (p.planId?.name || '').toLowerCase().includes(q) ||
        (p.type || '').toLowerCase().includes(q) ||
        (p.invoiceNumber || '').toLowerCase().includes(q) ||
        (p.method || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px' }}>
            Payments
          </Typography>
          <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>
            Your payment history and invoices
          </Typography>
        </Box>
        {!loading && payments.length > 0 && (
          <Chip
            label={`${payments.filter(p => p.status === 'completed').length} of ${payments.length} successful`}
            size="small"
            icon={<CheckCircle sx={{ fontSize: 14, color: `${T.success} !important` }} />}
            sx={{ height: 26, fontSize: '0.65rem', fontWeight: 600, bgcolor: `${T.success}08`, color: T.success, border: `1px solid ${T.success}25`, borderRadius: '6px' }}
          />
        )}
      </Box>

      {/* Summary KPI Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { title: 'TOTAL PAID', value: `₹${totalPaid.toLocaleString('en-IN')}`, icon: <TrendingUp sx={{ fontSize: 20 }} />, color: T.success, gradient: `${T.success}15` },
          { title: 'TRANSACTIONS', value: payments.length, icon: <ReceiptLong sx={{ fontSize: 20 }} />, color: T.accent, gradient: `${T.accent}15` },
          { title: 'TOTAL GST', value: `₹${totalGST.toLocaleString('en-IN')}`, icon: <Receipt sx={{ fontSize: 20 }} />, color: T.warning, gradient: `${T.warning}15` },
          { title: 'AVG. PAYMENT', value: `₹${avgPayment.toLocaleString('en-IN')}`, icon: <CreditCard sx={{ fontSize: 20 }} />, color: T.accentPurple, gradient: `${T.accentPurple}15` },
        ].map((kpi) => (
          <Grid item xs={6} sm={3} key={kpi.title}>
            <Card sx={{ ...cardStyle, height: '100%' }}>
              <CardContent sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                {loading ? (
                  <Box sx={{ width: '100%' }}>
                    <Skeleton width="50%" height={18} sx={{ bgcolor: T.skeletonBg }} />
                    <Skeleton width="40%" height={28} sx={{ bgcolor: T.skeletonBg, mt: 1 }} />
                  </Box>
                ) : (
                  <>
                    <Box>
                      <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, mb: 0.75, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.6 }}>
                        {kpi.title}
                      </Typography>
                      <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px', lineHeight: 1.1 }}>
                        {kpi.value}
                      </Typography>
                    </Box>
                    <Box sx={{
                      width: 40, height: 40, borderRadius: '10px',
                      background: `linear-gradient(135deg, ${kpi.color}20, ${kpi.color}08)`,
                      border: `1px solid ${kpi.color}20`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', color: kpi.color,
                    }}>
                      {kpi.icon}
                    </Box>
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Payment List */}
      <Card sx={cardStyle}>
        <CardContent sx={{ p: 0 }}>
          {/* Tabs + Search */}
          <Box sx={{ px: 2.5, pt: 2, pb: 0 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, mb: 2 }}>
              <Tabs
                value={filterTab}
                onChange={(_, v) => setFilterTab(v)}
                sx={{
                  minHeight: 32,
                  '& .MuiTab-root': {
                    color: T.textMuted, fontSize: '0.72rem', fontWeight: 600, textTransform: 'none',
                    minHeight: 32, px: 1.5, py: 0.5, borderRadius: '6px', mr: 0.5,
                    '&.Mui-selected': { color: T.accent, bgcolor: `${T.accent}10` },
                  },
                  '& .MuiTabs-indicator': { display: 'none' },
                }}
              >
                <Tab label={`All (${payments.length})`} />
                <Tab label={`Completed (${payments.filter(p => p.status === 'completed').length})`} />
                <Tab label={`Failed (${payments.filter(p => p.status === 'failed').length})`} />
              </Tabs>
              <Box sx={{
                display: 'flex', alignItems: 'center', gap: 0.75,
                bgcolor: T.iconBg, borderRadius: '8px', px: 1.25, py: 0.5, border: `1px solid ${T.border}`,
                minWidth: 180,
              }}>
                <Search sx={{ fontSize: 16, color: T.textMuted }} />
                <InputBase
                  placeholder="Search payments…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{ fontSize: '0.78rem', color: T.textMain, flex: 1, '& input::placeholder': { color: T.textMuted, opacity: 1 } }}
                />
              </Box>
            </Box>
          </Box>

          <Divider sx={{ borderColor: T.border }} />

          {loading ? (
            <Box sx={{ p: 2.5 }}>
              {[0,1,2].map(i => (
                <Skeleton key={i} variant="rounded" height={56} sx={{ bgcolor: T.skeletonBg, mb: 1.5, borderRadius: '8px' }} />
              ))}
            </Box>
          ) : filtered.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <Receipt sx={{ fontSize: 40, color: T.textMuted, mb: 1.5 }} />
              <Typography sx={{ color: T.textMuted, fontSize: '0.9rem' }}>
                {searchQuery ? 'No payments match your search' : 'No payments yet'}
              </Typography>
            </Box>
          ) : (
            filtered.map((p, i) => (
              <Box key={p._id}>
                <Box
                  onClick={() => setExpandedId(expandedId === p._id ? null : p._id)}
                  sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    px: 2.5, py: 2, cursor: 'pointer',
                    transition: 'background 0.15s',
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' },
                    bgcolor: expandedId === p._id ? 'rgba(255,255,255,0.03)' : 'transparent',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{
                      width: 38, height: 38, borderRadius: '10px',
                      bgcolor: p.status === 'completed' ? `${T.success}10` : `${T.error}10`,
                      border: `1px solid ${p.status === 'completed' ? T.success : T.error}20`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: p.status === 'completed' ? T.success : T.error,
                      flexShrink: 0,
                    }}>
                      {p.status === 'completed' ? <CheckCircle sx={{ fontSize: 18 }} /> : <Cancel sx={{ fontSize: 18 }} />}
                    </Box>
                    <Box>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem', textTransform: 'capitalize' }}>
                        {p.planId?.name || p.type?.replace(/_/g, ' ')}
                      </Typography>
                      {p.planId?.name && (
                        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem', textTransform: 'capitalize', display: 'block', lineHeight: 1.3 }}>
                          {p.type?.replace(/_/g, ' ')}
                        </Typography>
                      )}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 0.25 }}>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                          {new Date(p.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' })}
                        </Typography>
                        <Chip label={p.method?.toUpperCase()} size="small"
                          sx={{
                            height: 16, fontSize: '0.55rem', fontWeight: 700, borderRadius: '3px',
                            bgcolor: `${methodColors[p.method] || T.textMuted}15`,
                            color: methodColors[p.method] || T.textMuted,
                          }}
                        />
                      </Box>
                    </Box>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Box sx={{ textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: p.status === 'completed' ? T.success : T.error, fontSize: '0.9rem' }}>
                        ₹{(p.amount || 0).toLocaleString('en-IN')}
                      </Typography>
                      <Chip label={p.status} size="small"
                        sx={{
                          height: 18, fontSize: '0.55rem', fontWeight: 700, borderRadius: '4px', mt: 0.25,
                          bgcolor: p.status === 'completed' ? `${T.success}12` : `${T.error}12`,
                          color: p.status === 'completed' ? T.success : T.error,
                        }}
                      />
                    </Box>
                    {expandedId === p._id
                      ? <KeyboardArrowUp sx={{ fontSize: 18, color: T.textMuted }} />
                      : <KeyboardArrowDown sx={{ fontSize: 18, color: T.textMuted }} />
                    }
                  </Box>
                </Box>

                {/* Expanded Invoice Details */}
                {expandedId === p._id && (
                  <Box sx={{ mx: 2.5, mb: 2, p: 2, borderRadius: '10px', bgcolor: T.iconBg, border: `1px solid ${T.border}` }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.accent, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        Invoice Details
                      </Typography>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace', color: T.textMuted, fontSize: '0.68rem' }}>
                        #{p.invoiceNumber}
                      </Typography>
                    </Box>
                    {p.planId?.name && (
                      <Box sx={{ mb: 1.5, p: 1.25, borderRadius: '8px', bgcolor: `${T.accent}08`, border: `1px solid ${T.accent}20` }}>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, display: 'block', mb: 0.25 }}>Plan</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 700, color: T.accent, fontSize: '0.82rem' }}>{p.planId.name}</Typography>
                        {p.planId.tier && (
                          <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem', textTransform: 'uppercase' }}>{p.planId.tier} · ₹{(p.planId.totalPrice || 0).toLocaleString('en-IN')}</Typography>
                        )}
                      </Box>
                    )}
                    {[
                      { label: 'Base Amount', value: `₹${(p.baseAmount || 0).toLocaleString('en-IN')}` },
                      { label: 'CGST (9%)', value: `₹${(p.cgst || 0).toFixed(2)}` },
                      { label: 'SGST (9%)', value: `₹${(p.sgst || 0).toFixed(2)}` },
                    ].map(item => (
                      <Box key={item.label} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.78rem' }}>{item.label}</Typography>
                        <Typography variant="body2" sx={{ color: T.textMain, fontSize: '0.78rem' }}>{item.value}</Typography>
                      </Box>
                    ))}
                    <Divider sx={{ my: 1, borderColor: T.border }} />
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.textMain, fontSize: '0.82rem' }}>Total</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: T.success, fontSize: '0.82rem' }}>
                        ₹{(p.amount || 0).toLocaleString('en-IN')}
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem' }}>
                        HSN Code: 999723 · SAC: Fitness Services
                      </Typography>
                    </Box>
                  </Box>
                )}

                {i < filtered.length - 1 && <Divider sx={{ borderColor: T.border }} />}
              </Box>
            ))
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
