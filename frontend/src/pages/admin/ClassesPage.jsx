import { useState, useEffect } from 'react';
import {
  Box, Typography, Card, CardContent, Grid, Chip, Button, Avatar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem,
  LinearProgress, IconButton, Tooltip,
} from '@mui/material';
import {
  Add, Edit, Delete, AccessTime, People, FitnessCenter,
  FileDownload, Refresh, Event,
} from '@mui/icons-material';
import { classAPI } from '../../services/api';
import toast from 'react-hot-toast';

const T = {
  mainBg: '#09090b', cardBg: '#1c1c1e', border: '#27272a',
  textMain: '#ffffff', textSub: '#a1a1aa', textMuted: '#71717a',
  accent: '#FFC107', accentLight: 'rgba(99,102,241,0.1)',
  error: '#ef4444', success: '#10b981', warning: '#f59e0b', info: '#3b82f6',
  inputBg: '#131315', hoverBg: 'rgba(255,255,255,0.04)',
};

const cardStyle = { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px', boxShadow: 'none' };
const darkInputStyle = {
  '& .MuiOutlinedInput-root': { borderRadius: '8px', bgcolor: T.inputBg, color: T.textMain, fontSize: '0.85rem', '& fieldset': { borderColor: T.border }, '&:hover fieldset': { borderColor: T.textMuted }, '&.Mui-focused fieldset': { borderColor: T.accentPurple } },
  '& .MuiInputLabel-root': { color: T.textMuted, fontSize: '0.85rem' }, '& .MuiInputLabel-root.Mui-focused': { color: T.accentPurple },
};
const darkMenuProps = { PaperProps: { sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, boxShadow: '0 8px 24px rgba(0,0,0,0.5)', '& .MuiMenuItem-root': { color: T.textMain, fontSize: '0.85rem', '&:hover': { bgcolor: T.hoverBg }, '&.Mui-selected': { bgcolor: T.accentLight, color: T.accentPurple } } } } };

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const classTypes = ['yoga', 'cardio', 'strength', 'hiit', 'crossfit', 'zumba', 'pilates', 'kickboxing', 'spinning', 'meditation'];
const typeColors = {
  yoga: '#10b981', cardio: '#ef4444', strength: '#f59e0b', hiit: '#dc2626',
  crossfit: '#FFAB00', zumba: '#ec4899', pilates: '#06b6d4', kickboxing: '#f97316',
  spinning: '#3b82f6', meditation: '#84cc16',
};

const emptyForm = {
  name: '', type: 'yoga', trainer: '', capacity: 20, waitlistCapacity: 5,
  dayOfWeek: [], startTime: '07:00', endTime: '08:00', requiredTier: 'basic',
  description: '', color: '#FFC107',
};

