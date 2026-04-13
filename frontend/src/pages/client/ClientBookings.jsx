import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button,
  Dialog, DialogTitle, DialogContent, DialogActions,
  Tab, Tabs, TextField, Skeleton, InputBase,
} from '@mui/material';
import {
  FitnessCenter, AccessTime, People, CalendarMonth,
  CheckCircle, Cancel, HourglassEmpty, Search, EventBusy,
  Schedule, ArrowForward,
} from '@mui/icons-material';
import { classAPI, bookingAPI } from '../../services/api';
import toast from 'react-hot-toast';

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
  inputBg:      '#131315',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '14px', boxShadow: 'none' };

const darkInputStyle = {
  '& .MuiOutlinedInput-root': {
    borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem',
    '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted },
    '&.Mui-focused fieldset': { borderColor: T.accent },
  },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' },
  '& .MuiInputLabel-root.Mui-focused': { color: T.accent },
};

const typeColors = {
  yoga: '#10b981', cardio: '#ef4444', strength: '#f59e0b', hiit: '#ef4444',
  crossfit: '#8b5cf6', zumba: '#ec4899', pilates: '#06b6d4', kickboxing: '#f97316',
  spinning: '#3b82f6', meditation: '#10b981',
};

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function ClientBookings() {
  const [classes, setClasses] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [bookDialog, setBookDialog] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    Promise.all([
      classAPI.list().then(r => setClasses(r.data.data)),
      bookingAPI.list().then(r => setBookings(r.data.data)),
    ]).catch(() => toast.error('Failed to load data'))
      .finally(() => setLoading(false));
  }, []);

  const refreshBookings = () => {
    bookingAPI.list().then(r => setBookings(r.data.data)).catch(() => {});
  };

  const handleBook = async () => {
    try {
      await bookingAPI.create({ classId: selectedClass._id, date: selectedDate });
      toast.success('Class booked successfully!');
      setBookDialog(false);
      refreshBookings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Booking failed');
    }
  };

  const handleCancel = async (bookingId) => {
    try {
      await bookingAPI.cancel(bookingId);
      toast.success('Booking cancelled');
      refreshBookings();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cancel failed');
    }
  };

  const openBooking = (cls) => {
    setSelectedClass(cls);
    const today = new Date();
    const classDays = cls.schedule?.dayOfWeek || [];
    let nextDate = new Date(today);
    for (let i = 0; i <= 7; i++) {
      const checkDate = new Date(today);
      checkDate.setDate(today.getDate() + i);
      const dayName = daysOfWeek[checkDate.getDay() === 0 ? 6 : checkDate.getDay() - 1];
      if (classDays.includes(dayName)) { nextDate = checkDate; break; }
    }
    setSelectedDate(nextDate.toISOString().split('T')[0]);
    setBookDialog(true);
  };

  const upcomingBookings = bookings.filter(b => b.status === 'confirmed' || b.status === 'waitlisted');
  const pastBookings = bookings.filter(b => b.status === 'attended' || b.status === 'cancelled' || b.status === 'no_show');
  const filteredClasses = classes.filter(c => !searchQuery || c.name?.toLowerCase().includes(searchQuery.toLowerCase()) || c.type?.toLowerCase().includes(searchQuery.toLowerCase()));
  const classTypes = [...new Set(classes.map(c => c.type).filter(Boolean))];

  return (
    <Box>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3, flexWrap: 'wrap', gap: 1 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 800, color: T.textMain, letterSpacing: '-0.5px' }}>
            Class Bookings
          </Typography>
          <Typography variant="body2" sx={{ color: T.textMuted, mt: 0.5, fontSize: '0.8rem' }}>
            Browse and book available classes
          </Typography>
        </Box>
        {!loading && (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Chip
              icon={<FitnessCenter sx={{ fontSize: 14, color: `${T.accent} !important` }} />}
              label={`${classes.length} classes`}
              size="small"
              sx={{ height: 26, fontSize: '0.65rem', fontWeight: 600, bgcolor: `${T.accent}08`, color: T.accent, border: `1px solid ${T.accent}25`, borderRadius: '6px' }}
            />
            <Chip
              icon={<CalendarMonth sx={{ fontSize: 14, color: `${T.info} !important` }} />}
              label={`${upcomingBookings.length} booked`}
              size="small"
              sx={{ height: 26, fontSize: '0.65rem', fontWeight: 600, bgcolor: `${T.info}08`, color: T.info, border: `1px solid ${T.info}25`, borderRadius: '6px' }}
            />
          </Box>
        )}
      </Box>

      {/* Tabs */}
      <Box sx={{ mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{
          minHeight: 36,
          '& .MuiTab-root': {
            color: T.textMuted, textTransform: 'none', fontWeight: 600, fontSize: '0.78rem',
            minHeight: 36, px: 2, py: 0.75, borderRadius: '8px', mr: 0.75,
            '&.Mui-selected': { color: T.accent, bgcolor: `${T.accent}10` },
          },
          '& .MuiTabs-indicator': { display: 'none' },
        }}>
          <Tab label="Available Classes" />
          <Tab label={`My Bookings (${upcomingBookings.length})`} />
          <Tab label="History" />
        </Tabs>
      </Box>

      {loading ? (
        <Grid container spacing={2}>
          {[0,1,2,3].map(i => (
            <Grid item xs={12} sm={6} key={i}>
              <Skeleton variant="rounded" height={160} sx={{ bgcolor: 'rgba(255,255,255,0.04)', borderRadius: '12px' }} />
            </Grid>
          ))}
        </Grid>
      ) : (
        <>
          {/* Available Classes */}
          {tab === 0 && (
            <>
              {/* Search + Type Filters */}
              <Box sx={{ mb: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                <Box sx={{
                  display: 'flex', alignItems: 'center', gap: 0.75,
                  bgcolor: T.iconBg, borderRadius: '10px', px: 1.5, py: 1, border: `1px solid ${T.border}`,
                }}>
                  <Search sx={{ fontSize: 18, color: T.textMuted }} />
                  <InputBase
                    placeholder="Search classes by name or type…"
                    value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    sx={{ fontSize: '0.82rem', color: T.textMain, flex: 1, '& input::placeholder': { color: T.textMuted, opacity: 1 } }}
                  />
                </Box>
                {classTypes.length > 0 && (
                  <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                    <Chip label="All" size="small" onClick={() => setSearchQuery('')}
                      sx={{
                        height: 24, fontSize: '0.65rem', fontWeight: 600, borderRadius: '6px', cursor: 'pointer',
                        bgcolor: !searchQuery ? `${T.accent}15` : T.iconBg,
                        color: !searchQuery ? T.accent : T.textMuted,
                        border: `1px solid ${!searchQuery ? T.accent : T.border}25`,
                      }}
                    />
                    {classTypes.map(type => (
                      <Chip key={type} label={type} size="small"
                        onClick={() => setSearchQuery(searchQuery === type ? '' : type)}
                        sx={{
                          height: 24, fontSize: '0.65rem', fontWeight: 600, borderRadius: '6px', cursor: 'pointer', textTransform: 'capitalize',
                          bgcolor: searchQuery === type ? `${typeColors[type] || T.accent}15` : T.iconBg,
                          color: searchQuery === type ? (typeColors[type] || T.accent) : T.textMuted,
                          border: `1px solid ${searchQuery === type ? (typeColors[type] || T.accent) : T.border}25`,
                        }}
                      />
                    ))}
                  </Box>
                )}
              </Box>
              <Grid container spacing={2}>
                {filteredClasses.map((cls) => {
                  const typeColor = typeColors[cls.type] || T.accent;
                  return (
                    <Grid item xs={12} sm={6} md={6} key={cls._id}>
                      <Card sx={{
                        ...cardStyle, transition: 'all 0.2s',
                        '&:hover': { borderColor: `${typeColor}40`, transform: 'translateY(-2px)' },
                      }}>
                        <CardContent sx={{ p: 2.5 }}>
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1.5 }}>
                            <Box sx={{ flex: 1 }}>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                                <Box sx={{
                                  width: 32, height: 32, borderRadius: '8px',
                                  bgcolor: `${typeColor}12`, border: `1px solid ${typeColor}20`,
                                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: typeColor,
                                }}>
                                  <FitnessCenter sx={{ fontSize: 16 }} />
                                </Box>
                                <Typography variant="body1" sx={{ fontWeight: 700, color: T.textMain, fontSize: '0.95rem' }}>
                                  {cls.name}
                                </Typography>
                              </Box>
                              <Chip label={cls.type} size="small"
                                sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: `${typeColor}15`, color: typeColor, borderRadius: '5px', textTransform: 'capitalize' }}
                              />
                            </Box>
                            <Button variant="contained" size="small" onClick={() => openBooking(cls)}
                              sx={{
                                minWidth: 72, fontSize: '0.75rem', fontWeight: 700, borderRadius: '8px',
                                bgcolor: T.accent, color: '#000', boxShadow: 'none', textTransform: 'none',
                                '&:hover': { bgcolor: '#FFD54F', boxShadow: 'none' },
                              }}>
                              Book
                            </Button>
                          </Box>

                          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <AccessTime sx={{ fontSize: 13, color: T.textMuted }} />
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.78rem' }}>
                                {cls.schedule?.startTime} – {cls.schedule?.endTime}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <CalendarMonth sx={{ fontSize: 13, color: T.textMuted }} />
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.78rem' }}>
                                {(cls.schedule?.dayOfWeek || []).map(d => d.slice(0, 3)).join(', ')}
                              </Typography>
                            </Box>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                              <People sx={{ fontSize: 13, color: T.textMuted }} />
                              <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.78rem' }}>
                                Capacity: {cls.schedule?.capacity} · Waitlist: {cls.schedule?.waitlistCapacity}
                              </Typography>
                            </Box>
                          </Box>

                          {cls.trainer && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, mt: 1.5, pt: 1.5, borderTop: `1px solid ${T.border}` }}>
                              <Box sx={{ width: 22, height: 22, borderRadius: '6px', bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.accent, fontSize: '0.6rem', fontWeight: 700 }}>
                                {cls.trainer.firstName?.[0]}
                              </Box>
                              <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.7rem' }}>
                                {cls.trainer.firstName} {cls.trainer.lastName}
                              </Typography>
                            </Box>
                          )}

                          {cls.requiredTier && cls.requiredTier !== 'basic' && (
                            <Chip label={`${cls.requiredTier}+ required`} size="small"
                              sx={{ mt: 1.5, height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: `${T.warning}15`, color: T.warning, borderRadius: '4px' }}
                            />
                          )}
                        </CardContent>
                      </Card>
                    </Grid>
                  );
                })}
                {filteredClasses.length === 0 && (
                  <Grid item xs={12}>
                    <Box sx={{ textAlign: 'center', py: 6 }}>
                      <FitnessCenter sx={{ fontSize: 40, color: T.textMuted, mb: 1 }} />
                      <Typography sx={{ color: T.textMuted, fontSize: '0.9rem' }}>No classes available</Typography>
                    </Box>
                  </Grid>
                )}
              </Grid>
            </>
          )}

          {/* My Bookings */}
          {tab === 1 && (
            <Box>
              {upcomingBookings.length === 0 ? (
                <Card sx={cardStyle}>
                  <CardContent sx={{ py: 5, textAlign: 'center' }}>
                    <CalendarMonth sx={{ fontSize: 40, color: T.textMuted, mb: 1.5 }} />
                    <Typography variant="body1" sx={{ color: T.textMuted, mb: 2 }}>No upcoming bookings</Typography>
                    <Button variant="outlined" size="small" onClick={() => setTab(0)}
                      sx={{ fontSize: '0.75rem', borderColor: T.border, color: T.textSub, borderRadius: '8px', textTransform: 'none', '&:hover': { borderColor: T.accent, color: T.accent } }}>
                      Browse Classes
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                upcomingBookings.map((b) => (
                  <Card key={b._id} sx={{ ...cardStyle, mb: 1.5, borderLeft: `3px solid ${b.status === 'confirmed' ? T.success : T.warning}` }}>
                    <CardContent sx={{ p: 2.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{
                          width: 36, height: 36, borderRadius: '8px', bgcolor: T.iconBg,
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          color: b.status === 'confirmed' ? T.success : T.warning,
                        }}>
                          {b.status === 'confirmed' ? <CheckCircle sx={{ fontSize: 18 }} /> : <HourglassEmpty sx={{ fontSize: 18 }} />}
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>
                            {b.classId?.name}
                          </Typography>
                          <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.7rem' }}>
                            {new Date(b.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric' })}
                            {' · '}{b.classId?.schedule?.startTime} – {b.classId?.schedule?.endTime}
                          </Typography>
                          {b.status === 'waitlisted' && (
                            <Typography variant="caption" sx={{ color: T.warning, display: 'block', fontSize: '0.65rem', mt: 0.25 }}>
                              Waitlist position: #{b.waitlistPosition}
                            </Typography>
                          )}
                        </Box>
                      </Box>
                      <Button variant="outlined" size="small" onClick={() => handleCancel(b._id)}
                        startIcon={<Cancel sx={{ fontSize: 14 }} />}
                        sx={{
                          fontSize: '0.7rem', fontWeight: 600, borderRadius: '8px', textTransform: 'none',
                          borderColor: `${T.error}40`, color: T.error,
                          '&:hover': { borderColor: T.error, bgcolor: `${T.error}08` },
                        }}>
                        Cancel
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </Box>
          )}

          {/* History */}
          {tab === 2 && (
            <Box>
              {pastBookings.length === 0 ? (
                <Card sx={cardStyle}>
                  <CardContent sx={{ py: 5, textAlign: 'center' }}>
                    <EventBusy sx={{ fontSize: 40, color: T.textMuted, mb: 1.5 }} />
                    <Typography sx={{ color: T.textMuted }}>No booking history</Typography>
                  </CardContent>
                </Card>
              ) : (
                pastBookings.map((b) => (
                  <Card key={b._id} sx={{ ...cardStyle, mb: 1.5 }}>
                    <CardContent sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <Box sx={{ width: 32, height: 32, borderRadius: '8px', bgcolor: T.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: T.textMuted }}>
                          <FitnessCenter sx={{ fontSize: 16 }} />
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.82rem' }}>{b.classId?.name}</Typography>
                          <Typography variant="caption" sx={{ color: T.textMuted, fontSize: '0.65rem' }}>
                            {new Date(b.date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                          </Typography>
                        </Box>
                      </Box>
                      <Chip label={b.status} size="small"
                        sx={{
                          height: 20, fontSize: '0.6rem', fontWeight: 700, borderRadius: '4px',
                          bgcolor: b.status === 'attended' ? `${T.success}15` : `${T.error}15`,
                          color: b.status === 'attended' ? T.success : T.error,
                        }}
                      />
                    </CardContent>
                  </Card>
                ))
              )}
            </Box>
          )}
        </>
      )}

      {/* Book Dialog */}
      <Dialog open={bookDialog} onClose={() => setBookDialog(false)} maxWidth="xs" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: '0 16px 48px rgba(0,0,0,0.5)' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, pb: 1 }}>Book Class</DialogTitle>
        <DialogContent>
          {selectedClass && (
            <Box>
              <Box sx={{
                p: 2, mb: 2.5, borderRadius: '10px', mt: 1,
                bgcolor: `${typeColors[selectedClass.type] || T.accent}08`,
                border: `1px solid ${typeColors[selectedClass.type] || T.accent}20`,
              }}>
                <Typography variant="body1" sx={{ fontWeight: 700, color: T.textMain, mb: 0.5 }}>
                  {selectedClass.name}
                </Typography>
                <Typography variant="body2" sx={{ color: T.textSub, fontSize: '0.8rem' }}>
                  {selectedClass.schedule?.startTime} – {selectedClass.schedule?.endTime}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Chip label={selectedClass.type} size="small"
                    sx={{ height: 20, fontSize: '0.6rem', fontWeight: 700, bgcolor: `${typeColors[selectedClass.type] || T.accent}15`, color: typeColors[selectedClass.type] || T.accent, borderRadius: '4px' }}
                  />
                  <Chip label={`${(selectedClass.schedule?.dayOfWeek || []).map(d => d.slice(0, 3)).join(', ')}`} size="small"
                    sx={{ height: 20, fontSize: '0.6rem', fontWeight: 600, bgcolor: T.iconBg, color: T.textMuted, borderRadius: '4px' }}
                  />
                </Box>
              </Box>
              <Typography variant="body2" sx={{ color: T.textSub, mb: 1, fontSize: '0.8rem', fontWeight: 600 }}>Select date:</Typography>
              <TextField
                type="date" fullWidth size="small"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                inputProps={{ min: new Date().toISOString().split('T')[0] }}
                sx={darkInputStyle}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setBookDialog(false)}
            sx={{ color: T.textMuted, fontSize: '0.8rem', textTransform: 'none', fontWeight: 600 }}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleBook} disabled={!selectedDate}
            sx={{
              fontSize: '0.8rem', fontWeight: 700, borderRadius: '8px', textTransform: 'none',
              bgcolor: T.accent, color: '#000', boxShadow: 'none', px: 3,
              '&:hover': { bgcolor: '#FFD54F', boxShadow: 'none' },
              '&:disabled': { bgcolor: T.iconBg, color: T.textMuted },
            }}>
            Confirm Booking
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
