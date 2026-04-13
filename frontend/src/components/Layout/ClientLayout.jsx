import { useState, useMemo } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  Box, AppBar, Toolbar, Typography, IconButton, Avatar, Menu, MenuItem,
  ListItemIcon, ListItemText, Divider, Paper, BottomNavigation,
  BottomNavigationAction, Drawer, List, ListItem, ListItemButton,
  useMediaQuery, useTheme, Badge,
} from '@mui/material';
import {
  SpaceDashboardOutlined, Payment, Person,
  Logout, Settings, ChevronLeft, Menu as MenuIcon,
  NotificationsOutlined, HelpOutline,
  Instagram, Phone as PhoneIcon,
} from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import logo from '../../logo2.png';

// ─── Design Tokens (Yellow/Black dark theme) ─────────────────────────────────
const T = {
  mainBg:       '#09090b',
  sidebarBg:    '#0f0f11',
  sidebarBorder:'#1f1f22',
  cardBg:       '#1a1a1d',
  activeBg:     '#252528',
  activeColor:  '#ffffff',
  navColor:     '#8a8a93',
  labelColor:   '#5e5e66',
  textMain:     '#ffffff',
  textSub:      '#a1a1aa',
  textMuted:    '#71717a',
  accent:       '#FFC107',
  accentLight:  'rgba(255,193,7,0.1)',
  border:       '#27272a',
  hoverBg:      'rgba(255,255,255,0.04)',
  success:      '#10b981',
  error:        '#ef4444',
  warning:      '#f59e0b',
  topbarBg:     'rgba(9,9,11,0.8)',
};

const DRAWER_WIDTH = 220;

const navItems = [
  { label: 'Dashboard', icon: <SpaceDashboardOutlined sx={{ fontSize: 18 }} />, path: '/client' },
  { label: 'Payments',  icon: <Payment sx={{ fontSize: 18 }} />,                path: '/client/payments' },
  { label: 'Help',      icon: <HelpOutline sx={{ fontSize: 18 }} />,            path: '/client/help' },
  { label: 'Profile',   icon: <Person sx={{ fontSize: 18 }} />,                 path: '/client/profile' },
];

function getPageTitle(pathname) {
  const item = navItems.find(n => n.path === pathname);
  if (item) return item.label;
  return 'Dashboard';
}

function NavItem({ item, isActive, onClick }) {
  return (
    <ListItem disablePadding sx={{ mb: 0.25 }}>
      <ListItemButton
        onClick={onClick}
        sx={{
          borderRadius: '8px', py: 0.85, px: 1.25,
          color: isActive ? T.activeColor : T.navColor,
          background: isActive ? T.activeBg : 'transparent',
          transition: 'all 0.2s ease',
          '&:hover': { bgcolor: isActive ? T.activeBg : T.hoverBg, color: isActive ? T.activeColor : '#e4e4e7' },
        }}
      >
        <ListItemIcon sx={{ minWidth: 28, color: 'inherit' }}>{item.icon}</ListItemIcon>
        <ListItemText primary={item.label} primaryTypographyProps={{ fontWeight: isActive ? 600 : 500, fontSize: '0.8rem', letterSpacing: 0.2 }} />
      </ListItemButton>
    </ListItem>
  );
}

