import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Skeleton, LinearProgress, Button,
  IconButton, Avatar, Fade, Collapse,
} from '@mui/material';
import {
  FitnessCenter, CreditCard,
  DirectionsRun, EmojiEvents, LocalFireDepartment,
  ArrowForward, ChevronLeft, ChevronRight,
  Schedule, TrendingUp, Bolt, WaterDrop, Timer,
  SelfImprovement, MonitorWeight, Favorite,
  WhatshotOutlined, StarBorder, Phone, CheckCircle,
  Close, School, Campaign, Event as EventIcon,
} from '@mui/icons-material';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RTooltip, ResponsiveContainer } from 'recharts';
import { dashboardAPI, bannerAPI } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

// ─── Design Tokens ───────────────────────────────────────────────────────────
const T = {
  mainBg:       '#09090b',
  cardBg:       '#1c1c1e',
  border:       '#27272a',
  textMain:     '#ffffff',
  textSub:      '#a1a1aa',
  textMuted:    '#71717a',
  accent:       '#FFC107',
  accentGreen:  '#10b981',
  accentBlue:   '#3b82f6',
  accentPurple: '#8b5cf6',
  error:        '#ef4444',
  warning:      '#f59e0b',
  iconBg:       '#252528',
  skeletonBg:   'rgba(255,255,255,0.06)',
};

const cardStyle = {
  bgcolor: T.cardBg,
  border: `1px solid ${T.border}`,
  borderRadius: '14px',
  boxShadow: 'none',
  transition: 'border-color 0.2s ease',
};

// ─── Motivational Quotes ─────────────────────────────────────────────────────
const quotes = [
  { text: "The only bad workout is the one that didn't happen.", author: 'Unknown' },
  { text: 'Push yourself because no one else is going to do it for you.', author: 'Unknown' },
  { text: 'Strength does not come from the body. It comes from the will.', author: 'Gandhi' },
  { text: "Your body can stand almost anything. It's your mind you have to convince.", author: 'Unknown' },
  { text: 'No pain, no gain. Shut up and train.', author: 'Unknown' },
  { text: "Fitness is not about being better than someone else. It's about being better than you used to be.", author: 'Khloe Kardashian' },
  { text: "Don't wish for a good body, work for it.", author: 'Unknown' },
  { text: "The hard days are the best because that's when champions are made.", author: 'Gabby Douglas' },
];

// ─── Quick Tip Generator ─────────────────────────────────────────────────────
const healthTips = [
  { icon: <WaterDrop sx={{ fontSize: 16 }} />, tip: 'Drink at least 3-4 litres of water daily', color: '#3b82f6' },
  { icon: <Timer sx={{ fontSize: 16 }} />, tip: 'Rest 60-90 seconds between sets', color: '#f59e0b' },
  { icon: <SelfImprovement sx={{ fontSize: 16 }} />, tip: 'Stretch for 10 mins before workout', color: '#10b981' },
  { icon: <MonitorWeight sx={{ fontSize: 16 }} />, tip: 'Track your weight weekly, not daily', color: '#8b5cf6' },
  { icon: <Favorite sx={{ fontSize: 16 }} />, tip: 'Sleep 7-8 hours for muscle recovery', color: '#ef4444' },
  { icon: <Bolt sx={{ fontSize: 16 }} />, tip: 'Consume protein within 30 mins post-workout', color: '#FFC107' },
];

