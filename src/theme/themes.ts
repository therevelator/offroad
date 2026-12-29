export type ThemeId =
  | 'tacticalDark'
  | 'bajaDaylight'
  | 'forestTopo'
  | 'nightVision';

export interface AppTheme {
  id: ThemeId;
  name: string;
  isDark: boolean;
  colors: {
    background: string;
    glass: string;
    surface: string;
    border: string;
    primary: string;
    secondary: string;
    textPrimary: string;
    textSecondary: string;
    danger: string;
  };
}

export const THEMES: Record<ThemeId, AppTheme> = {
  tacticalDark: {
    id: 'tacticalDark',
    name: 'Tactical Dark',
    isDark: true,
    colors: {
      background: '#0B0F14',
      glass: 'rgba(17, 24, 34, 0.78)',
      surface: '#141B24',
      border: '#263241',
      primary: '#FF6B2C',
      secondary: '#38BDF8',
      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      danger: '#EF4444',
    },
  },
  bajaDaylight: {
    id: 'bajaDaylight',
    name: 'Baja Daylight',
    isDark: false,
    colors: {
      background: '#F4F6F8',
      glass: 'rgba(255, 255, 255, 0.88)',
      surface: '#E2E8F0',
      border: '#CBD5E1',
      primary: '#D9480F',
      secondary: '#0F766E',
      textPrimary: '#0F172A',
      textSecondary: '#475569',
      danger: '#DC2626',
    },
  },
  forestTopo: {
    id: 'forestTopo',
    name: 'Forest Topo',
    isDark: true,
    colors: {
      background: '#111612',
      glass: 'rgba(20, 28, 22, 0.82)',
      surface: '#1A241C',
      border: '#2E3E31',
      primary: '#A3E635',
      secondary: '#F59E0B',
      textPrimary: '#ECFDF5',
      textSecondary: '#9CA3AF',
      danger: '#F87171',
    },
  },
  nightVision: {
    id: 'nightVision',
    name: 'Night Vision',
    isDark: true,
    colors: {
      background: '#050505',
      glass: 'rgba(18, 6, 6, 0.85)',
      surface: '#120606',
      border: '#3B1010',
      primary: '#FF2A2A',
      secondary: '#B91C1C',
      textPrimary: '#FCA5A5',
      textSecondary: '#991B1B',
      danger: '#FF2A2A',
    },
  },
};