export default function ClientLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);

  const pageTitle = useMemo(() => getPageTitle(location.pathname), [location.pathname]);
  const currentTab = navItems.findIndex(item =>
    item.path === location.pathname || (item.path !== '/client' && location.pathname.startsWith(item.path))
  );

  const handleLogout = () => { logout(); navigate('/login'); };
  const handleNav = (path) => { navigate(path); setMobileOpen(false); };

  const sidebarContent = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: T.sidebarBg, overflow: 'hidden' }}>
      <Box sx={{ px: 2, pt: 2.5, pb: 1.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 52, width: 'auto', objectFit: 'contain' }} />
          <Typography sx={{ fontWeight: 700, fontSize: '0.95rem', color: '#FFC107', letterSpacing: 0.5 }}>EQUINOXX</Typography>
        </Box>
        {isMobile && (
          <IconButton onClick={() => setMobileOpen(false)} size="small" sx={{ color: T.navColor }}>
            <ChevronLeft sx={{ fontSize: 18 }} />
          </IconButton>
        )}
      </Box>
      <Box sx={{ flex: 1, overflowY: 'auto', px: 1.5, pt: 1.5, msOverflowStyle: 'none', scrollbarWidth: 'none', '&::-webkit-scrollbar': { display: 'none' } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 0.75, px: 1 }}>
          <Typography sx={{ fontSize: '0.65rem', fontWeight: 600, color: T.labelColor, textTransform: 'uppercase', letterSpacing: 0.5 }}>Navigation</Typography>
        </Box>
        <List disablePadding>
          {navItems.map((item) => {
            const isActive = item.path === location.pathname || (item.path !== '/client' && location.pathname.startsWith(item.path));
            return <NavItem key={item.label} item={item} isActive={isActive} onClick={() => handleNav(item.path)} />;
          })}
        </List>
      </Box>
      <Box sx={{ p: 1.5 }}>
        {/* Contact Links */}
        <Box sx={{ display: 'flex', gap: 0.5, mb: 1.5, px: 0.5 }}>
          <IconButton size="small" component="a" href="https://www.instagram.com/equinoxx_unisex_gym?igsh=MXIwczcwaGR5OTBpOA==" target="_blank" rel="noopener"
            sx={{ color: T.navColor, '&:hover': { color: '#FFC107', bgcolor: 'rgba(255,193,7,0.08)' }, p: 0.6 }}>
            <Instagram sx={{ fontSize: 16 }} />
          </IconButton>
          <IconButton size="small" component="a" href="tel:+919703128877"
            sx={{ color: T.navColor, '&:hover': { color: '#FFC107', bgcolor: 'rgba(255,193,7,0.08)' }, p: 0.6 }}>
            <PhoneIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <List disablePadding sx={{ mb: 1.5 }}>
          <NavItem item={{ label: 'Logout', icon: <Logout sx={{ fontSize: 18 }} /> }} isActive={false} onClick={handleLogout} />
        </List>
        <Box sx={{ p: 1, bgcolor: T.cardBg, borderRadius: '10px', display: 'flex', alignItems: 'center', gap: 1.25 }}>
          <Avatar sx={{ width: 32, height: 32, borderRadius: '8px', fontSize: '0.8rem', bgcolor: T.accent }}>{user?.firstName?.[0] || 'U'}</Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography sx={{ fontSize: '0.8rem', fontWeight: 600, color: '#fff', lineHeight: 1.2 }} noWrap>{user?.firstName || 'User'} {user?.lastName || ''}</Typography>
            <Typography sx={{ fontSize: '0.65rem', color: T.labelColor }} noWrap>{user?.email || ''}</Typography>
          </Box>
        </Box>
      </Box>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: T.mainBg }}>
      {!isMobile && (
        <Box component="aside" sx={{ width: DRAWER_WIDTH, flexShrink: 0, borderRight: `1px solid ${T.sidebarBorder}`, height: '100vh', position: 'sticky', top: 0 }}>
          {sidebarContent}
        </Box>
      )}
      {isMobile && (
        <Drawer variant="temporary" open={mobileOpen} onClose={() => setMobileOpen(false)}
          sx={{ '& .MuiDrawer-paper': { width: DRAWER_WIDTH, border: 'none' } }}>
          {sidebarContent}
        </Drawer>
      )}

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: T.topbarBg, backdropFilter: 'blur(10px)', borderBottom: `1px solid ${T.sidebarBorder}` }}>
          <Toolbar sx={{ px: { xs: 2, md: 4 }, minHeight: 60 }}>
            {isMobile && (
              <IconButton onClick={() => setMobileOpen(true)} sx={{ color: '#fff', mr: 1.5 }} size="small"><MenuIcon /></IconButton>
            )}
            <Typography sx={{ fontWeight: 600, fontSize: '1.1rem', color: '#fff', flex: 1 }}>{pageTitle}</Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <IconButton sx={{ color: T.navColor, bgcolor: T.cardBg, borderRadius: '8px', p: 0.75 }}>
                <Badge variant="dot" sx={{ '& .MuiBadge-badge': { bgcolor: T.error, width: 8, height: 8, minWidth: 8 } }}>
                  <NotificationsOutlined sx={{ fontSize: 18 }} />
                </Badge>
              </IconButton>
              <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0 }}>
                <Avatar sx={{ width: 32, height: 32, fontSize: '0.75rem', borderRadius: '8px', bgcolor: T.accent }}>
                  {user?.firstName?.[0]}{user?.lastName?.[0]}
                </Avatar>
              </IconButton>
            </Box>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}
              PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)', minWidth: 180, '& .MuiMenuItem-root': { fontSize: '0.85rem' } } }}>
              <MenuItem disabled>
                <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain }}>{user?.firstName} {user?.lastName}</Typography>
              </MenuItem>
              <Divider sx={{ borderColor: T.border }} />
              <MenuItem onClick={() => { setAnchorEl(null); navigate('/client/profile'); }}>
                <ListItemIcon><Settings fontSize="small" sx={{ color: T.textSub }} /></ListItemIcon>
                <ListItemText>Settings</ListItemText>
              </MenuItem>
              <MenuItem onClick={() => { setAnchorEl(null); handleLogout(); }}>
                <ListItemIcon><Logout fontSize="small" sx={{ color: T.error }} /></ListItemIcon>
                <ListItemText sx={{ color: T.error }}>Logout</ListItemText>
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box sx={{ flex: 1, overflow: 'auto', p: { xs: 2, md: 4 }, pb: { xs: 10, md: 4 } }}>
          <Outlet />
        </Box>
      </Box>

      {isMobile && (
        <Paper sx={{ position: 'fixed', bottom: 0, left: 0, right: 0, bgcolor: T.sidebarBg, borderTop: `1px solid ${T.sidebarBorder}`, zIndex: 1000 }} elevation={0}>
          <BottomNavigation value={currentTab >= 0 ? currentTab : 0} onChange={(_, idx) => navigate(navItems[idx].path)}
            sx={{
              bgcolor: 'transparent', height: 64,
              '& .MuiBottomNavigationAction-root': { color: T.navColor, minWidth: 0, '&.Mui-selected': { color: T.accent } },
              '& .MuiBottomNavigationAction-label': { fontSize: '0.65rem', fontWeight: 600, '&.Mui-selected': { fontSize: '0.65rem' } },
            }}>
            {navItems.map((item) => (
              <BottomNavigationAction key={item.label} label={item.label} icon={item.icon} />
            ))}
          </BottomNavigation>
        </Paper>
      )}
    </Box>
  );
}