// ─── GymBuddy Mascot for Client ──────────────────────────────────────────────
const GymBuddyClient = ({ onClose }) => {
  const [tipIndex, setTipIndex] = useState(0);
  const [visible, setVisible] = useState(true);
  const [bounce, setBounce] = useState(false);

  const tips = [
    "Welcome! I'm your GymBuddy! Tap me for tips! 💪",
    "Check your banners above for the latest gym offers!",
    "Track your streak — consistency is the key to results!",
    "Don't forget to hydrate! Aim for 3-4L water daily 💧",
    "Book a class to try something new this week!",
    "Your profile has all your subscription details!",
    "Need help? Submit a support ticket anytime!",
    "Rest days are just as important as gym days! 😴",
  ];

  useEffect(() => {
    const interval = setInterval(() => setBounce(b => !b), 2500);
    return () => clearInterval(interval);
  }, []);

  const nextTip = () => setTipIndex(i => (i + 1) % tips.length);

  if (!visible) return null;

  return (
    <Box sx={{
      position: 'fixed', bottom: 20, right: 20, zIndex: 1200,
      display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1,
    }}>
      <Fade in={true}>
        <Box sx={{
          px: 2, py: 1.5, bgcolor: '#1c1c1e', border: '1px solid #FFC10740',
          borderRadius: '14px 14px 4px 14px', maxWidth: 240,
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        }}>
          <Typography sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.5 }}>
            {tips[tipIndex]}
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mt: 0.75 }}>
            <Button size="small" onClick={nextTip} sx={{ fontSize: '0.6rem', color: '#FFC107', textTransform: 'none', fontWeight: 700, minWidth: 0, p: 0.25 }}>
              Next Tip →
            </Button>
          </Box>
        </Box>
      </Fade>
      <Box onClick={nextTip} sx={{
        cursor: 'pointer', position: 'relative',
        transform: bounce ? 'translateY(-3px)' : 'translateY(0)',
        transition: 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
        filter: 'drop-shadow(0 4px 16px rgba(255,193,7,0.25))',
      }}>
        <IconButton onClick={(e) => { e.stopPropagation(); setVisible(false); if (onClose) onClose(); }}
          sx={{ position: 'absolute', top: -6, right: -6, zIndex: 10, p: 0.25, bgcolor: '#1c1c1e', border: '1px solid #27272a', '&:hover': { bgcolor: '#333' } }}>
          <Close sx={{ fontSize: 10, color: '#a1a1aa' }} />
        </IconButton>
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width={64} height={64}>
          <ellipse cx="100" cy="100" rx="80" ry="80" fill="none" stroke="#FFC107" strokeWidth="6" strokeDasharray="20 10" opacity="0.25">
            <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="20s" repeatCount="indefinite"/>
          </ellipse>
          <ellipse cx="100" cy="140" rx="35" ry="45" fill="#e8e8e8"/>
          <path d="M75 110 Q100 95 125 110 L120 170 Q100 180 80 170 Z" fill="#f5f5f5" stroke="#ddd" strokeWidth="0.5"/>
          <line x1="100" y1="100" x2="100" y2="172" stroke="#FFC107" strokeWidth="3" opacity="0.8"/>
          <circle cx="100" cy="65" r="30" fill="#c08050"/>
          <ellipse cx="100" cy="48" rx="28" ry="18" fill="#5c3317"/>
          <ellipse cx="100" cy="46" rx="30" ry="12" fill="#FF6B00"/>
          <rect x="72" y="40" width="56" height="10" rx="5" fill="#FF6B00"/>
          <rect x="96" y="32" width="8" height="6" rx="3" fill="#FF6B00"/>
          <ellipse cx="90" cy="65" rx="4" ry="4" fill="#2a1a0a"/>
          <ellipse cx="110" cy="65" rx="4" ry="4" fill="#2a1a0a"/>
          <ellipse cx="91" cy="63.5" rx="1.5" ry="1.5" fill="white" opacity="0.8"/>
          <ellipse cx="111" cy="63.5" rx="1.5" ry="1.5" fill="white" opacity="0.8"/>
          <path d="M90 76 Q100 84 110 76" fill="none" stroke="#2a1a0a" strokeWidth="2" strokeLinecap="round"/>
          <g><animateTransform attributeName="transform" type="rotate" values="-10 65 115;10 65 115;-10 65 115" dur="1.5s" repeatCount="indefinite"/>
            <path d="M65 115 Q45 95 50 70" fill="none" stroke="#c08050" strokeWidth="10" strokeLinecap="round"/>
            <circle cx="50" cy="68" r="7" fill="#c08050"/>
          </g>
          <path d="M135 115 Q150 100 145 85" fill="none" stroke="#c08050" strokeWidth="10" strokeLinecap="round"/>
          <circle cx="145" cy="83" r="7" fill="#c08050"/>
          <rect x="136" y="68" width="18" height="5" rx="2" fill="#555"/>
          <rect x="134" y="64" width="6" height="13" rx="2" fill="#FFC107"/>
          <rect x="150" y="64" width="6" height="13" rx="2" fill="#FFC107"/>
          <rect x="85" y="172" width="12" height="18" rx="4" fill="#c08050"/>
          <rect x="103" y="172" width="12" height="18" rx="4" fill="#c08050"/>
          <ellipse cx="91" cy="192" rx="10" ry="5" fill="#FF6B00"/>
          <ellipse cx="109" cy="192" rx="10" ry="5" fill="#FF6B00"/>
          <g opacity="0.7"><animateTransform attributeName="transform" type="scale" values="1;1.2;1" dur="1s" repeatCount="indefinite" additive="sum" origin="35 55"/>
            <polygon points="40,48 44,56 38,54 42,62 36,52 42,54" fill="#FFC107"/></g>
        </svg>
      </Box>
    </Box>
  );
};

