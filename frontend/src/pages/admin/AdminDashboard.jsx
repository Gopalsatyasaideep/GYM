import { useState, useEffect } from 'react';
import {
  Box, Grid, Card, CardContent, Typography, Chip, LinearProgress,
  Skeleton, Stack, Button
} from '@mui/material';
import {
  People, TrendingUp, FitnessCenter, Warning,
  DirectionsRun, Add, NotificationsActive, ErrorOutline,
  AccessTime, Payment, EventBusy,
} from '@mui/icons-material';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { dashboardAPI, paymentAPI, subscriptionAPI } from '../../services/api';
import toast from 'react-hot-toast';

// ─── Design Tokens (Jobsly Dark Theme - Compact) ──────────────────────────────
const T = {
  mainBg:         '#09090b', // Global background
  cardBg:         '#1c1c1e', // Card background
  border:         '#27272a', // Subtle dark borders
  textMain:       '#ffffff',
  textSub:        '#a1a1aa',
  textMuted:      '#71717a',
  accent:   '#FFC107', // Indigo accent (matches sidebar badge)
  accentGreen:    '#10b981', // Success green
  accentBlue:     '#3b82f6',
  error:          '#ef4444',
  warning:        '#f59e0b',
  iconBg:         '#252528', // Background for icons inside cards
  skeletonBg:     'rgba(255, 255, 255, 0.06)',
};

const cardStyle = {
  height: '100%',
  bgcolor: T.cardBg,
  border: `1px solid ${T.border}`,
  borderRadius: '12px',
  boxShadow: 'none', // Flat design
  position: 'relative',
  overflow: 'hidden'
};

