import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box, Drawer, AppBar, Toolbar, Typography, List, ListItem, ListItemButton,
  ListItemIcon, ListItemText, IconButton, Avatar, useMediaQuery, useTheme,
  Tooltip, Chip, TextField, InputAdornment, Paper, ClickAwayListener,
  CircularProgress, Divider, Badge,
} from '@mui/material';
import {
  People, CreditCard, FitnessCenter, PointOfSale,
  Menu as MenuIcon, Logout, ChevronLeft, ChevronRight,
  Fingerprint, Settings, NotificationsOutlined,
  MoreHoriz, SpaceDashboardOutlined, Search, Close,
  Person, Receipt, Class as ClassIcon, CardMembership,
  SupportAgent, ViewCarousel,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { dashboardAPI } from '../../services/api';
import logo from '../../logo2.png';

// ─── Design Tokens (Yellow/Black Theme - Compact) ──────────────────────────────
const T = {
  sidebarBg:      '#0f0f11',
  sidebarBorder:  '#1f1f22',
  cardBg:         '#1a1a1d',
  activeBg:       '#252528',
  activeColor:    '#ffffff',
  navColor:       '#8a8a93',
  labelColor:     '#5e5e66',
  textMain:       '#ffffff',
  textSub:        '#a1a1aa',
  textMuted:      '#71717a',
  accent:         '#FFC107',
  accentLight:    'rgba(255,193,7,0.1)',
  mainBg:         '#09090b',
  topbarBg:       'rgba(9, 9, 11, 0.8)',
  inputBg:        '#111113',
  border:         '#27272a',
  hoverBg:        'rgba(255, 255, 255, 0.04)',
  error:          '#ef4444',
  warning:        '#f59e0b',
  success:        '#10b981',
};

const DRAWER_FULL = 220;
const DRAWER_MINI = 68;

const menuGroups = [
  {
    label: 'Overview',
    items: [
      { text: 'Dashboard', icon: <SpaceDashboardOutlined sx={{ fontSize: 18 }} />, path: '/admin' },
      { text: 'Members', icon: <People sx={{ fontSize: 18 }} />, path: '/admin/members', badge: 'PRO', badgeColor: T.success },
      { text: 'Check-ins', icon: <Fingerprint sx={{ fontSize: 18 }} />, path: '/admin/checkins' },
    ],
  },
  {
    label: 'Operations',
    items: [
      { text: 'Classes', icon: <FitnessCenter sx={{ fontSize: 18 }} />, path: '/admin/classes' },
      { text: 'Plans', icon: <CreditCard sx={{ fontSize: 18 }} />, path: '/admin/plans' },
      { text: 'Payments', icon: <PointOfSale sx={{ fontSize: 18 }} />, path: '/admin/payments' },
    ],
  },
  {
    label: 'Administration',
    items: [
      { text: 'Banners', icon: <ViewCarousel sx={{ fontSize: 18 }} />, path: '/admin/banners' },
      { text: 'Support', icon: <SupportAgent sx={{ fontSize: 18 }} />, path: '/admin/support' },
      { text: 'Staff', icon: <Settings sx={{ fontSize: 18 }} />, path: '/admin/staff', badge: 'ADMIN', badgeColor: T.accent },
    ],
  },
];

function getPageTitle(pathname) {
  if (pathname === '/admin') return 'Dashboard';
  const segment = pathname.split('/').pop();
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

// ─── Universal Search Result Item ────────────────────────────────────────────
function SearchResultItem({ icon, primary, secondary, chip, onClick }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex', alignItems: 'center', gap: 1.5,
        px: 2, py: 1.25, cursor: 'pointer',
        transition: 'background 0.15s',
        '&:hover': { bgcolor: T.hoverBg },
      }}
    >
      <Box sx={{ p: 0.75, bgcolor: T.activeBg, borderRadius: '6px', display: 'flex' }}>
        {icon}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.82rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {primary}
        </Typography>
        <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.7rem' }}>
          {secondary}
        </Typography>
      </Box>
      {chip && (
        <Chip label={chip} size="small" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: T.accentLight, color: T.accent, borderRadius: '4px' }} />
      )}
    </Box>
  );
}