// ─── KPI Card ────────────────────────────────────────────────────────────────
const KPICard = ({ title, value, subtitle, icon, color, loading, onClick }) => (
  <Card sx={{ ...cardStyle, height: '100%', cursor: onClick ? 'pointer' : 'default', '&:hover': onClick ? { borderColor: `${color}50` } : {} }} onClick={onClick}>
    <CardContent sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
      {loading ? (
        <Box sx={{ width: '100%' }}>
          <Skeleton width="50%" height={18} sx={{ bgcolor: T.skeletonBg }} />
          <Skeleton width="30%" height={30} sx={{ bgcolor: T.skeletonBg, mt: 0.75 }} />
        </Box>
      ) : (
        <>
          <Box>
            <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, mb: 0.75, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.6 }}>
              {title}
            </Typography>
            <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px', lineHeight: 1.1 }}>
              {value}
            </Typography>
            {subtitle && (
              <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.6rem', mt: 0.25, display: 'block' }}>{subtitle}</Typography>
            )}
          </Box>
          <Box sx={{
            width: 40, height: 40, borderRadius: '10px',
            background: `linear-gradient(135deg, ${color}20, ${color}08)`,
            border: `1px solid ${color}20`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: color || T.accent,
          }}>
            {icon}
          </Box>
        </>
      )}
    </CardContent>
  </Card>
);

