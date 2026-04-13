import { useState, useEffect, useRef } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Button, TextField, Dialog,
  DialogTitle, DialogContent, DialogActions, IconButton, Chip, Switch,
  FormControlLabel, Skeleton, Alert, Snackbar, MenuItem, LinearProgress,
  Tabs, Tab, Tooltip, Slider, Badge, Fade,
} from '@mui/material';
import {
  Add, Edit, Delete, Visibility, VisibilityOff, DragIndicator,
  Image as ImageIcon, Close, ArrowUpward, ArrowDownward,
  Upload, Link as LinkIcon, ContentCopy, PushPin, PushPinOutlined,
  BarChart, TrendingUp, TouchApp, Visibility as ViewIcon,
  Campaign, Event, LocalOffer, School, EmojiPeople, Celebration,
  Mouse, FilterList, Analytics,
} from '@mui/icons-material';
import { bannerAPI } from '../../services/api';

const T = {
  mainBg: '#09090b',
  cardBg: '#1c1c1e',
  border: '#27272a',
  textMain: '#ffffff',
  textSub: '#a1a1aa',
  textMuted: '#71717a',
  accent: '#FFC107',
  success: '#10b981',
  error: '#ef4444',
  warning: '#f59e0b',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  iconBg: '#252528',
  skeletonBg: 'rgba(255,255,255,0.06)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };

const emptyBanner = {
  title: '', subtitle: '', description: '', imageUrl: '', linkUrl: '', linkText: 'Learn More',
  bgColor: '#FFE500', textColor: '#000000', overlayOpacity: 0.6, isActive: true,
  targetAudience: 'all', bannerType: 'promotional', badgeText: '', badgeColor: '#FFC107',
  animationStyle: 'fade', isPinned: false, startDate: '', endDate: '',
};

const BANNER_TYPE_META = {
  promotional: { icon: <Campaign sx={{ fontSize: 14 }} />, label: 'Promo', color: T.accent },
  announcement: { icon: <Celebration sx={{ fontSize: 14 }} />, label: 'Announce', color: T.blue },
  event: { icon: <Event sx={{ fontSize: 14 }} />, label: 'Event', color: T.purple },
  offer: { icon: <LocalOffer sx={{ fontSize: 14 }} />, label: 'Offer', color: T.success },
  tutorial: { icon: <School sx={{ fontSize: 14 }} />, label: 'Tutorial', color: '#f97316' },
  welcome: { icon: <EmojiPeople sx={{ fontSize: 14 }} />, label: 'Welcome', color: '#ec4899' },
};

// ─── GymBuddy Mascot SVG – inline animated character based on the sporty kid design ───
const GymBuddyMascot = ({ message, size = 120, onClick, mood = 'happy' }) => {
  const [bounce, setBounce] = useState(false);
  const [showMsg, setShowMsg] = useState(!!message);

  useEffect(() => {
    const interval = setInterval(() => setBounce(b => !b), 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { setShowMsg(!!message); }, [message]);

  return (
    <Box onClick={onClick} sx={{ position: 'relative', cursor: onClick ? 'pointer' : 'default', display: 'inline-flex', flexDirection: 'column', alignItems: 'center' }}>
      {showMsg && message && (
        <Fade in={showMsg}>
          <Box sx={{
            position: 'relative', mb: 1, px: 2, py: 1, bgcolor: T.cardBg, border: `1px solid ${T.accent}40`,
            borderRadius: '12px 12px 12px 2px', maxWidth: 220,
            boxShadow: `0 4px 20px ${T.accent}15`,
            '&:after': {
              content: '""', position: 'absolute', bottom: -6, left: 12,
              width: 0, height: 0, borderLeft: '6px solid transparent', borderRight: '6px solid transparent',
              borderTop: `6px solid ${T.accent}40`,
            },
          }}>
            <Typography sx={{ color: T.textMain, fontSize: '0.72rem', fontWeight: 600, lineHeight: 1.4 }}>
              {message}
            </Typography>
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); setShowMsg(false); }}
              sx={{ position: 'absolute', top: -6, right: -6, p: 0.25, bgcolor: T.cardBg, border: `1px solid ${T.border}`, '&:hover': { bgcolor: T.iconBg } }}>
              <Close sx={{ fontSize: 10, color: T.textMuted }} />
            </IconButton>
          </Box>
        </Fade>
      )}
      <Box sx={{
        width: size, height: size,
        transform: bounce ? 'translateY(-4px)' : 'translateY(0)',
        transition: 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
        filter: 'drop-shadow(0 4px 12px rgba(255,193,7,0.2))',
      }}>
        <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width={size} height={size}>
          {/* Ring behind */}
          <ellipse cx="100" cy="100" rx="80" ry="80" fill="none" stroke={T.accent} strokeWidth="6" strokeDasharray="20 10" opacity="0.3">
            <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="20s" repeatCount="indefinite"/>
          </ellipse>
          {/* Body */}
          <ellipse cx="100" cy="140" rx="35" ry="45" fill="#e8e8e8"/>
          {/* Jacket stripe */}
          <path d="M75 110 Q100 95 125 110 L120 170 Q100 180 80 170 Z" fill="#f5f5f5" stroke="#ddd" strokeWidth="0.5"/>
          <line x1="100" y1="100" x2="100" y2="172" stroke="#FFC107" strokeWidth="3" opacity="0.8"/>
          {/* Head */}
          <circle cx="100" cy="65" r="30" fill="#c08050"/>
          {/* Hair */}
          <ellipse cx="100" cy="48" rx="28" ry="18" fill="#5c3317"/>
          {/* Cap */}
          <ellipse cx="100" cy="46" rx="30" ry="12" fill="#FF6B00"/>
          <rect x="72" y="40" width="56" height="10" rx="5" fill="#FF6B00"/>
          <rect x="96" y="32" width="8" height="6" rx="3" fill="#FF6B00"/>
          {/* Eyes */}
          <ellipse cx="90" cy="65" rx="4" ry={mood === 'happy' ? '4' : '3'} fill="#2a1a0a"/>
          <ellipse cx="110" cy="65" rx="4" ry={mood === 'happy' ? '4' : '3'} fill="#2a1a0a"/>
          <ellipse cx="91" cy="63.5" rx="1.5" ry="1.5" fill="white" opacity="0.8"/>
          <ellipse cx="111" cy="63.5" rx="1.5" ry="1.5" fill="white" opacity="0.8"/>
          {/* Smile */}
          {mood === 'happy' && <path d="M90 76 Q100 84 110 76" fill="none" stroke="#2a1a0a" strokeWidth="2" strokeLinecap="round"/>}
          {mood === 'wink' && <>
            <path d="M88 76 Q100 86 112 76" fill="none" stroke="#2a1a0a" strokeWidth="2" strokeLinecap="round"/>
            <line x1="106" y1="64" x2="114" y2="64" stroke="#2a1a0a" strokeWidth="2.5" strokeLinecap="round"/>
          </>}
          {mood === 'thinking' && <path d="M92 78 Q100 76 108 78" fill="none" stroke="#2a1a0a" strokeWidth="2" strokeLinecap="round"/>}
          {/* Left arm (waving) */}
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-10 65 115;10 65 115;-10 65 115" dur="1.5s" repeatCount="indefinite"/>
            <path d="M65 115 Q45 95 50 70" fill="none" stroke="#c08050" strokeWidth="10" strokeLinecap="round"/>
            <circle cx="50" cy="68" r="7" fill="#c08050"/>
          </g>
          {/* Right arm (holding dumbbell) */}
          <path d="M135 115 Q150 100 145 85" fill="none" stroke="#c08050" strokeWidth="10" strokeLinecap="round"/>
          <circle cx="145" cy="83" r="7" fill="#c08050"/>
          {/* Dumbbell */}
          <rect x="136" y="68" width="18" height="5" rx="2" fill="#555"/>
          <rect x="134" y="64" width="6" height="13" rx="2" fill="#FFC107"/>
          <rect x="150" y="64" width="6" height="13" rx="2" fill="#FFC107"/>
          {/* Legs */}
          <rect x="85" y="172" width="12" height="18" rx="4" fill="#c08050"/>
          <rect x="103" y="172" width="12" height="18" rx="4" fill="#c08050"/>
          {/* Shoes */}
          <ellipse cx="91" cy="192" rx="10" ry="5" fill="#FF6B00"/>
          <ellipse cx="109" cy="192" rx="10" ry="5" fill="#FF6B00"/>
          {/* Energy spark */}
          <g opacity="0.7">
            <animateTransform attributeName="transform" type="scale" values="1;1.2;1" dur="1s" repeatCount="indefinite" additive="sum" origin="35 55"/>
            <polygon points="40,48 44,56 38,54 42,62 36,52 42,54" fill="#FFC107"/>
          </g>
        </svg>
      </Box>
    </Box>
  );
};

