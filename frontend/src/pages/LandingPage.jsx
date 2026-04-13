import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Button, Grid, Card, CardContent,
  AppBar, Toolbar, Stack, Avatar, AvatarGroup, useMediaQuery, Skeleton, IconButton,
  Fade,
} from '@mui/material';
import {
  FitnessCenter, DirectionsRun, SelfImprovement, Sports,
  CheckCircle, LocalFireDepartment, Timer, Star,
  Instagram, Phone as PhoneIcon, Close,
} from '@mui/icons-material';
import { useTheme } from '@mui/material/styles';
import logo from '../logo2.png';

const CLASSES = [
  { name: 'Weight Training', icon: <FitnessCenter fontSize="small" />, desc: 'Build muscle and strength with expert guidance.', img: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1470&auto=format&fit=crop' },
  { name: 'Cardio HIIT', icon: <DirectionsRun fontSize="small" />, desc: 'High-intensity interval training for maximum burn.', img: 'https://images.unsplash.com/photo-1601422407692-ec4eeec1d9b3?q=80&w=1450&auto=format&fit=crop' },
  { name: 'Yoga & Flexibility', icon: <SelfImprovement fontSize="small" />, desc: 'Mind-body balance and deep restorative stretching.', img: 'https://images.unsplash.com/photo-1599901860904-17e6ed7083a0?q=80&w=1470&auto=format&fit=crop' },
  { name: 'CrossFit', icon: <Sports fontSize="small" />, desc: 'Functional fitness with a competitive spirit.', img: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=1470&auto=format&fit=crop' },
];

const STATS = [
  { num: '500+', label: 'Active Members' },
  { num: '15+', label: 'Expert Trainers' },
  { num: '50+', label: 'Weekly Classes' },
  { num: '10K+', label: 'Transformations' },
];

const DURATION_LABEL = { monthly: '/mo', quarterly: '/3 mo', semi_annual: '/6 mo', annual: '/yr', daily: '/day', weekly: '/wk', custom: '' };
const TIER_ORDER = ['basic', 'standard', 'premium', 'vip'];

export default function LandingPage() {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [scrolled, setScrolled] = useState(false);
  const [landingPlans, setLandingPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [showMascot, setShowMascot] = useState(true);
  const [showMascotMsg, setShowMascotMsg] = useState(true);
  const [mascotMsgIdx, setMascotMsgIdx] = useState(0);

  const mascotMessages = [
    "Hey there! 👋 I'm GymBuddy! Ready to transform your fitness?",
    "We have expert trainers, world-class equipment, and a great community!",
    "Check out our pricing plans — there's one perfect for you! 💪",
    "Join 500+ members who are already crushing their fitness goals!",
    "First visit? We'll show you around! Just log in to get started!",
  ];

  // Minimal, clean font family matching the design
  const fontStyles = { fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, Roboto, sans-serif' };

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  useEffect(() => {
    fetch('/api/subscriptions/plans')
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          const all = data.data || [];
          // Pick best monthly plan per tier, sorted by TIER_ORDER, max 3
          const monthly = all.filter(p => p.durationType === 'monthly');
          const picked = [];
          for (const tier of TIER_ORDER) {
            const found = monthly.find(p => p.tier === tier) || all.find(p => p.tier === tier);
            if (found && picked.length < 3) picked.push(found);
          }
          setLandingPlans(picked);
        }
      })
      .catch(() => {})
      .finally(() => setPlansLoading(false));
  }, []);

  return (
    <Box sx={{ bgcolor: '#0B0A0F', minHeight: '100vh', overflow: 'hidden', ...fontStyles }}>
      
      {/* Navbar */}
      <AppBar 
        position="fixed" 
        elevation={0}
        sx={{
          bgcolor: scrolled ? 'rgba(11, 10, 15, 0.9)' : 'transparent',
          backdropFilter: scrolled ? 'blur(12px)' : 'none',
          borderBottom: scrolled ? '1px solid rgba(255, 255, 255, 0.05)' : '1px solid transparent',
          transition: 'all 0.3s ease',
          pt: 1
        }}
      >
        <Container maxWidth="xl">
          {/* Increased padding for more space in header */}
          <Toolbar sx={{ py: 2, justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 48, width: 'auto' }} />
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#FFC107', ...fontStyles }}>
                EQUINOXX
              </Typography>
            </Box>
            
            {!isMobile && (
              <Stack direction="row" spacing={5} sx={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)' }}>
                <Typography component="span" sx={{ color: '#000', bgcolor: '#fff', px: 2, py: 0.5, borderRadius: 5, fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer', ...fontStyles }}>Home</Typography>
                {['Services', 'Pricing', 'Why Us', 'Our News'].map(item => (
                  <Typography key={item} component="a" href={`#${item.toLowerCase()}`} sx={{ color: '#A0A0AB', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 500, cursor: 'pointer', ...fontStyles, '&:hover': { color: '#fff' }, transition: 'color 0.2s', py: 0.5 }}>
                    {item}
                  </Typography>
                ))}
              </Stack>
            )}
            
            {/* Added Login button, removed hamburger menu */}
            <Button 
              variant="outlined" 
              onClick={() => navigate('/login')}
              sx={{ 
                color: '#fff', 
                borderColor: 'rgba(255,255,255,0.3)', 
                borderRadius: 8, 
                px: 3, 
                py: 0.8,
                textTransform: 'none', 
                fontWeight: 600, 
                fontSize: '0.85rem',
                '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.05)' },
                ...fontStyles 
              }}
            >
              Log In
            </Button>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Hero Section */}
      <Box
        sx={{
          position: 'relative',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          background: `radial-gradient(circle at 20% 50%, rgba(255,193,7,0.15) 0%, #0B0A0F 50%)`,
          pt: { xs: 12, md: 0 }
        }}
      >
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 1 }}>
          <Grid container spacing={4} alignItems="center">
            
            {/* Left Content */}
            <Grid item xs={12} md={6}>
              <Typography 
                variant="h1" 
                sx={{ 
                  // Decreased font size here
                  fontSize: { xs: '2.5rem', md: '3.5rem', lg: '4rem' },
                  fontWeight: 800, lineHeight: 1.1, mb: 3, color: '#fff', letterSpacing: '-1px', ...fontStyles
                }}
              >
                Get Fit,<br />
                Get Strong,<br />
                Get Healthy!
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  color: '#A0A0AB', mb: 6, maxWidth: 480, lineHeight: 1.6, 
                  fontWeight: 400, fontSize: '1rem', ...fontStyles
                }}
              >
                Welcome to our fitness training program designed to help you achieve your fitness goals and transform your body and mind.
              </Typography>

              {/* Collaboration Logos (Buttons removed above this) */}
              <Box>
                <Typography variant="caption" sx={{ color: '#737380', mb: 2, display: 'block' }}>Collaboration with</Typography>
                <Stack direction="row" spacing={4} alignItems="center" sx={{ opacity: 0.7 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.2rem', fontFamily: 'sans-serif', letterSpacing: '-1px' }}>adidas</Typography>
                  <Typography sx={{ fontWeight: 900, fontSize: '1.2rem', fontStyle: 'italic', fontFamily: 'sans-serif' }}>NIKE</Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Box sx={{ display: 'flex', gap: 0.2 }}>
                       <Box sx={{ width: 4, height: 4, bgcolor: '#fff', borderRadius: '50%' }} />
                       <Box sx={{ width: 4, height: 4, bgcolor: '#fff', borderRadius: '50%' }} />
                    </Box>
                    <Typography sx={{ fontWeight: 600, fontSize: '1.2rem', letterSpacing: '-0.5px' }}>fitbit</Typography>
                  </Box>
                  <Typography sx={{ fontWeight: 800, fontSize: '1.2rem' }}>H</Typography>
                </Stack>
              </Box>
            </Grid>

            {/* Right Side - Image & Floating Cards */}
            <Grid item xs={12} md={6} sx={{ display: { xs: 'none', md: 'block' }, position: 'relative', height: '600px' }}>
              
              {/* Main abstract shaped image */}
              <Box sx={{ 
                position: 'absolute', right: '5%', top: '5%', width: '80%', height: '90%',
                backgroundImage: 'url(https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?q=80&w=1000&auto=format&fit=crop)',
                backgroundSize: 'cover', backgroundPosition: 'center top',
                borderRadius: '40% 60% 70% 30% / 40% 50% 60% 50%',
                boxShadow: '0 0 60px rgba(0,0,0,0.5)'
              }} />

              {/* Card 1: Experienced Trainer */}
              <Box sx={{
                position: 'absolute', top: '25%', left: '0%', 
                bgcolor: 'rgba(20, 20, 25, 0.6)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 4, p: 2, display: 'flex', flexDirection: 'column', gap: 1, boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
              }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Box sx={{ bgcolor: '#fff', borderRadius: '50%', p: 0.5, display: 'flex' }}><Star sx={{ fontSize: 14, color: '#000' }}/></Box>
                  <Typography sx={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600 }}>Experienced Trainer</Typography>
                </Stack>
                <Stack direction="row" alignItems="center" spacing={2} sx={{ mt: 1 }}>
                  <AvatarGroup max={4} sx={{ '& .MuiAvatar-root': { width: 28, height: 28, fontSize: '0.75rem', borderColor: '#222' } }}>
                    <Avatar src="https://i.pravatar.cc/100?img=11" />
                    <Avatar src="https://i.pravatar.cc/100?img=12" />
                    <Avatar src="https://i.pravatar.cc/100?img=13" />
                  </AvatarGroup>
                  <Typography sx={{ color: '#fff', fontSize: '0.9rem', fontWeight: 700 }}>50+</Typography>
                </Stack>
              </Box>

              {/* Card 2: Repetition During */}
              <Box sx={{
                position: 'absolute', top: '55%', left: '-5%', 
                bgcolor: 'rgba(20, 20, 25, 0.6)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 4, p: 2, minWidth: 160, boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
              }}>
                <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                  <Box sx={{ bgcolor: '#fff', borderRadius: '50%', p: 0.5, display: 'flex' }}><Timer sx={{ fontSize: 14, color: '#000' }}/></Box>
                  <Typography sx={{ color: '#fff', fontSize: '0.8rem', fontWeight: 600 }}>Repetition During</Typography>
                </Stack>
                <Typography sx={{ color: '#A0A0AB', fontSize: '0.75rem' }}>20 Minutes</Typography>
              </Box>

              {/* Card 3: Daily Calories Chart */}
              <Box sx={{
                position: 'absolute', bottom: '10%', right: '10%', 
                bgcolor: 'rgba(20, 20, 25, 0.8)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: 4, p: 2.5, width: 200, boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
              }}>
                <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <Box sx={{ bgcolor: '#fff', borderRadius: '50%', p: 0.5, display: 'flex' }}><LocalFireDepartment sx={{ fontSize: 14, color: '#000' }}/></Box>
                    <Typography sx={{ color: '#fff', fontSize: '0.85rem', fontWeight: 600 }}>Daily Calories</Typography>
                  </Stack>
                </Stack>
                
                {/* Bar Chart Simulation */}
                <Stack direction="row" alignItems="flex-end" justifyContent="space-between" sx={{ height: 60, mb: 1.5 }}>
                  {[40, 60, 30, 80, 50, 90, 45].map((height, i) => (
                    <Box key={i} sx={{ width: 12, height: `${height}%`, bgcolor: i === 5 ? '#fff' : 'rgba(255,255,255,0.2)', borderRadius: 4 }} />
                  ))}
                </Stack>
                <Typography sx={{ color: '#fff', fontSize: '1rem', fontWeight: 700, textAlign: 'center' }}>824 Cal</Typography>
              </Box>

            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Stats Bar */}
      <Box sx={{ borderBottom: '1px solid rgba(255,255,255,0.05)', bgcolor: '#0B0A0F' }}>
        <Container maxWidth="lg">
          <Grid container sx={{ py: 4 }}>
            {STATS.map((stat, i) => (
              <Grid item xs={6} sm={3} key={i} sx={{ 
                borderRight: i !== STATS.length - 1 ? { xs: 'none', sm: '1px solid rgba(255,255,255,0.05)' } : 'none',
                pl: { xs: 0, sm: i === 0 ? 0 : 4 },
                mb: { xs: 3, sm: 0 }
              }}>
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#fff', mb: 0.5, fontSize: '1.75rem', ...fontStyles }}>
                  {stat.num}
                </Typography>
                <Typography variant="caption" sx={{ color: '#A0A0AB', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>
                  {stat.label}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Facilities / Classes */}
      <Box id="services" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#0B0A0F' }}>
        <Container maxWidth="xl">
          <Box sx={{ mb: 6, textAlign: 'center' }}>
            <Typography variant="h3" sx={{ fontWeight: 700, color: '#fff', mb: 1.5, fontSize: '2rem', ...fontStyles }}>
              Engineered spaces.
            </Typography>
            <Typography variant="body2" sx={{ color: '#A0A0AB', ...fontStyles, fontSize: '0.95rem' }}>
              Distinct training zones perfectly calibrated for specialized workouts.
            </Typography>
          </Box>
          <Grid container spacing={3}>
            {CLASSES.map((cls, i) => (
              <Grid item xs={12} sm={6} md={3} key={i}>
                <Card sx={{ 
                  bgcolor: 'transparent', borderRadius: 4, border: 'none',
                  transition: 'transform 0.3s', cursor: 'pointer', height: '100%',
                  '&:hover': { transform: 'translateY(-8px)' }
                }}>
                  <Box component="img" src={cls.img} sx={{ width: '100%', height: 280, objectFit: 'cover', borderRadius: 4 }} />
                  <CardContent sx={{ p: 2, px: 0 }}>
                    <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                      <Box sx={{ color: '#fff', display: 'flex' }}>{cls.icon}</Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#fff', ...fontStyles }}>{cls.name}</Typography>
                    </Stack>
                    <Typography variant="body2" sx={{ color: '#737380', fontSize: '0.85rem', lineHeight: 1.5, ...fontStyles }}>{cls.desc}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* Pricing / Plans */}
      <Box id="pricing" sx={{ py: { xs: 8, md: 12 }, bgcolor: '#0B0A0F', borderTop: '1px solid rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 8 }}>
            <Typography variant="h3" sx={{ fontWeight: 700, color: '#fff', mb: 1.5, fontSize: '2rem', ...fontStyles }}>
              Transparent access.
            </Typography>
            <Typography variant="body2" sx={{ color: '#A0A0AB', ...fontStyles }}>
              Select a tier that aligns with your fitness requirements.
            </Typography>
          </Box>
          <Grid container spacing={3} justifyContent="center">
            {plansLoading
              ? [0, 1, 2].map(i => (
                  <Grid item xs={12} sm={6} md={4} key={i}>
                    <Skeleton variant="rounded" height={420} sx={{ bgcolor: 'rgba(255,255,255,0.05)', borderRadius: 4 }} />
                  </Grid>
                ))
              : landingPlans.map((plan, i) => {
                  const isPopular = plan.isRecommended;
                  const features = (plan.features || []).map(f => typeof f === 'string' ? f : f.name);
                  const price = plan.totalPrice ? Math.round(plan.totalPrice).toLocaleString('en-IN') : Math.round(plan.basePrice * 1.18).toLocaleString('en-IN');
                  const durationLabel = DURATION_LABEL[plan.durationType] || `/${plan.durationType}`;
                  return (
                    <Grid item xs={12} sm={6} md={4} key={plan._id || i}>
                      <Card sx={{
                        bgcolor: '#141419', borderRadius: 4,
                        border: isPopular ? '1px solid #fff' : '1px solid rgba(255,255,255,0.05)',
                        position: 'relative', height: '100%'
                      }}>
                        {isPopular && (
                          <Box sx={{
                            position: 'absolute', top: 0, left: 0, right: 0,
                            bgcolor: '#fff', color: '#000', py: 0.5,
                            textAlign: 'center', fontSize: '0.7rem', fontWeight: 700, letterSpacing: '1px',
                            borderTopLeftRadius: 16, borderTopRightRadius: 16
                          }}>
                            RECOMMENDED
                          </Box>
                        )}
                        <CardContent sx={{ p: 4, pt: isPopular ? 5 : 4, display: 'flex', flexDirection: 'column', height: '100%' }}>
                          <Typography variant="subtitle2" sx={{ color: '#A0A0AB', fontWeight: 600, textTransform: 'uppercase', mb: 0.5, ...fontStyles }}>
                            {plan.category || plan.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: '#555560', fontSize: '0.75rem', mb: 2, display: 'block', ...fontStyles }}>
                            {plan.sessionDuration >= 60
                              ? `${Math.floor(plan.sessionDuration / 60)}h${plan.sessionDuration % 60 ? ` ${plan.sessionDuration % 60}m` : ''}`
                              : `${plan.sessionDuration}m`} · {plan.duration} days
                          </Typography>
                          <Box sx={{ mb: 4, display: 'flex', alignItems: 'baseline' }}>
                            <Typography variant="h3" sx={{ fontWeight: 700, color: '#fff', ...fontStyles }}>
                              ₹{price}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#737380', ml: 1, ...fontStyles }}>
                              {durationLabel}
                            </Typography>
                          </Box>
                          <Stack spacing={1.5} sx={{ mb: 4, flexGrow: 1 }}>
                            {features.map((f, fi) => (
                              <Box key={fi} sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                <CheckCircle sx={{ fontSize: 16, color: '#fff' }} />
                                <Typography variant="body2" sx={{ color: '#D1D1D6', fontSize: '0.85rem', ...fontStyles }}>{f}</Typography>
                              </Box>
                            ))}
                          </Stack>
                          <Button
                            variant={isPopular ? 'contained' : 'outlined'}
                            fullWidth disableElevation onClick={() => navigate('/login')}
                            sx={{
                              py: 1.5, borderRadius: 8, textTransform: 'none', fontWeight: 600, fontSize: '0.85rem', ...fontStyles,
                              ...(isPopular
                                ? { bgcolor: '#fff', color: '#000', '&:hover': { bgcolor: '#e0e0e0' } }
                                : { borderColor: 'rgba(255,255,255,0.2)', color: '#fff', '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.05)' } })
                            }}
                          >
                            Get Started
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })
            }
          </Grid>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ py: 6, bgcolor: '#0B0A0F', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <Container maxWidth="lg">
          <Grid container spacing={4} alignItems="center">
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Box component="img" src={logo} alt="EQUINOXX" sx={{ height: 36, width: 'auto' }} />
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#FFC107', ...fontStyles }}>
                  EQUINOXX UNISEX
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#737380', ...fontStyles }}>
                Main Road, Kakinada, AP 533001
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ textAlign: { xs: 'left', md: 'center' } }}>
              <Stack direction="row" spacing={1.5} sx={{ justifyContent: { xs: 'flex-start', md: 'center' }, mb: 1 }}>
                <IconButton size="small" component="a" href="https://www.instagram.com/equinoxx_unisex_gym?igsh=MXIwczcwaGR5OTBpOA==" target="_blank" rel="noopener"
                  sx={{ color: '#A0A0AB', '&:hover': { color: '#FFC107' } }}>
                  <Instagram sx={{ fontSize: 18 }} />
                </IconButton>
                <IconButton size="small" component="a" href="tel:+919703128877"
                  sx={{ color: '#A0A0AB', '&:hover': { color: '#FFC107' } }}>
                  <PhoneIcon sx={{ fontSize: 18 }} />
                </IconButton>
              </Stack>
              <Typography variant="caption" sx={{ color: '#737380', display: 'block', ...fontStyles }}>
                +91 97031 28877
              </Typography>
            </Grid>
            <Grid item xs={12} md={4} sx={{ textAlign: { xs: 'left', md: 'right' } }}>
              <Typography variant="caption" sx={{ color: '#737380', display: 'block', mb: 1, ...fontStyles }}>
                © {new Date().getFullYear()} EQUINOXX UNISEX. All rights reserved.
              </Typography>
              <Stack direction="row" spacing={2} sx={{ justifyContent: { xs: 'flex-start', md: 'flex-end' } }}>
                <Typography component="a" href="#" variant="caption" sx={{ color: '#A0A0AB', textDecoration: 'none', '&:hover': { color: '#fff' } }}>Privacy Policy</Typography>
                <Typography component="a" href="#" variant="caption" sx={{ color: '#A0A0AB', textDecoration: 'none', '&:hover': { color: '#fff' } }}>Terms of Service</Typography>
              </Stack>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ─── GymBuddy Mascot (Floating Welcome Helper) ─────────────── */}
      {showMascot && (
        <Box sx={{
          position: 'fixed', bottom: 20, right: 20, zIndex: 1300,
          display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 1,
        }}>
          <Fade in={showMascotMsg}>
            <Box sx={{
              px: 2, py: 1.5, bgcolor: 'rgba(20,20,25,0.95)', border: '1px solid rgba(255,193,7,0.3)',
              borderRadius: '14px 14px 4px 14px', maxWidth: 230, backdropFilter: 'blur(12px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}>
              <Typography sx={{ color: '#fff', fontSize: '0.75rem', fontWeight: 600, lineHeight: 1.5 }}>
                {mascotMessages[mascotMsgIdx]}
              </Typography>
              <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 0.5, mt: 0.75 }}>
                <Button size="small" onClick={() => setMascotMsgIdx(i => (i + 1) % mascotMessages.length)} sx={{ fontSize: '0.6rem', color: '#FFC107', textTransform: 'none', fontWeight: 700, minWidth: 0, p: 0.25 }}>
                  Next →
                </Button>
                <Button size="small" onClick={() => navigate('/login')} sx={{ fontSize: '0.6rem', color: '#FFC107', textTransform: 'none', fontWeight: 700, minWidth: 0, p: 0.25 }}>
                  Join Now 🏋️
                </Button>
              </Box>
            </Box>
          </Fade>
          <Box onClick={() => { setShowMascotMsg(m => !m); setMascotMsgIdx(i => (i + 1) % mascotMessages.length); }} sx={{
            cursor: 'pointer', position: 'relative',
            animation: 'mascotBounce 2.5s ease-in-out infinite',
            '@keyframes mascotBounce': { '0%, 100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-5px)' } },
            filter: 'drop-shadow(0 4px 16px rgba(255,193,7,0.3))',
          }}>
            <IconButton onClick={(e) => { e.stopPropagation(); setShowMascot(false); }}
              sx={{ position: 'absolute', top: -6, right: -6, zIndex: 10, p: 0.25, bgcolor: 'rgba(20,20,25,0.9)', border: '1px solid rgba(255,255,255,0.1)', '&:hover': { bgcolor: '#333' } }}>
              <Close sx={{ fontSize: 10, color: '#a1a1aa' }} />
            </IconButton>
            <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" width={60} height={60}>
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
                <circle cx="50" cy="68" r="7" fill="#c08050"/></g>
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
      )}
    </Box>
  );
}