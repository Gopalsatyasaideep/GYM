import { createTheme } from '@mui/material/styles';

export const colors = {
  // Base backgrounds — deep black
  bgPrimary: '#0B0A0F',
  bgSecondary: '#111113',
  bgElevated: '#1a1a1d',
  bgCard: '#141416',
  bgHover: '#1f1f22',
  bgInput: '#111113',

  // Yellow / Gold palette
  yellowPrimary: '#FFC107',   // Amber Gold — primary actions
  yellowDeep: '#FF8F00',      // Deep Amber — gradients
  yellowLight: '#FFD54F',     // Soft Gold — highlights
  yellowElectric: '#FFAB00',  // Electric Amber — accents
  yellowMuted: '#FFE082',     // Muted Gold
  yellowDark: '#C79100',      // Dark Gold — pressed states

  // Text
  textPrimary: '#E0E0E0',
  textSecondary: '#9e9eb8',
  textMuted: '#6b6b80',

  // Semantic
  success: '#00d68f',
  error: '#ff4757',
  warning: '#ffa502',
  info: '#FFC107',

  // Borders
  border: '#2a2a2d',
  borderLight: '#333336',
};

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: colors.yellowPrimary,
      light: colors.yellowLight,
      dark: colors.yellowDeep,
    },
    secondary: {
      main: colors.yellowElectric,
    },
    background: {
      default: colors.bgPrimary,
      paper: colors.bgElevated,
    },
    text: {
      primary: colors.textPrimary,
      secondary: colors.textSecondary,
    },
    error: { main: colors.error },
    success: { main: colors.success },
    warning: { main: colors.warning },
    info: { main: colors.info },
    divider: colors.border,
  },
  typography: {
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontWeight: 800, letterSpacing: '-0.02em' },
    h2: { fontWeight: 700, letterSpacing: '-0.01em' },
    h3: { fontWeight: 700 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    subtitle1: { fontWeight: 500, color: colors.textSecondary },
    body1: { color: colors.textPrimary },
    body2: { color: colors.textSecondary },
  },
  shape: { borderRadius: 12 },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: colors.bgPrimary,
          color: colors.textPrimary,
          scrollbarWidth: 'thin',
          scrollbarColor: `${colors.yellowPrimary}40 ${colors.bgElevated}`,
          '&::-webkit-scrollbar': { width: 8 },
          '&::-webkit-scrollbar-track': { background: colors.bgElevated },
          '&::-webkit-scrollbar-thumb': {
            background: `${colors.yellowPrimary}60`,
            borderRadius: 4,
          },
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          borderRadius: 10,
          padding: '10px 24px',
          transition: 'all 0.2s ease',
        },
        contained: {
          background: `linear-gradient(135deg, ${colors.yellowPrimary}, ${colors.yellowDeep})`,
          color: '#000',
          boxShadow: `0 4px 15px ${colors.yellowPrimary}40`,
          '&:hover': {
            background: `linear-gradient(135deg, ${colors.yellowElectric}, ${colors.yellowPrimary})`,
            boxShadow: `0 6px 20px ${colors.yellowPrimary}60`,
            transform: 'translateY(-1px)',
          },
        },
        outlined: {
          borderColor: colors.yellowPrimary,
          color: colors.yellowPrimary,
          '&:hover': {
            borderColor: colors.yellowElectric,
            backgroundColor: `${colors.yellowPrimary}10`,
          },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          background: colors.bgCard,
          border: `1px solid ${colors.border}`,
          borderRadius: 16,
          backdropFilter: 'blur(20px)',
          transition: 'all 0.3s ease',
          '&:hover': {
            borderColor: `${colors.yellowPrimary}40`,
            boxShadow: `0 8px 32px ${colors.yellowPrimary}15`,
          },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          backgroundColor: colors.bgElevated,
          border: `1px solid ${colors.border}`,
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            backgroundColor: colors.bgInput,
            borderRadius: 10,
            '& fieldset': { borderColor: colors.border },
            '&:hover fieldset': { borderColor: colors.yellowPrimary },
            '&.Mui-focused fieldset': { borderColor: colors.yellowPrimary },
          },
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: colors.border,
        },
        head: {
          fontWeight: 600,
          backgroundColor: colors.bgSecondary,
          color: colors.textSecondary,
          textTransform: 'uppercase',
          fontSize: '0.75rem',
          letterSpacing: '0.05em',
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: `${colors.yellowPrimary}08` },
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 500, borderRadius: 8 },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: colors.bgCard,
          border: `1px solid ${colors.border}`,
          borderRadius: 16,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: colors.bgSecondary,
          borderRight: `1px solid ${colors.border}`,
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          backgroundColor: colors.bgPrimary,
          borderBottom: `1px solid ${colors.border}`,
          boxShadow: 'none',
        },
      },
    },
    MuiAvatar: {
      styleOverrides: {
        root: {
          backgroundColor: colors.yellowPrimary,
          color: '#000',
        },
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: {
          backgroundColor: `${colors.yellowPrimary}20`,
          borderRadius: 4,
        },
        bar: {
          background: `linear-gradient(90deg, ${colors.yellowPrimary}, ${colors.yellowDeep})`,
          borderRadius: 4,
        },
      },
    },
  },
});