export default function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [viewMode, setViewMode] = useState('schedule'); // schedule | list

  const fetchClasses = async () => {
    try { const { data } = await classAPI.list(); setClasses(data.data); }
    catch { toast.error('Failed to load classes'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchClasses(); }, []);

  const openCreate = () => { setForm(emptyForm); setEditId(null); setDialog(true); };
  const openEdit = (cls) => {
    setForm({
      name: cls.name, type: cls.type, trainer: cls.trainer?._id || '',
      capacity: cls.schedule?.capacity || 20, waitlistCapacity: cls.schedule?.waitlistCapacity || 5,
      dayOfWeek: cls.schedule?.dayOfWeek || [], startTime: cls.schedule?.startTime || '07:00',
      endTime: cls.schedule?.endTime || '08:00', requiredTier: cls.requiredTier || 'basic',
      description: cls.description || '', color: cls.color || '#FFC107',
    });
    setEditId(cls._id); setDialog(true);
  };

  const handleSubmit = async () => {
    try {
      const payload = {
        name: form.name, type: form.type, description: form.description,
        color: form.color, requiredTier: form.requiredTier,
        schedule: { dayOfWeek: form.dayOfWeek, startTime: form.startTime, endTime: form.endTime, capacity: parseInt(form.capacity), waitlistCapacity: parseInt(form.waitlistCapacity) },
      };
      if (form.trainer) payload.trainer = form.trainer;
      if (editId) { await classAPI.update(editId, payload); toast.success('Class updated'); }
      else { await classAPI.create(payload); toast.success('Class created'); }
      setDialog(false); fetchClasses();
    } catch (err) { toast.error(err.response?.data?.error || 'Operation failed'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class?')) return;
    try { await classAPI.delete(id); toast.success('Class deleted'); fetchClasses(); }
    catch (err) { toast.error(err.response?.data?.error || 'Delete failed'); }
  };

  const toggleDay = (day) => {
    const days = form.dayOfWeek.includes(day) ? form.dayOfWeek.filter(d => d !== day) : [...form.dayOfWeek, day];
    setForm({ ...form, dayOfWeek: days });
  };

  if (loading) return <LinearProgress sx={{ mt: 2, '& .MuiLinearProgress-bar': { bgcolor: T.accentPurple } }} />;

  const groupedByDay = {};
  daysOfWeek.forEach(day => { groupedByDay[day] = classes.filter(c => c.schedule?.dayOfWeek?.includes(day)); });
  const totalSlots = classes.reduce((s, c) => s + (c.schedule?.capacity || 0), 0);

  return (
    <Box sx={{ pb: 5 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3, flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, color: T.textMain, letterSpacing: '-0.2px' }}>Class Schedule</Typography>
          <Typography variant="body2" sx={{ color: T.textSub, mt: 0.25, fontSize: '0.8rem' }}>{classes.length} classes configured · {totalSlots} total slots</Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1.5 }}>
          <Box sx={{ display: 'flex', bgcolor: T.inputBg, borderRadius: '8px', border: `1px solid ${T.border}`, overflow: 'hidden' }}>
            {['schedule', 'list'].map(mode => (
              <Button key={mode} size="small" onClick={() => setViewMode(mode)}
                sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.8rem', borderRadius: 0, px: 2, color: viewMode === mode ? T.accentPurple : T.textSub,
                  bgcolor: viewMode === mode ? T.accentLight : 'transparent', '&:hover': { bgcolor: T.hoverBg } }}>
                {mode === 'schedule' ? 'Schedule' : 'List'}
              </Button>
            ))}
          </Box>
          <Button variant="contained" startIcon={<Add fontSize="small" />} onClick={openCreate}
            sx={{ bgcolor: T.accentPurple, color: '#fff', fontWeight: 600, textTransform: 'none', borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5', boxShadow: 'none' } }}>
            New Class
          </Button>
        </Box>
      </Box>

      {/* Stats Row */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        {[
          { label: 'Total Classes', value: classes.length, icon: <FitnessCenter sx={{ fontSize: 20, color: T.accentPurple }} /> },
          { label: 'Class Types', value: new Set(classes.map(c => c.type)).size, icon: <Event sx={{ fontSize: 20, color: T.info }} /> },
          { label: 'Total Capacity', value: totalSlots, icon: <People sx={{ fontSize: 20, color: T.success }} /> },
          { label: 'Active Days', value: new Set(classes.flatMap(c => c.schedule?.dayOfWeek || [])).size, icon: <AccessTime sx={{ fontSize: 20, color: T.warning }} /> },
        ].map((item, i) => (
          <Grid item xs={6} sm={3} key={i}>
            <Card sx={cardStyle}>
              <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box sx={{ p: 1, bgcolor: T.inputBg, borderRadius: '8px', display: 'flex', border: `1px solid ${T.border}` }}>{item.icon}</Box>
                <Box>
                  <Typography variant="caption" sx={{ color: T.textSub, textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, fontSize: '0.65rem' }}>{item.label}</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: T.textMain, lineHeight: 1.2 }}>{item.value}</Typography>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Schedule View */}
      {viewMode === 'schedule' && (
        <Grid container spacing={2} sx={{ mb: 3 }}>
          {daysOfWeek.map(day => (
            <Grid item xs={12} sm={6} md={4} lg key={day}>
              <Card sx={{ ...cardStyle, height: '100%' }}>
                <CardContent sx={{ p: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.5, color: T.accentPurple, textTransform: 'uppercase', letterSpacing: 0.5, fontSize: '0.75rem' }}>
                    {day} <Chip label={groupedByDay[day].length} size="small" sx={{ ml: 0.5, height: 18, fontSize: '0.6rem', bgcolor: T.accentLight, color: T.accentPurple, fontWeight: 700 }} />
                  </Typography>
                  {groupedByDay[day].length === 0 ? (
                    <Typography variant="body2" sx={{ color: T.textMuted, fontStyle: 'italic', fontSize: '0.8rem' }}>No classes</Typography>
                  ) : (
                    groupedByDay[day]
                      .sort((a, b) => (a.schedule?.startTime || '').localeCompare(b.schedule?.startTime || ''))
                      .map(cls => (
                        <Box key={cls._id} sx={{
                          p: 1.5, mb: 1, borderRadius: '8px',
                          bgcolor: `${typeColors[cls.type] || T.accentPurple}12`,
                          borderLeft: `3px solid ${typeColors[cls.type] || T.accentPurple}`,
                          cursor: 'pointer', transition: 'all 0.2s',
                          '&:hover': { bgcolor: `${typeColors[cls.type] || T.accentPurple}22` },
                        }} onClick={() => openEdit(cls)}>
                          <Typography variant="body2" sx={{ fontWeight: 700, fontSize: '0.8rem', color: T.textMain }}>{cls.name}</Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.3 }}>
                            <AccessTime sx={{ fontSize: 12, color: T.textMuted }} />
                            <Typography variant="caption" sx={{ color: T.textSub }}>{cls.schedule?.startTime} – {cls.schedule?.endTime}</Typography>
                          </Box>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.3 }}>
                            <People sx={{ fontSize: 12, color: T.textMuted }} />
                            <Typography variant="caption" sx={{ color: T.textSub }}>Cap: {cls.schedule?.capacity}</Typography>
                          </Box>
                          {cls.trainer && (
                            <Typography variant="caption" sx={{ color: T.textMuted, display: 'block', mt: 0.3 }}>
                              {cls.trainer.firstName} {cls.trainer.lastName}
                            </Typography>
                          )}
                        </Box>
                      ))
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <Card sx={cardStyle}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  {['Class', 'Type', 'Schedule', 'Time', 'Capacity', 'Tier', 'Trainer', 'Actions'].map(h => (
                    <TableCell key={h} align={h === 'Actions' ? 'right' : 'left'}
                      sx={{ color: T.textSub, fontWeight: 600, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: 0.5, borderBottom: `1px solid ${T.border}`, py: 1.5 }}>
                      {h}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {classes.map(cls => (
                  <TableRow key={cls._id} sx={{ '&:hover': { bgcolor: T.hoverBg } }}>
                    <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: typeColors[cls.type] || T.accentPurple }} />
                        <Typography variant="body2" sx={{ fontWeight: 600, color: T.textMain, fontSize: '0.85rem' }}>{cls.name}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                      <Chip label={cls.type} size="small" sx={{ fontWeight: 700, fontSize: '0.65rem', height: 22, bgcolor: `${typeColors[cls.type] || T.accentPurple}15`, color: typeColors[cls.type] || T.accentPurple }} />
                    </TableCell>
                    <TableCell sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                      {(cls.schedule?.dayOfWeek || []).map(d => d.slice(0, 3)).join(', ')}
                    </TableCell>
                    <TableCell sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>{cls.schedule?.startTime} – {cls.schedule?.endTime}</TableCell>
                    <TableCell sx={{ color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem', fontWeight: 600 }}>{cls.schedule?.capacity}</TableCell>
                    <TableCell sx={{ borderBottom: `1px solid ${T.border}` }}>
                      <Chip label={cls.requiredTier} size="small" sx={{ textTransform: 'capitalize', fontSize: '0.65rem', height: 22, bgcolor: T.inputBg, color: T.textSub, border: `1px solid ${T.border}` }} />
                    </TableCell>
                    <TableCell sx={{ color: T.textSub, borderBottom: `1px solid ${T.border}`, fontSize: '0.85rem' }}>
                      {cls.trainer ? `${cls.trainer.firstName} ${cls.trainer.lastName}` : '—'}
                    </TableCell>
                    <TableCell align="right" sx={{ borderBottom: `1px solid ${T.border}` }}>
                      <IconButton size="small" onClick={() => openEdit(cls)} sx={{ color: T.textSub, '&:hover': { color: T.accentPurple } }}>
                        <Edit fontSize="small" />
                      </IconButton>
                      <IconButton size="small" onClick={() => handleDelete(cls._id)} sx={{ color: T.textSub, '&:hover': { color: T.error } }}>
                        <Delete fontSize="small" />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth
        PaperProps={{ sx: { bgcolor: T.cardBg, border: `1px solid ${T.border}`, borderRadius: '12px' } }}>
        <DialogTitle sx={{ fontWeight: 700, color: T.textMain, borderBottom: `1px solid ${T.border}`, fontSize: '1.1rem', pb: 2 }}>
          {editId ? 'Edit Class' : 'Create New Class'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Grid container spacing={2} sx={{ mt: 0.5 }}>
            <Grid item xs={8}>
              <TextField fullWidth label="Class Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required sx={darkInputStyle} />
            </Grid>
            <Grid item xs={4}>
              <TextField select fullWidth label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {classTypes.map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <Typography variant="body2" sx={{ color: T.textSub, mb: 1, fontSize: '0.85rem' }}>Schedule Days</Typography>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                {daysOfWeek.map(day => (
                  <Chip key={day} label={day.slice(0, 3)} clickable onClick={() => toggleDay(day)}
                    sx={{ fontWeight: 600, bgcolor: form.dayOfWeek.includes(day) ? T.accentPurple : 'transparent',
                      color: form.dayOfWeek.includes(day) ? '#fff' : T.textSub,
                      border: `1px solid ${form.dayOfWeek.includes(day) ? T.accentPurple : T.border}`,
                      '&:hover': { bgcolor: form.dayOfWeek.includes(day) ? '#4f46e5' : T.hoverBg } }} />
                ))}
              </Box>
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="Start Time" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} InputLabelProps={{ shrink: true }} sx={darkInputStyle} />
            </Grid>
            <Grid item xs={6}>
              <TextField fullWidth label="End Time" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} InputLabelProps={{ shrink: true }} sx={darkInputStyle} />
            </Grid>
            <Grid item xs={4}>
              <TextField fullWidth label="Capacity" type="number" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} sx={darkInputStyle} />
            </Grid>
            <Grid item xs={4}>
              <TextField fullWidth label="Waitlist Size" type="number" value={form.waitlistCapacity} onChange={(e) => setForm({ ...form, waitlistCapacity: e.target.value })} sx={darkInputStyle} />
            </Grid>
            <Grid item xs={4}>
              <TextField select fullWidth label="Min Tier" value={form.requiredTier} onChange={(e) => setForm({ ...form, requiredTier: e.target.value })} sx={darkInputStyle} SelectProps={{ MenuProps: darkMenuProps }}>
                {['basic', 'standard', 'premium', 'vip'].map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={2} label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} sx={darkInputStyle} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, borderTop: `1px solid ${T.border}`, pt: 2 }}>
          <Button onClick={() => setDialog(false)} sx={{ color: T.textSub, textTransform: 'none', fontWeight: 600 }}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={!form.name || form.dayOfWeek.length === 0}
            sx={{ bgcolor: T.accentPurple, textTransform: 'none', fontWeight: 600, borderRadius: '8px', boxShadow: 'none', '&:hover': { bgcolor: '#4f46e5' }, '&.Mui-disabled': { bgcolor: T.border, color: T.textMuted } }}>
            {editId ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