export default function ClientDashboard() {
  const { user, member } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [banners, setBanners] = useState([]);
  const [currentBanner, setCurrentBanner] = useState(0);
  const bannerTimerRef = useRef(null);
  const [showMascot, setShowMascot] = useState(true);

  // Daily quote (changes based on day-of-year)
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  const todayQuote = quotes[dayOfYear % quotes.length];
  const todayTips = [healthTips[dayOfYear % healthTips.length], healthTips[(dayOfYear + 3) % healthTips.length]];

  useEffect(() => {
    dashboardAPI.getMember()
      .then(r => setData(r.data.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    bannerAPI.getActive()
      .then(r => setBanners(r.data.data || []))
      .catch(() => {});
  }, []);

  // Auto-slide banners
  const startBannerTimer = useCallback(() => {
    if (bannerTimerRef.current) clearInterval(bannerTimerRef.current);
    bannerTimerRef.current = setInterval(() => {
      setBanners(prev => {
        if (prev.length <= 1) return prev;
        setCurrentBanner(c => (c + 1) % prev.length);
        return prev;
      });
    }, 4000);
  }, []);

  useEffect(() => {
    if (banners.length > 1) startBannerTimer();
    return () => { if (bannerTimerRef.current) clearInterval(bannerTimerRef.current); };
  }, [banners.length, startBannerTimer]);

  const goToBanner = (idx) => { setCurrentBanner(idx); startBannerTimer(); };
  const prevBanner = () => { goToBanner((currentBanner - 1 + banners.length) % banners.length); };
  const nextBanner = () => { goToBanner((currentBanner + 1) % banners.length); };

  const memberData = data?.member;
  const stats = data?.stats;
  const plan = memberData?.currentPlan;
  const pendingPlan = memberData?.pendingDowngrade;
  const daysLeft = stats?.daysRemaining || 0;
  const totalDays = plan?.duration || 30;
  const progress = totalDays > 0 ? Math.min(((totalDays - daysLeft) / totalDays) * 100, 100) : 0;

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? 'Good Morning' : greetingHour < 17 ? 'Good Afternoon' : 'Good Evening';
  const greetingEmoji = greetingHour < 12 ? '🌅' : greetingHour < 17 ? '☀️' : '🌙';

  // Calculate streak (consecutive days visited)
  const checkinDates = (data?.recentCheckins || []).map(c => new Date(c.checkInTime).toDateString());
  const uniqueDates = [...new Set(checkinDates)];
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 30; i++) {
    const checkDate = new Date(today);
    checkDate.setDate(today.getDate() - i);
    if (uniqueDates.includes(checkDate.toDateString())) {
      streak++;
    } else if (i > 0) break;
  }

  // This-week visits
  const weekAgo = new Date(today); weekAgo.setDate(today.getDate() - 6);
  const weekVisits = (data?.recentCheckins || []).filter(c => new Date(c.checkInTime) >= weekAgo).length;

  // Status badge
  const statusColor = memberData?.subscriptionStatus === 'active' ? T.accentGreen
    : memberData?.subscriptionStatus === 'trial' ? T.accentBlue
    : memberData?.subscriptionStatus === 'frozen' ? T.accentBlue
    : T.error;

  return (
    <Box>
      {/* ─── Welcome Header ─────────────────────────────────────────────── */}
      <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px' }}>
              {greeting}, {user?.firstName} {greetingEmoji}
            </Typography>
          </Box>
          <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </Typography>
        </Box>
        {!loading && memberData && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Chip
              icon={<CheckCircle sx={{ fontSize: 14, color: `${statusColor} !important` }} />}
              label={memberData?.subscriptionStatus?.replace(/_/g, ' ').toUpperCase() || 'N/A'}
              size="small"
              sx={{
                height: 26, fontSize: '0.65rem', fontWeight: 700, borderRadius: '6px',
                bgcolor: `${statusColor}12`, color: statusColor, border: `1px solid ${statusColor}30`,
              }}
            />
          </Box>
        )}
      </Box>

      {/* ─── Promotional Banner Carousel ─────────────────────────────── */}
      {banners.length > 0 && (
        <Card sx={{
          ...cardStyle, mb: 3, overflow: 'hidden', p: 0, position: 'relative',
          border: 'none', borderRadius: '16px',
          '& .banner-nav': { opacity: 0, transition: 'opacity 0.3s' },
          '&:hover .banner-nav': { opacity: 1 },
        }}>
          <Box sx={{ position: 'relative', width: '100%', height: { xs: 160, sm: 200, md: 220 }, overflow: 'hidden' }}>
            {banners.map((banner, idx) => (
              <Box key={banner._id} sx={{
                position: 'absolute', inset: 0,
                opacity: idx === currentBanner ? 1 : 0,
                transform: idx === currentBanner ? 'scale(1)' : (banner.animationStyle === 'zoom' ? 'scale(1.05)' : banner.animationStyle === 'slide' ? 'translateX(100%)' : 'scale(1.02)'),
                transition: banner.animationStyle === 'none' ? 'opacity 0.1s' : 'opacity 0.6s ease, transform 0.6s ease',
                backgroundImage: `url(${banner.imageUrl})`,
                backgroundSize: 'cover', backgroundPosition: 'center',
                bgcolor: banner.bgColor || '#FFE500',
                cursor: banner.linkUrl ? 'pointer' : 'default',
              }}
              onClick={() => {
                if (banner.linkUrl) {
                  bannerAPI.trackClick(banner._id).catch(() => {});
                  window.open(banner.linkUrl, '_blank');
                }
              }}>
                <Box sx={{
                  position: 'absolute', inset: 0,
                  background: `linear-gradient(90deg, rgba(0,0,0,${banner.overlayOpacity || 0.7}) 0%, rgba(0,0,0,0.25) 50%, transparent 100%)`,
                  display: 'flex', flexDirection: 'column', justifyContent: 'center',
                  px: { xs: 3, md: 5 }, py: 3,
                }}>
                  {/* Badge */}
                  {banner.badgeText && (
                    <Chip label={banner.badgeText} size="small" sx={{
                      position: 'absolute', top: 12, right: 12, height: 24, fontSize: '0.65rem', fontWeight: 700,
                      bgcolor: banner.badgeColor || T.accent, color: '#000', borderRadius: '8px',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    }} />
                  )}
                  {/* Banner type indicator */}
                  {banner.bannerType && banner.bannerType !== 'promotional' && (
                    <Chip label={banner.bannerType.charAt(0).toUpperCase() + banner.bannerType.slice(1)} size="small"
                      icon={banner.bannerType === 'tutorial' ? <School sx={{ fontSize: 12, color: '#fff !important' }} /> : banner.bannerType === 'event' ? <EventIcon sx={{ fontSize: 12, color: '#fff !important' }} /> : <Campaign sx={{ fontSize: 12, color: '#fff !important' }} />}
                      sx={{ width: 'fit-content', mb: 1, height: 22, fontSize: '0.6rem', fontWeight: 700, bgcolor: 'rgba(255,255,255,0.15)', color: '#fff', borderRadius: '6px', backdropFilter: 'blur(4px)', '& .MuiChip-icon': { color: '#fff' } }} />
                  )}
                  <Typography sx={{
                    color: '#fff', fontWeight: 800, fontSize: { xs: '1.3rem', sm: '1.6rem', md: '1.8rem' },
                    lineHeight: 1.2, mb: 0.5, maxWidth: '65%', textShadow: '0 2px 8px rgba(0,0,0,0.3)',
                  }}>{banner.title}</Typography>
                  {banner.subtitle && (
                    <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: { xs: '0.8rem', md: '0.95rem' }, maxWidth: '55%', mb: 1.5, lineHeight: 1.4 }}>
                      {banner.subtitle}
                    </Typography>
                  )}
                  {banner.linkUrl && (
                    <Button variant="contained" size="small"
                      sx={{ bgcolor: T.accent, color: '#000', fontWeight: 700, textTransform: 'none', borderRadius: '8px', px: 2.5, py: 0.75, fontSize: '0.8rem', width: 'fit-content', boxShadow: '0 4px 12px rgba(255,193,7,0.3)', '&:hover': { bgcolor: '#FFD54F' } }}>
                      {banner.linkText || 'Learn More'}
                    </Button>
                  )}
                </Box>
              </Box>
            ))}
            {banners.length > 1 && (
              <>
                <IconButton className="banner-nav" onClick={prevBanner} sx={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(0,0,0,0.5)', color: '#fff', p: 0.75, '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }, backdropFilter: 'blur(4px)' }}>
                  <ChevronLeft sx={{ fontSize: 22 }} />
                </IconButton>
                <IconButton className="banner-nav" onClick={nextBanner} sx={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', bgcolor: 'rgba(0,0,0,0.5)', color: '#fff', p: 0.75, '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }, backdropFilter: 'blur(4px)' }}>
                  <ChevronRight sx={{ fontSize: 22 }} />
                </IconButton>
              </>
            )}
            {banners.length > 1 && (
              <Box sx={{ position: 'absolute', bottom: 10, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 0.75, alignItems: 'center' }}>
                {banners.map((_, idx) => (
                  <Box key={idx} onClick={() => goToBanner(idx)} sx={{
                    width: idx === currentBanner ? 24 : 8, height: 8, borderRadius: 4,
                    bgcolor: idx === currentBanner ? T.accent : 'rgba(255,255,255,0.4)',
                    cursor: 'pointer', transition: 'all 0.3s ease',
                  }} />
                ))}
              </Box>
            )}
          </Box>
        </Card>
      )}

      {/* ─── Subscription Plan Card ──────────────────────────────────── */}
      <Card sx={{
        ...cardStyle, mb: 3, position: 'relative', overflow: 'hidden',
        background: `linear-gradient(135deg, ${T.accent}15, ${T.cardBg} 60%, ${T.accentPurple}08)`,
        borderColor: `${T.accent}30`,
      }}>
        <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
          {loading ? (
            <Box>
              <Skeleton width="40%" height={20} sx={{ bgcolor: T.skeletonBg }} />
              <Skeleton width="60%" height={32} sx={{ bgcolor: T.skeletonBg, mt: 1 }} />
              <Skeleton width="100%" height={8} sx={{ bgcolor: T.skeletonBg, mt: 2, borderRadius: 4 }} />
            </Box>
          ) : (
            <>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2.5, flexWrap: 'wrap', gap: 1.5 }}>
                <Box>
                  <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: 0.6, mb: 0.75 }}>
                    CURRENT PLAN
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px', lineHeight: 1.1 }}>
                    {plan?.name || 'No Plan'}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 0.75, mt: 1, flexWrap: 'wrap' }}>
                    <Chip label={plan?.tier?.toUpperCase() || 'N/A'} size="small"
                      sx={{ height: 22, fontSize: '0.6rem', fontWeight: 700, bgcolor: `${T.accent}15`, color: T.accent, borderRadius: '6px' }} />
                    {plan?.totalPrice && (
                      <Chip label={`₹${plan.totalPrice?.toLocaleString('en-IN')} / ${plan.durationType || 'month'}`} size="small"
                        sx={{ height: 22, fontSize: '0.6rem', fontWeight: 600, bgcolor: T.iconBg, color: T.textSub, borderRadius: '6px' }} />
                    )}
                  </Box>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="h3" sx={{ fontWeight: 800, color: daysLeft <= 7 ? T.error : daysLeft <= 15 ? T.warning : T.textMain, letterSpacing: '-1px', lineHeight: 1 }}>
                    {daysLeft}
                  </Typography>
                  <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem', fontWeight: 600, textTransform: 'uppercase' }}>
                    days left
                  </Typography>
                  {daysLeft <= 7 && daysLeft > 0 && (
                    <Typography variant="caption" sx={{ color: T.error, fontSize: '0.6rem', display: 'block', mt: 0.25, fontWeight: 700 }}>
                      ⚠ Expiring soon!
                    </Typography>
                  )}
                </Box>
              </Box>

              {/* Progress bar */}
              <Box sx={{ mb: 1.5 }}>
                <LinearProgress variant="determinate" value={progress}
                  sx={{
                    height: 6, borderRadius: 3, bgcolor: 'rgba(255,255,255,0.06)',
                    '& .MuiLinearProgress-bar': {
                      bgcolor: daysLeft <= 7 ? T.error : daysLeft <= 15 ? T.warning : T.accent,
                      borderRadius: 3,
                    },
                  }}
                />
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                  Started: {memberData?.subscriptionStart ? new Date(memberData.subscriptionStart).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                </Typography>
                <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                  Expires: {memberData?.subscriptionEnd ? new Date(memberData.subscriptionEnd).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                </Typography>
              </Box>

              {/* Pending plan change banner */}
              {pendingPlan && (
                <Box sx={{
                  mt: 2, p: 1.5, borderRadius: '10px',
                  bgcolor: `${T.accentBlue}08`, border: `1px solid ${T.accentBlue}25`,
                  display: 'flex', alignItems: 'center', gap: 1.5,
                }}>
                  <Schedule sx={{ fontSize: 18, color: T.accentBlue }} />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="caption" sx={{ color: T.accentBlue, fontWeight: 700, fontSize: '0.65rem', textTransform: 'uppercase' }}>
                      Next Plan Queued
                    </Typography>
                    <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.75rem' }}>
                      <strong style={{ color: T.textMain }}>{pendingPlan.name}</strong> activates after current plan ends
                    </Typography>
                  </Box>
                </Box>
              )}

              {/* Plan features pills */}
              {(plan?.features || []).length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mt: 2 }}>
                  {plan.features.filter(f => f.included !== false).slice(0, 5).map((f, i) => (
                    <Chip key={i} label={f.name || f} size="small"
                      sx={{ height: 20, fontSize: '0.55rem', fontWeight: 600, bgcolor: 'rgba(255,255,255,0.04)', color: T.textMuted, borderRadius: '4px', border: `1px solid ${T.border}` }} />
                  ))}
                </Box>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* ─── KPI Cards ───────────────────────────────────────────────── */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {[
          { icon: <DirectionsRun sx={{ fontSize: 20 }} />, label: 'Total Visits', value: stats?.totalVisits || memberData?.totalVisits || 0, subtitle: 'since joining', color: T.accent, onClick: () => navigate('/client/profile') },
          { icon: <LocalFireDepartment sx={{ fontSize: 20 }} />, label: 'This Month', value: stats?.monthlyVisits || 0, subtitle: 'workouts', color: T.error },
          { icon: <WhatshotOutlined sx={{ fontSize: 20 }} />, label: 'Streak', value: `${streak} day${streak !== 1 ? 's' : ''}`, subtitle: streak >= 7 ? '🔥 On fire!' : streak >= 3 ? 'Keep going!' : 'Start today!', color: T.accentPurple },
          { icon: <Schedule sx={{ fontSize: 20 }} />, label: 'This Week', value: weekVisits, subtitle: 'check-ins', color: T.accentBlue },
        ].map((stat) => (
          <Grid item xs={6} md={3} key={stat.label}>
            <KPICard title={stat.label} value={stat.value} subtitle={stat.subtitle} icon={stat.icon} color={stat.color} loading={loading} onClick={stat.onClick} />
          </Grid>
        ))}
      </Grid>

      {/* ─── Daily Motivation + Health Tips ───────────────────────────── */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        {/* Quote of the Day */}
        <Grid item xs={12} md={7}>
          <Card sx={{
            ...cardStyle, height: '100%',
            background: `linear-gradient(135deg, ${T.accentPurple}10, ${T.cardBg} 70%)`,
            borderColor: `${T.accentPurple}20`,
          }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Box sx={{
                  width: 28, height: 28, borderRadius: '6px',
                  bgcolor: `${T.accentPurple}15`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <StarBorder sx={{ fontSize: 16, color: T.accentPurple }} />
                </Box>
                <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Quote of the Day
                </Typography>
              </Box>
              <Typography variant="body1" sx={{ color: T.textMain, fontWeight: 600, fontSize: '1rem', lineHeight: 1.6, fontStyle: 'italic', mb: 1.5 }}>
                &ldquo;{todayQuote.text}&rdquo;
              </Typography>
              <Typography variant="caption" sx={{ color: T.accentPurple, fontWeight: 700, fontSize: '0.7rem' }}>
                — {todayQuote.author}
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        {/* Health Tips */}
        <Grid item xs={12} md={5}>
          <Card sx={{ ...cardStyle, height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.accentGreen}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Bolt sx={{ fontSize: 16, color: T.accentGreen }} />
                </Box>
                <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Daily Tips
                </Typography>
              </Box>
              {todayTips.map((t, i) => (
                <Box key={i} sx={{
                  display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, mb: i < todayTips.length - 1 ? 1 : 0,
                  borderRadius: '10px', bgcolor: `${t.color}08`, border: `1px solid ${t.color}15`,
                }}>
                  <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: `${t.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: t.color, flexShrink: 0 }}>
                    {t.icon}
                  </Box>
                  <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.8rem', fontWeight: 500, lineHeight: 1.4 }}>
                    {t.tip}
                  </Typography>
                </Box>
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ─── Visit Activity Chart ────────────────────────────────────── */}
      {data?.recentCheckins?.length > 0 && (
        <Card sx={{ ...cardStyle, mb: 3 }}>
          <CardContent sx={{ p: 2.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.accent}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <TrendingUp sx={{ fontSize: 16, color: T.accent }} />
                </Box>
                <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Workout Activity
                </Typography>
              </Box>
              <Chip label={`${data.recentCheckins.length} sessions`} size="small"
                sx={{ height: 22, fontSize: '0.6rem', fontWeight: 600, bgcolor: T.iconBg, color: T.textMuted, borderRadius: '6px' }} />
            </Box>
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={(data.recentCheckins || []).slice(0, 14).reverse().map(c => ({
                date: new Date(c.checkInTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
                hrs: c.checkOutTime ? parseFloat(((new Date(c.checkOutTime) - new Date(c.checkInTime)) / 3600000).toFixed(1)) : 1,
              }))}>
                <defs>
                  <linearGradient id="colorHrs" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={T.accent} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={T.accent} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" stroke={T.textMuted} tick={{ fontSize: 10, fill: T.textMuted }} axisLine={false} tickLine={false} />
                <YAxis stroke={T.textMuted} tick={{ fontSize: 10, fill: T.textMuted }} axisLine={false} tickLine={false} />
                <RTooltip
                  contentStyle={{ backgroundColor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: 10, color: T.textMain, fontSize: '0.8rem' }}
                  formatter={v => [`${v} hrs`, 'Duration']}
                />
                <Area type="monotone" dataKey="hrs" stroke={T.accent} fill="url(#colorHrs)" strokeWidth={2.5} dot={{ r: 3, fill: T.accent, stroke: T.cardBg, strokeWidth: 2 }} activeDot={{ r: 5 }} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* ─── Quick Actions ───────────────────────────────────────────── */}
      <Card sx={{ ...cardStyle, mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5, mb: 2 }}>
            Quick Actions
          </Typography>
          <Grid container spacing={1.5}>
            {[
              { label: 'View Payments', icon: <CreditCard sx={{ fontSize: 20 }} />, color: T.accentGreen, path: '/client/payments' },
              { label: 'Get Help', icon: <EmojiEvents sx={{ fontSize: 20 }} />, color: T.accentBlue, path: '/client/help' },
              { label: 'My Profile', icon: <Avatar sx={{ width: 22, height: 22, fontSize: '0.6rem', bgcolor: T.accentPurple }}>{user?.firstName?.[0]}</Avatar>, color: T.accentPurple, path: '/client/profile' },
              { label: 'Call Gym', icon: <Phone sx={{ fontSize: 20 }} />, color: T.accent, href: 'tel:+919703128877' },
            ].map((action) => (
              <Grid item xs={6} sm={3} key={action.label}>
                <Box
                  onClick={() => action.href ? window.open(action.href) : navigate(action.path)}
                  sx={{
                    p: 2, borderRadius: '12px', textAlign: 'center', cursor: 'pointer',
                    bgcolor: `${action.color}06`, border: `1px solid ${action.color}15`,
                    transition: 'all 0.2s ease',
                    '&:hover': { bgcolor: `${action.color}12`, borderColor: `${action.color}30`, transform: 'translateY(-2px)' },
                  }}
                >
                  <Box sx={{ width: 44, height: 44, borderRadius: '12px', bgcolor: `${action.color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: action.color, mx: 'auto', mb: 1 }}>
                    {action.icon}
                  </Box>
                  <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem' }}>
                    {action.label}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </CardContent>
      </Card>

      {/* ─── Recent Payments ─────────────────────────────────────────── */}
      <Grid container spacing={2}>
        <Grid item xs={12}>
          <Card sx={{ ...cardStyle, height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box sx={{ width: 28, height: 28, borderRadius: '6px', bgcolor: `${T.accentGreen}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <CreditCard sx={{ fontSize: 16, color: T.accentGreen }} />
                  </Box>
                  <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    Recent Payments
                  </Typography>
                </Box>
                <Button size="small" endIcon={<ArrowForward sx={{ fontSize: 14 }} />}
                  onClick={() => navigate('/client/payments')}
                  sx={{ color: T.accent, fontSize: '0.7rem', fontWeight: 600, textTransform: 'none', minWidth: 0, p: 0.5 }}>
                  View All
                </Button>
              </Box>
              {(!data?.recentPayments || data.recentPayments.length === 0) ? (
                <Box sx={{ textAlign: 'center', py: 3 }}>
                  <CreditCard sx={{ fontSize: 36, color: T.textMuted, mb: 1 }} />
                  <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.8rem' }}>No recent payments</Typography>
                </Box>
              ) : (
                data.recentPayments.slice(0, 4).map((p, i) => (
                  <Box key={p._id} sx={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    py: 1.5, borderBottom: i < Math.min(data.recentPayments.length, 4) - 1 ? `1px solid ${T.border}` : 'none',
                  }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{
                        width: 36, height: 36, borderRadius: '10px',
                        bgcolor: `${T.accentGreen}10`, border: `1px solid ${T.accentGreen}20`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.accentGreen, flexShrink: 0,
                      }}>
                        <CreditCard sx={{ fontSize: 16 }} />
                      </Box>
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.82rem' }}>
                          {p.planId?.name || p.type?.replace(/_/g, ' ')}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                          {new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · {p.method?.toUpperCase()}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: T.accentGreen, fontSize: '0.85rem' }}>
                      ₹{p.amount?.toLocaleString('en-IN')}
                    </Typography>
                  </Box>
                ))
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* ─── Gym Contact Card ────────────────────────────────────────── */}
      <Card sx={{ ...cardStyle, mt: 3, background: `linear-gradient(135deg, ${T.cardBg}, ${T.accent}05)` }}>
        <CardContent sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1.5 }}>
            <Box>
              <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: 0.5, mb: 0.5 }}>
                Need Help?
              </Typography>
              <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.78rem' }}>
                Contact us for any queries or support
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button size="small" variant="outlined" onClick={() => navigate('/client/help')}
                sx={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'none', borderColor: T.border, color: T.textSub, borderRadius: '8px', '&:hover': { borderColor: T.accent, color: T.accent } }}>
                Submit Ticket
              </Button>
              <Button size="small" variant="outlined" component="a" href="tel:+919703128877"
                sx={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'none', borderColor: T.border, color: T.textSub, borderRadius: '8px', '&:hover': { borderColor: T.accent, color: T.accent } }}>
                Call Us
              </Button>
            </Box>
          </Box>
        </CardContent>
      </Card>

      {/* ─── GymBuddy Mascot (floating helper) ───────────────────────── */}
      {showMascot && <GymBuddyClient onClose={() => setShowMascot(false)} />}
    </Box>
  );
}