const getMascotMessage = (bannersCount, activeCount) => {
  if (bannersCount === 0) return "👋 Hey Coach! Let's create your first banner to engage your members!";
  if (activeCount === 0) return "⚠️ No active banners! Enable some to keep clients informed.";
  if (activeCount >= 5) return "🔥 Great job! You have tons of active banners engaging members!";
  return `💪 ${activeCount} banner${activeCount > 1 ? 's' : ''} live! Keep the energy up!`;
};

// ─── Analytics Mini Cards ─────────────────────────────────────────────────────
const AnalyticsMiniCard = ({ icon, label, value, color, subtitle }) => (
  <Box sx={{
    p: 2, borderRadius: '12px', bgcolor: `${color}08`, border: `1px solid ${color}18`,
    display: 'flex', alignItems: 'center', gap: 1.5, flex: 1, minWidth: 150,
  }}>
    <Box sx={{
      width: 38, height: 38, borderRadius: '10px', bgcolor: `${color}15`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', color, flexShrink: 0,
    }}>
      {icon}
    </Box>
    <Box>
      <Typography sx={{ color: T.textMain, fontWeight: 800, fontSize: '1.1rem', lineHeight: 1.1 }}>{value}</Typography>
      <Typography sx={{ color: T.textMuted, fontSize: '0.62rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5 }}>{label}</Typography>
      {subtitle && <Typography sx={{ color: `${color}`, fontSize: '0.58rem', fontWeight: 700 }}>{subtitle}</Typography>}
    </Box>
  </Box>
);

export default function BannersPage() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyBanner);
  const [saving, setSaving] = useState(false);
  const [snack, setSnack] = useState({ open: false, message: '', severity: 'success' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imageMode, setImageMode] = useState('upload');
  const [tabIndex, setTabIndex] = useState(0);
  const [analytics, setAnalytics] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [dialogTab, setDialogTab] = useState(0);
  const fileInputRef = useRef(null);

  const fetchBanners = async () => {
    try {
      const [bannersRes, analyticsRes] = await Promise.all([
        bannerAPI.getAll(),
        bannerAPI.getAnalytics().catch(() => null),
      ]);
      setBanners(bannersRes.data.data);
      if (analyticsRes) setAnalytics(analyticsRes.data.data);
    } catch { }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchBanners(); }, []);

  const openCreate = () => {
    setForm(emptyBanner);
    setEditing(null);
    setImageMode('upload');
    setDialogTab(0);
    setDialogOpen(true);
  };

  const openEdit = (banner) => {
    setForm({
      title: banner.title || '',
      subtitle: banner.subtitle || '',
      description: banner.description || '',
      imageUrl: banner.imageUrl || '',
      linkUrl: banner.linkUrl || '',
      linkText: banner.linkText || 'Learn More',
      bgColor: banner.bgColor || '#FFE500',
      textColor: banner.textColor || '#000000',
      overlayOpacity: banner.overlayOpacity ?? 0.6,
      isActive: banner.isActive !== false,
      isPinned: banner.isPinned || false,
      targetAudience: banner.targetAudience || 'all',
      bannerType: banner.bannerType || 'promotional',
      badgeText: banner.badgeText || '',
      badgeColor: banner.badgeColor || '#FFC107',
      animationStyle: banner.animationStyle || 'fade',
      startDate: banner.startDate ? banner.startDate.slice(0, 10) : '',
      endDate: banner.endDate ? banner.endDate.slice(0, 10) : '',
    });
    setEditing(banner);
    setImageMode(banner.imageUrl ? 'url' : 'upload');
    setDialogTab(0);
    setDialogOpen(true);
  };

  const handleImageFile = async (file) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const { data } = await bannerAPI.uploadImage(file);
      setForm(prev => ({ ...prev, imageUrl: data.url }));
      setSnack({ open: true, message: 'Image uploaded!', severity: 'success' });
    } catch (err) {
      setSnack({ open: true, message: err.response?.data?.error || 'Upload failed', severity: 'error' });
    } finally { setUploadingImage(false); }
  };

  const handleSave = async () => {
    if (!form.title || !form.imageUrl) {
      setSnack({ open: true, message: 'Title and Image are required', severity: 'error' });
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      };
      if (editing) {
        await bannerAPI.update(editing._id, payload);
        setSnack({ open: true, message: 'Banner updated!', severity: 'success' });
      } else {
        await bannerAPI.create(payload);
        setSnack({ open: true, message: 'Banner created!', severity: 'success' });
      }
      setDialogOpen(false);
      fetchBanners();
    } catch (err) {
      setSnack({ open: true, message: err.response?.data?.error || 'Failed to save', severity: 'error' });
    } finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    try {
      await bannerAPI.delete(id);
      setSnack({ open: true, message: 'Banner deleted', severity: 'success' });
      setDeleteConfirm(null);
      fetchBanners();
    } catch { setSnack({ open: true, message: 'Failed to delete', severity: 'error' }); }
  };

  const handleToggle = async (banner) => {
    try { await bannerAPI.toggle(banner._id); fetchBanners(); }
    catch { setSnack({ open: true, message: 'Failed to toggle', severity: 'error' }); }
  };

  const handlePin = async (banner) => {
    try { await bannerAPI.pin(banner._id); fetchBanners(); }
    catch { setSnack({ open: true, message: 'Failed to pin', severity: 'error' }); }
  };

  const handleDuplicate = async (banner) => {
    try {
      await bannerAPI.duplicate(banner._id);
      setSnack({ open: true, message: 'Banner duplicated!', severity: 'success' });
      fetchBanners();
    } catch { setSnack({ open: true, message: 'Failed to duplicate', severity: 'error' }); }
  };

  const moveBanner = async (index, direction) => {
    const newBanners = [...banners];
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= newBanners.length) return;
    [newBanners[index], newBanners[swapIdx]] = [newBanners[swapIdx], newBanners[index]];
    const orders = newBanners.map((b, i) => ({ id: b._id, position: i }));
    try { await bannerAPI.reorder(orders); fetchBanners(); } catch { }
  };

  const filteredBanners = filterType === 'all' ? banners : banners.filter(b => b.bannerType === filterType);
  const activeCount = banners.filter(b => b.isActive).length;
  const mascotMsg = getMascotMessage(banners.length, activeCount);

  return (
    <Box>
      {/* ─── Header with Mascot ──────────────────────────────────────── */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.5 }}>
          <GymBuddyMascot size={80} mood={activeCount > 0 ? 'happy' : 'thinking'} message={mascotMsg} />
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.5px' }}>
              Banner Manager
            </Typography>
            <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>
              Create & manage promotional banners with analytics tracking
            </Typography>
          </Box>
        </Box>
        <Button variant="contained" startIcon={<Add />} onClick={openCreate}
          sx={{
            bgcolor: T.accent, color: '#000', fontWeight: 600, textTransform: 'none',
            borderRadius: '10px', px: 3, boxShadow: 'none', flexShrink: 0,
            '&:hover': { bgcolor: '#FFD54F', boxShadow: 'none' },
          }}>
          Add Banner
        </Button>
      </Box>

      {/* ─── Analytics Overview ──────────────────────────────────────── */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 3, flexWrap: 'wrap' }}>
        <AnalyticsMiniCard icon={<ImageIcon sx={{ fontSize: 18 }} />} label="Total Banners" value={analytics?.totalBanners || banners.length} color={T.accent} />
        <AnalyticsMiniCard icon={<Visibility sx={{ fontSize: 18 }} />} label="Active" value={analytics?.activeBanners || activeCount} color={T.success} subtitle={`${analytics?.inactiveBanners || banners.length - activeCount} inactive`} />
        <AnalyticsMiniCard icon={<ViewIcon sx={{ fontSize: 18 }} />} label="Impressions" value={(analytics?.totalImpressions || 0).toLocaleString()} color={T.blue} />
        <AnalyticsMiniCard icon={<TouchApp sx={{ fontSize: 18 }} />} label="Clicks" value={(analytics?.totalClicks || 0).toLocaleString()} color={T.purple} subtitle={`${analytics?.avgCTR || 0}% CTR`} />
      </Box>

      {/* ─── Filter Tabs ─────────────────────────────────────────────── */}
      <Box sx={{ display: 'flex', gap: 0.5, mb: 2.5, flexWrap: 'wrap', alignItems: 'center' }}>
        <FilterList sx={{ fontSize: 16, color: T.textMuted, mr: 0.5 }} />
        {[{ key: 'all', label: 'All' }, ...Object.entries(BANNER_TYPE_META).map(([k, v]) => ({ key: k, label: v.label, icon: v.icon, color: v.color }))].map(f => (
          <Chip key={f.key} label={f.label} icon={f.icon} size="small" onClick={() => setFilterType(f.key)}
            sx={{
              height: 26, fontSize: '0.65rem', fontWeight: 600, borderRadius: '6px', cursor: 'pointer',
              bgcolor: filterType === f.key ? (f.color || T.accent) + '20' : T.iconBg,
              color: filterType === f.key ? (f.color || T.accent) : T.textMuted,
              border: filterType === f.key ? `1px solid ${(f.color || T.accent)}40` : `1px solid transparent`,
              '&:hover': { bgcolor: (f.color || T.accent) + '15' },
            }} />
        ))}
      </Box>

      {/* ─── Live Preview Strip ──────────────────────────────────────── */}
      {banners.filter(b => b.isActive).length > 0 && (
        <Card sx={{ ...cardStyle, mb: 3, overflow: 'hidden' }}>
          <CardContent sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography variant="body2" sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                🔴 Live Preview (Client View)
              </Typography>
              <Chip label={`${banners.filter(b => b.isActive).length} active`} size="small"
                sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, borderRadius: '4px', bgcolor: `${T.success}15`, color: T.success }} />
            </Box>
            <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 1, '&::-webkit-scrollbar': { height: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: T.border, borderRadius: 2 } }}>
              {banners.filter(b => b.isActive).map(b => {
                const typeMeta = BANNER_TYPE_META[b.bannerType] || BANNER_TYPE_META.promotional;
                return (
                  <Box key={b._id} sx={{
                    minWidth: 340, height: 160, borderRadius: '12px', overflow: 'hidden', position: 'relative', flexShrink: 0,
                    backgroundImage: `url(${b.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center',
                    bgcolor: b.bgColor,
                  }}>
                    <Box sx={{
                      position: 'absolute', inset: 0,
                      background: `linear-gradient(90deg, rgba(0,0,0,${b.overlayOpacity || 0.6}) 0%, transparent 100%)`,
                      display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 2.5,
                    }}>
                      {b.badgeText && (
                        <Chip label={b.badgeText} size="small" sx={{
                          position: 'absolute', top: 10, right: 10, height: 22, fontSize: '0.6rem', fontWeight: 700,
                          bgcolor: b.badgeColor || T.accent, color: '#000', borderRadius: '6px',
                        }} />
                      )}
                      {b.isPinned && (
                        <PushPin sx={{ position: 'absolute', top: 10, left: 10, fontSize: 16, color: T.accent, transform: 'rotate(45deg)' }} />
                      )}
                      <Chip icon={typeMeta.icon} label={typeMeta.label} size="small" sx={{
                        width: 'fit-content', mb: 1, height: 20, fontSize: '0.55rem', fontWeight: 700,
                        bgcolor: `${typeMeta.color}30`, color: '#fff', borderRadius: '4px',
                        '& .MuiChip-icon': { color: '#fff', fontSize: 12 },
                      }} />
                      <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: '1.05rem', mb: 0.25, textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
                        {b.title}
                      </Typography>
                      {b.subtitle && <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.72rem' }}>{b.subtitle}</Typography>}
                      {b.linkUrl && (
                        <Button size="small" sx={{
                          mt: 1, bgcolor: T.accent, color: '#000', fontWeight: 700, fontSize: '0.65rem',
                          textTransform: 'none', borderRadius: '6px', px: 1.5, py: 0.25, width: 'fit-content',
                          '&:hover': { bgcolor: '#FFD54F' },
                        }}>{b.linkText || 'Learn More'}</Button>
                      )}
                    </Box>
                  </Box>
                );
              })}
            </Box>
          </CardContent>
        </Card>
      )}

      {/* ─── Banner List ─────────────────────────────────────────────── */}
      {loading ? (
        <Grid container spacing={2}>
          {[0, 1, 2].map(i => (
            <Grid item xs={12} key={i}>
              <Skeleton variant="rounded" height={100} sx={{ bgcolor: T.skeletonBg, borderRadius: '12px' }} />
            </Grid>
          ))}
        </Grid>
      ) : filteredBanners.length === 0 ? (
        <Card sx={{ ...cardStyle, textAlign: 'center', py: 8 }}>
          <CardContent>
            <GymBuddyMascot size={100} mood="wink" message={filterType !== 'all' ? 'No banners match this filter. Try a different one!' : null} />
            <Typography sx={{ color: T.textMuted, mb: 1, mt: 2 }}>
              {filterType !== 'all' ? `No ${filterType} banners found` : 'No banners yet'}
            </Typography>
            <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.8rem', mb: 3 }}>
              {filterType !== 'all' ? 'Change the filter or create a new banner' : 'Create promotional banners that will appear on the client dashboard'}
            </Typography>
            <Button variant="outlined" startIcon={<Add />} onClick={openCreate}
              sx={{ color: T.accent, borderColor: T.accent, textTransform: 'none', borderRadius: '10px', '&:hover': { borderColor: '#FFD54F', bgcolor: 'rgba(255,193,7,0.08)' } }}>
              Create First Banner
            </Button>
          </CardContent>
        </Card>
      ) : (
        filteredBanners.map((banner, index) => {
          const typeMeta = BANNER_TYPE_META[banner.bannerType] || BANNER_TYPE_META.promotional;
          const analyticsData = analytics?.banners?.find(b => b._id === banner._id);
          return (
            <Card key={banner._id} sx={{ ...cardStyle, mb: 1.5, opacity: banner.isActive ? 1 : 0.45, transition: 'opacity 0.3s, border-color 0.3s', '&:hover': { borderColor: `${T.accent}40` } }}>
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, '&:last-child': { pb: 2 } }}>
                {/* Order Controls */}
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
                  <IconButton size="small" onClick={() => moveBanner(index, -1)} disabled={index === 0}
                    sx={{ color: T.textMuted, p: 0.25, '&:hover': { color: T.accent } }}>
                    <ArrowUpward sx={{ fontSize: 14 }} />
                  </IconButton>
                  <DragIndicator sx={{ fontSize: 16, color: T.textMuted }} />
                  <IconButton size="small" onClick={() => moveBanner(index, 1)} disabled={index === filteredBanners.length - 1}
                    sx={{ color: T.textMuted, p: 0.25, '&:hover': { color: T.accent } }}>
                    <ArrowDownward sx={{ fontSize: 14 }} />
                  </IconButton>
                </Box>

                {/* Thumbnail */}
                <Box sx={{ position: 'relative' }}>
                  <Box sx={{
                    width: 130, height: 74, borderRadius: '8px', overflow: 'hidden', flexShrink: 0,
                    backgroundImage: `url(${banner.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center',
                    bgcolor: banner.bgColor, border: `1px solid ${T.border}`,
                  }} />
                  {banner.isPinned && (
                    <PushPin sx={{ position: 'absolute', top: -4, right: -4, fontSize: 14, color: T.accent, bgcolor: T.cardBg, borderRadius: '50%', p: 0.15, transform: 'rotate(45deg)' }} />
                  )}
                  {banner.badgeText && (
                    <Chip label={banner.badgeText} size="small" sx={{
                      position: 'absolute', bottom: 4, left: 4, height: 16, fontSize: '0.5rem', fontWeight: 700,
                      bgcolor: banner.badgeColor || T.accent, color: '#000', borderRadius: '3px',
                    }} />
                  )}
                </Box>

                {/* Info */}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mb: 0.5, flexWrap: 'wrap' }}>
                    <Typography variant="body1" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.9rem' }} noWrap>
                      {banner.title}
                    </Typography>
                    <Chip label={banner.isActive ? 'Active' : 'Inactive'} size="small"
                      sx={{ height: 18, fontSize: '0.55rem', fontWeight: 700, borderRadius: '4px', bgcolor: banner.isActive ? `${T.success}15` : `${T.error}15`, color: banner.isActive ? T.success : T.error }} />
                    <Chip icon={typeMeta.icon} label={typeMeta.label} size="small"
                      sx={{ height: 18, fontSize: '0.55rem', fontWeight: 600, borderRadius: '4px', bgcolor: `${typeMeta.color}15`, color: typeMeta.color, '& .MuiChip-icon': { color: typeMeta.color, fontSize: 11 } }} />
                    <Chip label={banner.targetAudience} size="small"
                      sx={{ height: 18, fontSize: '0.55rem', fontWeight: 600, borderRadius: '4px', bgcolor: T.iconBg, color: T.textMuted }} />
                  </Box>
                  {banner.subtitle && <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.75rem' }} noWrap>{banner.subtitle}</Typography>}
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 0.5 }}>
                    <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.62rem' }}>
                      {banner.startDate ? `From ${new Date(banner.startDate).toLocaleDateString('en-IN')}` : 'No start'}
                      {banner.endDate ? ` · Until ${new Date(banner.endDate).toLocaleDateString('en-IN')}` : ' · No end'}
                    </Typography>
                    {analyticsData && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="caption" sx={{ color: T.blue, fontSize: '0.6rem', fontWeight: 600 }}>
                          👁 {analyticsData.impressionCount}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.purple, fontSize: '0.6rem', fontWeight: 600 }}>
                          🖱 {analyticsData.clickCount}
                        </Typography>
                        <Typography variant="caption" sx={{ color: T.success, fontSize: '0.6rem', fontWeight: 600 }}>
                          {analyticsData.ctr}% CTR
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </Box>

                {/* Actions */}
                <Box sx={{ display: 'flex', gap: 0.25, alignItems: 'center', flexShrink: 0 }}>
                  <Tooltip title={banner.isPinned ? 'Unpin' : 'Pin to top'}>
                    <IconButton size="small" onClick={() => handlePin(banner)}
                      sx={{ color: banner.isPinned ? T.accent : T.textMuted, p: 0.6 }}>
                      {banner.isPinned ? <PushPin sx={{ fontSize: 16 }} /> : <PushPinOutlined sx={{ fontSize: 16 }} />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={banner.isActive ? 'Deactivate' : 'Activate'}>
                    <IconButton size="small" onClick={() => handleToggle(banner)}
                      sx={{ color: banner.isActive ? T.success : T.textMuted, p: 0.6 }}>
                      {banner.isActive ? <Visibility sx={{ fontSize: 16 }} /> : <VisibilityOff sx={{ fontSize: 16 }} />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Duplicate">
                    <IconButton size="small" onClick={() => handleDuplicate(banner)}
                      sx={{ color: T.textMuted, p: 0.6, '&:hover': { color: T.blue } }}>
                      <ContentCopy sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => openEdit(banner)}
                      sx={{ color: T.textSub, p: 0.6, '&:hover': { color: T.accent } }}>
                      <Edit sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton size="small" onClick={() => setDeleteConfirm(banner._id)}
                      sx={{ color: T.textMuted, p: 0.6, '&:hover': { color: T.error } }}>
                      <Delete sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Tooltip>
                </Box>
              </CardContent>
            </Card>
          );
        })
      )}

      {/* ─── Create / Edit Dialog ────────────────────────────────────── */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '16px', backgroundImage: 'none' } }}>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <GymBuddyMascot size={40} mood="wink" />
            <Typography sx={{ fontWeight: 700, color: T.textMain, fontSize: '1.1rem' }}>
              {editing ? 'Edit Banner' : 'Create New Banner'}
            </Typography>
          </Box>
          <IconButton onClick={() => setDialogOpen(false)} sx={{ color: T.textMuted }}><Close /></IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: '12px !important' }}>
          {/* Dialog Tabs */}
          <Tabs value={dialogTab} onChange={(e, v) => setDialogTab(v)} sx={{
            mb: 2.5, minHeight: 36,
            '& .MuiTab-root': { minHeight: 36, textTransform: 'none', fontSize: '0.78rem', fontWeight: 600, color: T.textMuted, '&.Mui-selected': { color: T.accent } },
            '& .MuiTabs-indicator': { bgcolor: T.accent, height: 2 },
          }}>
            <Tab label="Content" />
            <Tab label="Appearance" />
            <Tab label="Scheduling" />
          </Tabs>

          {/* Live Preview */}
          {form.imageUrl && (
            <Box sx={{
              width: '100%', height: 180, borderRadius: '12px', overflow: 'hidden', mb: 2.5, position: 'relative',
              backgroundImage: `url(${form.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center',
              bgcolor: form.bgColor,
            }}>
              <Box sx={{
                position: 'absolute', inset: 0,
                background: `linear-gradient(90deg, rgba(0,0,0,${form.overlayOpacity}) 0%, transparent 100%)`,
                display: 'flex', flexDirection: 'column', justifyContent: 'center', p: 3,
              }}>
                {form.badgeText && (
                  <Chip label={form.badgeText} size="small" sx={{
                    position: 'absolute', top: 12, right: 12, height: 22, fontSize: '0.6rem', fontWeight: 700,
                    bgcolor: form.badgeColor || T.accent, color: '#000', borderRadius: '6px',
                  }} />
                )}
                {form.bannerType && (
                  <Chip label={BANNER_TYPE_META[form.bannerType]?.label} icon={BANNER_TYPE_META[form.bannerType]?.icon} size="small" sx={{
                    width: 'fit-content', mb: 0.75, height: 20, fontSize: '0.55rem', fontWeight: 700,
                    bgcolor: `${BANNER_TYPE_META[form.bannerType]?.color}30`, color: '#fff', borderRadius: '4px',
                    '& .MuiChip-icon': { color: '#fff', fontSize: 12 },
                  }} />
                )}
                <Typography sx={{ color: form.textColor === '#000000' ? '#fff' : form.textColor, fontWeight: 700, fontSize: '1.3rem', textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
                  {form.title || 'Banner Title'}
                </Typography>
                {form.subtitle && <Typography sx={{ color: 'rgba(255,255,255,0.85)', fontSize: '0.85rem', mt: 0.5 }}>{form.subtitle}</Typography>}
                {form.description && <Typography sx={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.72rem', mt: 0.25 }}>{form.description}</Typography>}
                {form.linkUrl && (
                  <Button size="small" sx={{
                    mt: 1, bgcolor: T.accent, color: '#000', fontWeight: 700, fontSize: '0.7rem',
                    textTransform: 'none', borderRadius: '8px', px: 2, py: 0.5, width: 'fit-content',
                  }}>{form.linkText || 'Learn More'}</Button>
                )}
              </Box>
            </Box>
          )}

          {/* Tab: Content */}
          {dialogTab === 0 && (
            <Grid container spacing={2}>
              <Grid item xs={12}><TextField fullWidth label="Title *" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
              <Grid item xs={12}><TextField fullWidth label="Subtitle" value={form.subtitle} onChange={e => setForm({ ...form, subtitle: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
              <Grid item xs={12}><TextField fullWidth label="Description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} size="small" multiline rows={2} sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
              {/* Image Upload / URL */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5 }}>
                  {['upload', 'url'].map(mode => (
                    <Button key={mode} size="small" onClick={() => setImageMode(mode)}
                      startIcon={mode === 'upload' ? <Upload sx={{ fontSize: 14 }} /> : <LinkIcon sx={{ fontSize: 14 }} />}
                      sx={{
                        textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', borderRadius: '8px', px: 1.5, py: 0.5,
                        bgcolor: imageMode === mode ? T.accent : T.iconBg,
                        color: imageMode === mode ? '#000' : T.textSub,
                        '&:hover': { bgcolor: imageMode === mode ? '#FFD54F' : '#333' },
                      }}>{mode === 'upload' ? 'Upload Image' : 'Image URL'}</Button>
                  ))}
                </Box>
                {imageMode === 'upload' ? (
                  <Box>
                    <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={e => handleImageFile(e.target.files[0])} />
                    <Box onClick={() => fileInputRef.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handleImageFile(e.dataTransfer.files[0]); }}
                      sx={{ border: `2px dashed ${form.imageUrl ? T.accent : T.border}`, borderRadius: '12px', p: 3, textAlign: 'center', cursor: 'pointer', bgcolor: form.imageUrl ? `${T.accent}05` : T.iconBg, transition: 'all 0.2s', '&:hover': { borderColor: T.accent, bgcolor: `${T.accent}05` } }}>
                      {uploadingImage ? (
                        <Box><Typography sx={{ color: T.textSub, fontSize: '0.8rem', mb: 1 }}>Uploading...</Typography><LinearProgress sx={{ borderRadius: 2, bgcolor: T.border, '& .MuiLinearProgress-bar': { bgcolor: T.accent } }} /></Box>
                      ) : form.imageUrl && (form.imageUrl.includes('/uploads/') || form.imageUrl.startsWith('blob:')) ? (
                        <Box>
                          <Box component="img" src={form.imageUrl} alt="preview" sx={{ maxHeight: 80, maxWidth: '100%', borderRadius: '8px', mb: 1, objectFit: 'cover' }} />
                          <Typography sx={{ color: T.success, fontSize: '0.75rem', fontWeight: 600 }}>✓ Image uploaded</Typography>
                          <Typography sx={{ color: T.textMuted, fontSize: '0.65rem' }}>Click to replace</Typography>
                        </Box>
                      ) : (
                        <Box>
                          <Upload sx={{ fontSize: 32, color: T.textMuted, mb: 1 }} />
                          <Typography sx={{ color: T.textSub, fontSize: '0.82rem', fontWeight: 600, mb: 0.25 }}>Click or drag & drop to upload</Typography>
                          <Typography sx={{ color: T.textMuted, fontSize: '0.7rem' }}>PNG, JPG, WEBP up to 20MB · Recommended: 1200×500px</Typography>
                        </Box>
                      )}
                    </Box>
                  </Box>
                ) : (
                  <TextField fullWidth label="Image URL" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} size="small" placeholder="https://example.com/banner.jpg" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} />
                )}
              </Grid>
              <Grid item xs={6}><TextField fullWidth label="Link URL" value={form.linkUrl} onChange={e => setForm({ ...form, linkUrl: e.target.value })} size="small" placeholder="https://..." sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
              <Grid item xs={6}><TextField fullWidth label="Button Text" value={form.linkText} onChange={e => setForm({ ...form, linkText: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
            </Grid>
          )}

          {/* Tab: Appearance */}
          {dialogTab === 1 && (
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField fullWidth select label="Banner Type" value={form.bannerType} onChange={e => setForm({ ...form, bannerType: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }}>
                  {Object.entries(BANNER_TYPE_META).map(([k, v]) => (
                    <MenuItem key={k} value={k}><Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>{v.icon} {v.label}</Box></MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6}>
                <TextField fullWidth select label="Animation Style" value={form.animationStyle} onChange={e => setForm({ ...form, animationStyle: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }}>
                  <MenuItem value="fade">Fade</MenuItem>
                  <MenuItem value="slide">Slide</MenuItem>
                  <MenuItem value="zoom">Zoom</MenuItem>
                  <MenuItem value="none">None</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6}><TextField fullWidth label="Badge Text" value={form.badgeText} onChange={e => setForm({ ...form, badgeText: e.target.value })} size="small" placeholder="e.g. NEW, 50% OFF" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} /></Grid>
              <Grid item xs={6}><TextField fullWidth label="Badge Color" type="color" value={form.badgeColor} onChange={e => setForm({ ...form, badgeColor: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted } }} /></Grid>
              <Grid item xs={4}><TextField fullWidth label="BG Color" type="color" value={form.bgColor} onChange={e => setForm({ ...form, bgColor: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted } }} /></Grid>
              <Grid item xs={4}><TextField fullWidth label="Text Color" type="color" value={form.textColor} onChange={e => setForm({ ...form, textColor: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted } }} /></Grid>
              <Grid item xs={4}>
                <TextField fullWidth select label="Audience" value={form.targetAudience} onChange={e => setForm({ ...form, targetAudience: e.target.value })} size="small" sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }}>
                  <MenuItem value="all">All</MenuItem>
                  <MenuItem value="members">Members Only</MenuItem>
                  <MenuItem value="non_members">Non-Members</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={12}>
                <Typography sx={{ color: T.textSub, fontSize: '0.75rem', fontWeight: 600, mb: 1 }}>
                  Overlay Opacity: {Math.round(form.overlayOpacity * 100)}%
                </Typography>
                <Slider value={form.overlayOpacity} onChange={(e, v) => setForm({ ...form, overlayOpacity: v })} min={0} max={1} step={0.05}
                  sx={{ color: T.accent, '& .MuiSlider-thumb': { width: 16, height: 16 } }} />
              </Grid>
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <FormControlLabel control={<Switch checked={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.checked })} sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: T.accent }, '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: T.accent } }} />} label={<Typography sx={{ color: T.textSub, fontSize: '0.85rem' }}>Active</Typography>} />
                  <FormControlLabel control={<Switch checked={form.isPinned} onChange={e => setForm({ ...form, isPinned: e.target.checked })} sx={{ '& .MuiSwitch-switchBase.Mui-checked': { color: T.accent }, '& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track': { bgcolor: T.accent } }} />} label={<Typography sx={{ color: T.textSub, fontSize: '0.85rem' }}>📌 Pinned</Typography>} />
                </Box>
              </Grid>
            </Grid>
          )}

          {/* Tab: Scheduling */}
          {dialogTab === 2 && (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box sx={{ p: 2, borderRadius: '12px', bgcolor: `${T.blue}08`, border: `1px solid ${T.blue}18`, mb: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <GymBuddyMascot size={36} mood="happy" />
                    <Typography sx={{ color: T.textSub, fontSize: '0.75rem', fontWeight: 600 }}>
                      Schedule your banner to auto-activate and deactivate at specific dates. Leave empty for "always active".
                    </Typography>
                  </Box>
                </Box>
              </Grid>
              <Grid item xs={6}>
                <TextField fullWidth label="Start Date" type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} size="small" InputLabelProps={{ shrink: true }} sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} />
              </Grid>
              <Grid item xs={6}>
                <TextField fullWidth label="End Date" type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} size="small" InputLabelProps={{ shrink: true }} sx={{ '& .MuiInputLabel-root': { color: T.textMuted }, '& .MuiOutlinedInput-root': { color: T.textMain } }} />
              </Grid>
              {form.startDate && form.endDate && (
                <Grid item xs={12}>
                  <Alert severity="info" sx={{ bgcolor: `${T.blue}08`, border: `1px solid ${T.blue}20`, color: T.textSub, '& .MuiAlert-icon': { color: T.blue } }}>
                    Banner will run for {Math.max(1, Math.ceil((new Date(form.endDate) - new Date(form.startDate)) / 86400000))} day(s)
                  </Alert>
                </Grid>
              )}
            </Grid>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setDialogOpen(false)} sx={{ color: T.textSub, textTransform: 'none' }}>Cancel</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}
            sx={{ bgcolor: T.accent, color: '#000', fontWeight: 600, textTransform: 'none', borderRadius: '10px', px: 3, boxShadow: 'none', '&:hover': { bgcolor: '#FFD54F' }, '&:disabled': { bgcolor: T.iconBg, color: T.textMuted } }}>
            {saving ? 'Saving...' : editing ? 'Update Banner' : 'Create Banner'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ─── Delete Confirm Dialog ───────────────────────────────────── */}
      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)}
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '16px', backgroundImage: 'none' } }}>
        <DialogTitle sx={{ color: T.textMain, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <GymBuddyMascot size={36} mood="thinking" />
          Delete Banner?
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ color: T.textSub, fontSize: '0.9rem' }}>
            This action cannot be undone. The banner and its analytics data will be permanently removed.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteConfirm(null)} sx={{ color: T.textSub, textTransform: 'none' }}>Cancel</Button>
          <Button variant="contained" onClick={() => handleDelete(deleteConfirm)}
            sx={{ bgcolor: T.error, color: '#fff', textTransform: 'none', boxShadow: 'none', '&:hover': { bgcolor: '#dc2626' } }}>
            Delete Forever
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snack.open} autoHideDuration={3000} onClose={() => setSnack({ ...snack, open: false })} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={snack.severity} onClose={() => setSnack({ ...snack, open: false })} sx={{ bgcolor: T.cardBg, border: `1px solid ${T.border}`, color: T.textMain }}>
          {snack.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