// ─── Sidebar Nav Item ────────────────────────────────────────────────────────
function NavItem({ item, isActive, collapsed, onClick }) {
  const btn = (
    <ListItemButton
      onClick={onClick}
      sx={{
        borderRadius: '8px',
        py: 0.75,
        px: collapsed ? 1.5 : 1.25,
        justifyContent: collapsed ? 'center' : 'flex-start',
        color: isActive ? T.activeColor : T.navColor,
        background: isActive ? T.activeBg : 'transparent',
        transition: 'all 0.2s ease',
        '&:hover': {
          bgcolor: isActive ? T.activeBg : 'rgba(255,255,255,0.04)',
          color: isActive ? T.activeColor : '#e4e4e7',
        },
      }}
    >
      <ListItemIcon sx={{ minWidth: collapsed ? 'unset' : 28, color: 'inherit' }}>
        {item.icon}
      </ListItemIcon>
      {!collapsed && (
        <>
          <ListItemText
            primary={item.text}
            primaryTypographyProps={{ fontWeight: isActive ? 600 : 500, fontSize: '0.8rem', letterSpacing: 0.2 }}
          />
          {item.badge && (
            <Chip label={item.badge} size="small"
              sx={{ height: 18, minWidth: 18, fontSize: '0.6rem', fontWeight: 700, bgcolor: item.badgeColor, color: '#fff', borderRadius: '4px', '& .MuiChip-label': { px: 0.75 } }}
            />
          )}
        </>
      )}
    </ListItemButton>
  );

  return (
    <ListItem disablePadding sx={{ mb: 0.25 }}>
      {collapsed ? <Tooltip title={item.text} placement="right" arrow>{btn}</Tooltip> : btn}
    </ListItem>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Universal Search
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const searchInputRef = useRef(null);
  const searchTimerRef = useRef(null);

  const drawerWidth = collapsed ? DRAWER_MINI : DRAWER_FULL;
  const pageTitle = useMemo(() => getPageTitle(location.pathname), [location.pathname]);

  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNav = (path) => { navigate(path); if (isMobile) setMobileOpen(false); };

  // Keyboard shortcut: Ctrl+K to open search
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 100);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setSearchQuery('');
        setSearchResults(null);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // Debounced search
  const performSearch = useCallback(async (query) => {
    if (!query || query.length < 2) {
      setSearchResults(null);
      return;
    }
    setSearchLoading(true);
    try {
      const { data } = await dashboardAPI.search(query);
      setSearchResults(data.data);
    } catch {
      setSearchResults(null);
    } finally {
      setSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => performSearch(searchQuery), 350);
    return () => clearTimeout(searchTimerRef.current);
  }, [searchQuery, performSearch]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults(null);
  };

  const navigateFromSearch = (path) => {
    closeSearch();
    navigate(path);
  };

  const totalResults = searchResults
    ? (searchResults.members?.length || 0) + (searchResults.payments?.length || 0) + (searchResults.classes?.length || 0) + (searchResults.plans?.length || 0)
    : 0;

  // ── Sidebar Content ─────────────────────────────────────────────────────────
  const sidebarContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: T.sidebarBg, overflow: 'hidden' }}>
      <Box sx={{
        px: collapsed ? 1 : 2, pt: 2.5, pb: 1.5,
        display: 'flex', flexDirection: collapsed ? 'column' : 'row',
        alignItems: 'center', justifyContent: collapsed ? 'center' : 'space-between',
        gap: collapsed ? 1.5 : 0,
      }}>
        {!collapsed ? (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 52, width: 'auto', objectFit: 'contain' }} />
            <Typography sx={{ fontWeight: 700, fontSize: '1.05rem', color: '#FFC107', letterSpacing: 1 }}>EQUINOXX</Typography>
          </Box>
        ) : (
          <Box component="img" src={logo} alt="EQ" sx={{ height: 52, width: 'auto', objectFit: 'contain' }} />
        )}
        {!isMobile && (
          <IconButton onClick={() => setCollapsed(!collapsed)} size="small"
            sx={{ color: T.navColor, bgcolor: collapsed ? T.cardBg : 'transparent', borderRadius: '8px', p: 0.5, '&:hover': { bgcolor: collapsed ? T.activeBg : 'rgba(255,255,255,0.04)' } }}>
            {collapsed ? <ChevronRight sx={{ fontSize: 18 }} /> : <MenuIcon sx={{ fontSize: 18 }} />}
          </IconButton>
        )}
        {isMobile && (
          <IconButton onClick={() => setMobileOpen(false)} size="small" sx={{ color: T.navColor }}>
            <ChevronLeft sx={{ fontSize: 18 }} />
          </IconButton>
        )}
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', px: collapsed ? 1 : 1.5, pt: 1, msOverflowStyle: 'none', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        {menuGroups.map((group, gi) => (
          <Box key={gi} sx={{ mb: 2 }}>
            {!collapsed && (
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.75, px: 1 }}>
                <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: T.labelColor, textTransform: 'uppercase', letterSpacing: 0.5 }}>{group.label}</Typography>
              </Box>
            )}
            <List disablePadding>
              {group.items.map((item) => {
                const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
                return <NavItem key={item.text} item={item} isActive={isActive} collapsed={collapsed} onClick={() => handleNav(item.path)} />;
              })}
            </List>
          </Box>
        ))}
      </Box>

      <Box sx={{ p: collapsed ? 1 : 1.5 }}>
        {!collapsed && (
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: T.labelColor, textTransform: 'uppercase', mb: 0.75, px: 1 }}>Internal</Typography>
        )}
        <List disablePadding sx={{ mb: 1.5 }}>
          <NavItem item={{ text: 'Settings', icon: <Settings sx={{ fontSize: 18 }} /> }} isActive={false} collapsed={collapsed} onClick={() => {}} />
          <NavItem item={{ text: 'Logout', icon: <Logout sx={{ fontSize: 18 }} /> }} isActive={false} collapsed={collapsed} onClick={handleLogout} />
        </List>
        {!collapsed ? (
          <Box sx={{ p: 1, bgcolor: T.cardBg, borderRadius: '10px', display: 'flex', alignItems: 'center', gap: 1.25 }}>
            <Avatar src={user?.avatarUrl} sx={{ width: 32, height: 32, borderRadius: '8px', fontSize: '0.8rem' }}>{user?.firstName?.[0] || 'A'}</Avatar>
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', noWrap: true, lineHeight: 1.2 }}>{user?.firstName || 'Admin'} {user?.lastName || 'User'}</Typography>
              <Typography sx={{ fontSize: '0.65rem', color: T.labelColor, noWrap: true }}>{user?.email || 'admin@equinoxx.com'}</Typography>
            </Box>
            <IconButton size="small" sx={{ color: T.navColor, p: 0.5 }}><MoreHoriz sx={{ fontSize: 16 }} /></IconButton>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Avatar src={user?.avatarUrl} sx={{ width: 32, height: 32, borderRadius: '8px', fontSize: '0.8rem' }}>{user?.firstName?.[0] || 'A'}</Avatar>
          </Box>
        )}
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: T.mainBg }}>
      {/* Sidebar */}
      {isMobile ? (
        <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_FULL, border: 'none' } }}>{sidebarContent}</Drawer>
      ) : (
        <Box component="aside" sx={{
          width: drawerWidth, flexShrink: 0, transition: 'width 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          borderRight: `1px solid ${T.sidebarBorder}`, height: '100vh', position: 'sticky', top: 0,
        }}>{sidebarContent}</Box>
      )}

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Topbar with Universal Search */}
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: T.topbarBg, backdropFilter: 'blur(10px)', borderBottom: `1px solid ${T.sidebarBorder}` }}>
          <Toolbar sx={{ px: { xs: 2, md: 4 }, minHeight: 60 }}>
            {isMobile && (
              <IconButton onClick={() => setMobileOpen(true)} sx={{ color: '#fff', mr: 1.5 }} size="small"><MenuIcon /></IconButton>
            )}
            <Typography sx={{ fontWeight: 600, fontSize: '1.1rem', color: '#fff', mr: 3, whiteSpace: 'nowrap' }}>{pageTitle}</Typography>

            {/* Universal Search Bar */}
            <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', maxWidth: 520, mx: 'auto', position: 'relative' }}>
              <ClickAwayListener onClickAway={() => { if (!searchQuery) closeSearch(); }}>
                <Box sx={{ width: '100%', position: 'relative' }}>
                  <TextField
                    inputRef={searchInputRef}
                    size="small"
                    placeholder="Search members, payments, classes... (Ctrl+K)"
                    value={searchQuery}
                    onChange={(e) => { setSearchQuery(e.target.value); setSearchOpen(true); }}
                    onFocus={() => setSearchOpen(true)}
                    sx={{
                      width: '100%',
                      '& .MuiOutlinedInput-root': {
                        borderRadius: '10px',
                        bgcolor: T.inputBg,
                        color: T.textMain,
                        fontSize: '0.82rem',
                        height: 38,
                        '& fieldset': { borderColor: T.border },
                        '&:hover fieldset': { borderColor: T.textMuted },
                        '&.Mui-focused fieldset': { borderColor: T.accent },
                      },
                    }}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <Search sx={{ color: T.textMuted, fontSize: 18 }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          {searchLoading ? (
                            <CircularProgress size={16} sx={{ color: T.accent }} />
                          ) : searchQuery ? (
                            <IconButton size="small" onClick={closeSearch} sx={{ color: T.textMuted, p: 0.25 }}>
                              <Close sx={{ fontSize: 16 }} />
                            </IconButton>
                          ) : (
                            <Chip label="Ctrl+K" size="small" sx={{ height: 20, fontSize: '0.6rem', fontWeight: 600, bgcolor: T.activeBg, color: T.textMuted, borderRadius: '4px' }} />
                          )}
                        </InputAdornment>
                      ),
                    }}
                  />

                  {/* Search Results Dropdown */}
                  {searchOpen && searchQuery.length >= 2 && (
                    <Paper sx={{
                      position: 'absolute', top: '100%', left: 0, right: 0, mt: 0.75,
                      bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '10px',
                      boxShadow: '0 16px 48px rgba(0,0,0,0.5)', maxHeight: 420, overflow: 'auto',
                      zIndex: 9999,
                      msOverflowStyle: 'none', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' },
                    }}>
                      {searchLoading && !searchResults ? (
                        <Box sx={{ p: 3, textAlign: 'center' }}>
                          <CircularProgress size={24} sx={{ color: T.accent }} />
                          <Typography variant="caption" sx={{ display: 'block', mt: 1, color: T.textMuted }}>Searching...</Typography>
                        </Box>
                      ) : totalResults === 0 ? (
                        <Box sx={{ p: 3, textAlign: 'center' }}>
                          <Typography variant="body2" sx={{ color: T.textMuted, fontSize: '0.85rem' }}>No results found for &quot;{searchQuery}&quot;</Typography>
                        </Box>
                      ) : (
                        <>
                          {/* Members */}
                          {searchResults?.members?.length > 0 && (
                            <Box>
                              <Typography variant="caption" sx={{ px: 2, pt: 1.5, pb: 0.5, display: 'block', color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.65rem' }}>
                                Members ({searchResults.members.length})
                              </Typography>
                              {searchResults.members.map((m) => (
                                <SearchResultItem
                                  key={m._id}
                                  icon={<Person sx={{ color: T.accent, fontSize: 16 }} />}
                                  primary={`${m.userId?.firstName || ''} ${m.userId?.lastName || ''}`}
                                  secondary={`${m.memberId} · ${m.userId?.email || ''}`}
                                  chip={m.subscriptionStatus}
                                  onClick={() => navigateFromSearch(`/admin/members/${m._id}`)}
                                />
                              ))}
                            </Box>
                          )}

                          {/* Payments */}
                          {searchResults?.payments?.length > 0 && (
                            <Box>
                              <Divider sx={{ borderColor: T.border }} />
                              <Typography variant="caption" sx={{ px: 2, pt: 1.5, pb: 0.5, display: 'block', color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.65rem' }}>
                                Payments ({searchResults.payments.length})
                              </Typography>
                              {searchResults.payments.map((p) => (
                                <SearchResultItem
                                  key={p._id}
                                  icon={<Receipt sx={{ color: T.success, fontSize: 16 }} />}
                                  primary={p.invoiceNumber}
                                  secondary={`${p.memberId?.userId?.firstName || ''} ${p.memberId?.userId?.lastName || ''} · ₹${p.amount?.toLocaleString('en-IN')}`}
                                  chip={p.status}
                                  onClick={() => navigateFromSearch('/admin/payments')}
                                />
                              ))}
                            </Box>
                          )}

                          {/* Classes */}
                          {searchResults?.classes?.length > 0 && (
                            <Box>
                              <Divider sx={{ borderColor: T.border }} />
                              <Typography variant="caption" sx={{ px: 2, pt: 1.5, pb: 0.5, display: 'block', color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.65rem' }}>
                                Classes ({searchResults.classes.length})
                              </Typography>
                              {searchResults.classes.map((c) => (
                                <SearchResultItem
                                  key={c._id}
                                  icon={<FitnessCenter sx={{ color: T.warning, fontSize: 16 }} />}
                                  primary={c.name}
                                  secondary={`${c.type} · ${c.trainer || 'No trainer'} · ${c.room || ''}`}
                                  onClick={() => navigateFromSearch('/admin/classes')}
                                />
                              ))}
                            </Box>
                          )}

                          {/* Plans */}
                          {searchResults?.plans?.length > 0 && (
                            <Box>
                              <Divider sx={{ borderColor: T.border }} />
                              <Typography variant="caption" sx={{ px: 2, pt: 1.5, pb: 0.5, display: 'block', color: T.textMuted, fontWeight: 600, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.65rem' }}>
                                Plans ({searchResults.plans.length})
                              </Typography>
                              {searchResults.plans.map((pl) => (
                                <SearchResultItem
                                  key={pl._id}
                                  icon={<CardMembership sx={{ color: '#FFC107', fontSize: 16 }} />}
                                  primary={pl.name}
                                  secondary={`${pl.tier} · ₹${pl.totalPrice?.toLocaleString('en-IN')} / ${pl.durationType}`}
                                  onClick={() => navigateFromSearch('/admin/plans')}
                                />
                              ))}
                            </Box>
                          )}

                          {/* Footer */}
                          <Box sx={{ px: 2, py: 1.25, borderTop: `1px solid ${T.border}` }}>
                            <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                              {totalResults} result{totalResults !== 1 ? 's' : ''} found · Press ESC to close
                            </Typography>
                          </Box>
                        </>
                      )}
                    </Paper>
                  )}
                </Box>
              </ClickAwayListener>
            </Box>

            <Box sx={{ display: 'flex', gap: 1, ml: 2 }}>
              <IconButton sx={{ color: T.navColor, bgcolor: T.cardBg, borderRadius: '8px', p: 0.75 }}>
                <Badge variant="dot" sx={{ '& .MuiBadge-badge': { bgcolor: T.error, width: 8, height: 8, minWidth: 8 } }}>
                  <NotificationsOutlined sx={{ fontSize: 18 }} />
                </Badge>
              </IconButton>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Page Content */}
        <Box sx={{ flex: 1, overflow: 'auto', p: { xs: 2, md: 4 } }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