const KPICard = ({ title, value, icon, subtitle, trend, loading }) => (
  <Card sx={cardStyle}>
    <CardContent sx={{ p: 2.5, display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      {loading ? (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Skeleton width="40%" height={24} sx={{ bgcolor: T.skeletonBg }} />
            <Skeleton variant="rectangular" width={36} height={36} sx={{ borderRadius: 2, bgcolor: T.skeletonBg }} />
          </Box>
          <Skeleton width="60%" height={36} sx={{ mt: 2, bgcolor: T.skeletonBg }} />
          <Skeleton width="40%" sx={{ mt: 1, bgcolor: T.skeletonBg }} />
        </>
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* Left Side: Text Data */}
          <Box>
            <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, mb: 1, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {title}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.5px' }}>
                {value}
              </Typography>
              {trend !== undefined && (
                <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: trend >= 0 ? T.accentGreen : T.error }}>
                  {trend > 0 ? '+' : ''}{trend}%
                </Typography>
              )}
            </Box>
            {subtitle && (
              <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.75, fontSize: '0.7rem' }}>
                {subtitle}
              </Typography>
            )}
          </Box>
          
          {/* Right Side: Square Icon */}
          <Box sx={{
            width: 36, height: 36, borderRadius: '8px',
            bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: T.accentPurple
          }}>
            {icon}
          </Box>
        </Box>
      )}
    </CardContent>
  </Card>
);

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [dashRes, revRes] = await Promise.all([
        dashboardAPI.getAdmin(),
        paymentAPI.getRevenue(),
      ]);
      setData(dashRes.data.data);
      setRevenue(revRes.data.data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleManualRenew = async (memberId) => {
    try {
      await subscriptionAPI.renew({ memberId });
      toast.success('Membership manually renewed for next phase!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to manually renew membership');
    }
  };

  const kpis = data?.kpis || {};
  const monthlyChartData = (revenue?.monthlyRevenue || []).map(item => ({
    name: MONTH_NAMES[item._id.month - 1],
    revenue: item.total,
    count: item.count,
  }));

  const hourlyData = (data?.hourlyCheckins || []).map(item => ({
    hour: `${item._id}:00`,
    checkins: item.count,
  }));

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
    return `₹${val}`;
  };

  return (
    <Box sx={{ bgcolor: T.mainBg, minHeight: '100%', pb: 5 }}>
      
      {/* Header Area */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>
            Command Center
          </Typography>
          <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.8rem', mt: 0.25 }}>
            Overview of your facility's performance
          </Typography>
        </Box>
        <Button 
          variant="contained" 
          startIcon={<Add fontSize="small" />}
          sx={{ 
            bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, 
            textTransform: 'none', borderRadius: '8px', px: 2, py: 0.75,
            fontSize: '0.8rem', boxShadow: 'none',
            '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' }
          }}
        >
          New Report
        </Button>
      </Box>

      {/* Primary KPI Cards */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Total Members"
            value={kpis.totalMembers || 0}
            icon={<People sx={{ fontSize: 18 }} />}
            subtitle={`${kpis.newMembersThisMonth || 0} joined this month`}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Monthly Revenue"
            value={formatCurrency(kpis.monthRevenue || 0)}
            icon={<TrendingUp sx={{ fontSize: 18 }} />}
            trend={revenue?.growthRate}
            subtitle={`Today: ${formatCurrency(kpis.todayRevenue || 0)}`}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Active Today"
            value={kpis.activeInGym || 0}
            icon={<DirectionsRun sx={{ fontSize: 18 }} />}
            subtitle={`${kpis.todayCheckins || 0} total check-ins`}
            loading={loading}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <KPICard
            title="Dunning Actions"
            value={kpis.pendingDunning || 0}
            icon={<Warning sx={{ fontSize: 18, color: T.warning }} />}
            subtitle={`${kpis.expiredMembers || 0} expired memberships`}
            loading={loading}
          />
        </Grid>
      </Grid>

      {/* Charts Row */}
      <Grid container spacing={2.5} sx={{ mb: 2.5 }}>
        
        {/* Revenue Chart */}
        <Grid item xs={12} md={8}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Financial Trajectory
              </Typography>
              <Box sx={{ height: 280 }}>
                {loading ? (
                  <Skeleton variant="rectangular" height={280} sx={{ borderRadius: 2, bgcolor: T.skeletonBg }} />
                ) : (
                  <ResponsiveContainer>
                    <AreaChart data={monthlyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={T.accentPurple} stopOpacity={0.3} />
                          <stop offset="100%" stopColor={T.accentPurple} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={T.border} vertical={false} />
                      <XAxis dataKey="name" stroke={T.textMuted} fontSize={11} tickLine={false} axisLine={false} dy={10} />
                      <YAxis stroke={T.textMuted} fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`} />
                      <Tooltip
                        cursor={{ stroke: T.border }}
                        contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }}
                        itemStyle={{ color: T.accentPurple, fontWeight: '600' }}
                        formatter={(val) => [`₹${val.toLocaleString('en-IN')}`, 'Revenue']}
                      />
                      <Area type="monotone" dataKey="revenue" stroke={T.accentPurple} fill="url(#revenueGradient)" strokeWidth={2} activeDot={{ r: 4, fill: T.cardBg, stroke: T.accentPurple, strokeWidth: 2 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Daily Traffic */}
        <Grid item xs={12} md={4}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Daily Traffic
              </Typography>
              <Box sx={{ height: 220 }}>
                {loading ? (
                  <Skeleton variant="rectangular" height={220} sx={{ borderRadius: 2, bgcolor: T.skeletonBg }} />
                ) : (
                  <ResponsiveContainer>
                    <BarChart data={hourlyData} barSize={8} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                      <Tooltip cursor={{ fill: T.iconBg }} contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '8px', color: T.textMain, fontSize: '0.8rem' }} />
                      <Bar dataKey="checkins" fill={T.accentPurple} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Box>
              <Typography variant="h5" sx={{ textAlign: 'center', fontWeight: 700, color: T.textMain, mt: 2 }}>
                {kpis.todayCheckins || 0} <Typography component="span" variant="body2" sx={{ color: T.textMuted, fontWeight: 500 }}>Reps Today</Typography>
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Lower Row: Dunning & Roster Status */}
      <Grid container spacing={2.5}>
        
        {/* Payment Alerts */}
        <Grid item xs={12}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                <NotificationsActive sx={{ fontSize: 18, color: T.warning }} />
                <Typography variant="body2" sx={{ fontWeight: 600, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Payment Alerts
                </Typography>
              </Box>
              {(() => {
                const alerts = data?.paymentAlerts;
                if (!alerts) return <Typography variant="body2" sx={{ color: T.textMuted, py: 2, textAlign: 'center', fontSize: '0.8rem' }}>Loading alerts...</Typography>;
                const allAlerts = [
                  ...(alerts.overdue || []).map(m => ({ member: m, urgency: 'Overdue', color: T.error, icon: <ErrorOutline sx={{ fontSize: 16 }} /> })),
                  ...(alerts.dueToday || []).map(m => ({ member: m, urgency: 'Due Today', color: T.error, icon: <EventBusy sx={{ fontSize: 16 }} /> })),
                  ...(alerts.dueIn1Day || []).map(m => ({ member: m, urgency: 'Due Tomorrow', color: T.warning, icon: <AccessTime sx={{ fontSize: 16 }} /> })),
                  ...(alerts.dueIn2Days || []).map(m => ({ member: m, urgency: 'Due in 2 Days', color: T.warning, icon: <AccessTime sx={{ fontSize: 16 }} /> })),
                  ...(alerts.dueIn3Days || []).map(m => ({ member: m, urgency: 'Due in 3 Days', color: T.accentBlue, icon: <Payment sx={{ fontSize: 16 }} /> })),
                  ...(alerts.declined || []).map(p => ({ payment: p, urgency: 'Payment Declined', color: T.error, icon: <ErrorOutline sx={{ fontSize: 16 }} /> })),
                ];
                if (allAlerts.length === 0) return <Typography variant="body2" sx={{ color: T.textMuted, py: 4, textAlign: 'center', fontSize: '0.8rem' }}>No payment alerts. All accounts are in good standing.</Typography>;
                return (
                  <Grid container spacing={1.5}>
                    {/* Alert summary chips */}
                    <Grid item xs={12}>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 1 }}>
                        {alerts.overdue?.length > 0 && <Chip label={`${alerts.overdue.length} Overdue`} size="small" sx={{ bgcolor: 'rgba(239,68,68,0.1)', color: T.error, fontWeight: 700, fontSize: '0.7rem', height: 24 }} />}
                        {alerts.dueToday?.length > 0 && <Chip label={`${alerts.dueToday.length} Due Today`} size="small" sx={{ bgcolor: 'rgba(239,68,68,0.1)', color: T.error, fontWeight: 700, fontSize: '0.7rem', height: 24 }} />}
                        {(alerts.dueIn1Day?.length || 0) + (alerts.dueIn2Days?.length || 0) + (alerts.dueIn3Days?.length || 0) > 0 && (
                          <Chip label={`${(alerts.dueIn1Day?.length || 0) + (alerts.dueIn2Days?.length || 0) + (alerts.dueIn3Days?.length || 0)} Due Soon`} size="small" sx={{ bgcolor: 'rgba(245,158,11,0.1)', color: T.warning, fontWeight: 700, fontSize: '0.7rem', height: 24 }} />
                        )}
                        {alerts.declined?.length > 0 && <Chip label={`${alerts.declined.length} Declined`} size="small" sx={{ bgcolor: 'rgba(239,68,68,0.1)', color: T.error, fontWeight: 700, fontSize: '0.7rem', height: 24 }} />}
                      </Box>
                    </Grid>
                    {/* Alert list */}
                    <Grid item xs={12}>
                      <Stack spacing={0}>
                        {allAlerts.slice(0, 8).map((alert, index) => {
                          const name = alert.member
                            ? `${alert.member.userId?.firstName || ''} ${alert.member.userId?.lastName || ''}`
                            : `${alert.payment?.memberId?.userId?.firstName || ''} ${alert.payment?.memberId?.userId?.lastName || ''}`;
                          const planName = alert.member?.currentPlan?.name || '';
                          const phone = alert.member?.userId?.phone || alert.payment?.memberId?.userId?.phone || '';
                          const amount = alert.member?.currentPlan?.totalPrice;
                          return (
                            <Box key={index} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5, borderBottom: index < Math.min(allAlerts.length, 8) - 1 ? `1px solid ${T.border}` : 'none' }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <Box sx={{ color: alert.color }}>{alert.icon}</Box>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{name.trim() || 'Unknown'}</Typography>
                                  <Typography variant="caption" sx={{ color: T.textMuted }}>
                                    {planName}{planName && phone ? ' · ' : ''}{phone}
                                  </Typography>
                                </Box>
                              </Box>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {amount && <Typography variant="caption" sx={{ color: T.textSub, fontWeight: 600 }}>₹{amount.toLocaleString('en-IN')}</Typography>}
                                <Chip label={alert.urgency} size="small" sx={{ bgcolor: `${alert.color}15`, color: alert.color, fontWeight: 700, fontSize: '0.65rem', height: 22, borderRadius: '6px' }} />
                              </Box>
                            </Box>
                          );
                        })}
                      </Stack>
                    </Grid>
                  </Grid>
                );
              })()}
            </CardContent>
          </Card>
        </Grid>

        {/* Expired & Unpaid Queue */}
        {data?.paymentAlerts?.expiredQueue?.length > 0 && (
          <Grid item xs={12}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2.5 }}>
                  <Warning sx={{ fontSize: 18, color: T.error }} />
                  <Typography variant="body2" sx={{ fontWeight: 600, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Expired & Unpaid Renewals Queue
                  </Typography>
                </Box>
                <Stack spacing={0}>
                  {data.paymentAlerts.expiredQueue.map((member, index) => {
                    const name = `${member.userId?.firstName || ''} ${member.userId?.lastName || ''}`;
                    const planName = member.currentPlan?.name || '';
                    const phone = member.userId?.phone || '';
                    const amount = member.currentPlan?.totalPrice;
                    return (
                      <Box key={member._id} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1.5, borderBottom: index < data.paymentAlerts.expiredQueue.length - 1 ? `1px solid ${T.border}` : 'none' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                          <Box sx={{ color: T.error }}><EventBusy sx={{ fontSize: 16 }} /></Box>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{name.trim() || 'Unknown'}</Typography>
                            <Typography variant="caption" sx={{ color: T.textMuted }}>
                              {planName}{planName && phone ? ' · ' : ''}{phone}
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          {amount && <Typography variant="caption" sx={{ color: T.textSub, fontWeight: 600 }}>₹{amount.toLocaleString('en-IN')}</Typography>}
                          <Button
                            variant="contained"
                            size="small"
                            onClick={() => handleManualRenew(member._id)}
                            sx={{
                              bgcolor: 'rgba(16, 185, 129, 0.1)', color: T.accentGreen, fontWeight: 700,
                              textTransform: 'none', borderRadius: '6px', px: 1.5, py: 0.25, fontSize: '0.7rem',
                              boxShadow: 'none', '&:hover': { bgcolor: 'rgba(16, 185, 129, 0.2)', boxShadow: 'none' }
                            }}
                          >
                            Renew (Physical)
                          </Button>
                        </Box>
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        )}

        {/* Action Required */}
        <Grid item xs={12} md={6}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 2, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Action Required
              </Typography>
              {(data?.recentDunning || []).length === 0 ? (
                <Typography variant="body2" sx={{ color: T.textMuted, py: 4, textAlign: 'center', fontSize: '0.8rem' }}>
                  All accounts are currently in good standing.
                </Typography>
              ) : (
                <Stack spacing={0}>
                  {data.recentDunning.slice(0, 4).map((log, index) => (
                    <Box key={log._id} sx={{ 
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', 
                      py: 1.5, borderBottom: index !== 3 ? `1px solid ${T.border}` : 'none' 
                    }}>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>
                          {log.memberId?.userId?.firstName} {log.memberId?.userId?.lastName}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.textMuted }}>
                          {log.stageName?.replace(/_/g, ' ')}
                        </Typography>
                      </Box>
                      <Chip label={`Day ${log.stage === 1 ? 0 : log.stage === 2 ? 3 : log.stage === 3 ? 7 : 14}`}
                        sx={{ 
                          bgcolor: 'rgba(99, 102, 241, 0.1)', color: T.accentPurple, 
                          fontWeight: 700, borderRadius: '6px', height: '22px', fontSize: '0.7rem' 
                        }}
                      />
                    </Box>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Facility Roster Progress */}
        <Grid item xs={12} md={6}>
          <Card sx={cardStyle}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 3, color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                Facility Roster
              </Typography>
              <Stack spacing={2.5}>
                {[
                  { label: 'Active Disciples', value: kpis.activeMembers, total: kpis.totalMembers, color: T.accentPurple },
                  { label: 'Trial Runs', value: kpis.trialMembers, total: kpis.totalMembers, color: T.accentBlue },
                  { label: 'Grace Period', value: kpis.graceMembers, total: kpis.totalMembers, color: T.warning },
                  { label: 'Expired', value: kpis.expiredMembers, total: kpis.totalMembers, color: T.error },
                ].map((item) => (
                  <Box key={item.label}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.75 }}>
                      <Typography variant="body2" sx={{ color: T.textMain, fontWeight: 500, fontSize: '0.8rem' }}>{item.label}</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMuted, fontSize: '0.8rem' }}>
                        {item.total ? ((item.value / item.total) * 100).toFixed(0) : 0}%
                      </Typography>
                    </Box>
                    <LinearProgress
                      variant="determinate"
                      value={item.total ? (item.value / item.total) * 100 : 0}
                      sx={{
                        height: 6, borderRadius: '4px',
                        bgcolor: T.iconBg, // Dark track
                        '& .MuiLinearProgress-bar': { bgcolor: item.color, borderRadius: '4px' },
                      }}
                    />
                  </Box>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Grid>

      </Grid>
    </Box>
  );
}