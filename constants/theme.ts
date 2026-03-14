export const Colors = {
  light: {
    bgPrimary: '#FFFFFF',
    bgSecondary: '#F5F7FA',
    bgTertiary: '#E8ECF1',
    textPrimary: '#0F172A',
    textSecondary: '#64748B',
    border: '#E2E8F0',
    accentBlue: '#0066FF',
    accentGreen: '#16A34A',
    accentAmber: '#D97706',
    accentOrange: '#EA580C',
    accentRed: '#DC2626',
    accentPurple: '#7C3AED',
    surfaceGlass: 'rgba(255,255,255,0.72)',
    tabBar: '#FFFFFF',
    card: '#FFFFFF',
    shadow: 'rgba(0,0,0,0.08)',
  },
  dark: {
    bgPrimary: '#0A0E1A',
    bgSecondary: '#111827',
    bgTertiary: '#1E293B',
    textPrimary: '#F1F5F9',
    textSecondary: '#94A3B8',
    border: '#1E293B',
    accentBlue: '#3B82F6',
    accentGreen: '#22C55E',
    accentAmber: '#F59E0B',
    accentOrange: '#F97316',
    accentRed: '#EF4444',
    accentPurple: '#A78BFA',
    surfaceGlass: 'rgba(17,24,39,0.72)',
    tabBar: '#111827',
    card: '#111827',
    shadow: 'rgba(0,0,0,0.3)',
  },
} as const;

export const Typography = {
  display: { fontSize: 34, fontWeight: '700' as const, lineHeight: 41 },
  title1: { fontSize: 28, fontWeight: '700' as const, lineHeight: 34 },
  title2: { fontSize: 22, fontWeight: '600' as const, lineHeight: 28 },
  headline: { fontSize: 17, fontWeight: '600' as const, lineHeight: 22 },
  body: { fontSize: 17, fontWeight: '400' as const, lineHeight: 22 },
  callout: { fontSize: 16, fontWeight: '400' as const, lineHeight: 21 },
  subheadline: { fontSize: 15, fontWeight: '400' as const, lineHeight: 20 },
  footnote: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  caption: { fontSize: 12, fontWeight: '400' as const, lineHeight: 16 },
  mono: { fontSize: 15, fontWeight: '500' as const, fontFamily: 'Courier New', lineHeight: 20 },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  screen: 16,
  card: 16,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
  card: 16,
  button: 12,
} as const;

export const Shadows = {
  light: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
      elevation: 4,
    },
  },
  dark: {
    small: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 3,
      elevation: 2,
    },
    medium: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
      elevation: 4,
    },
  },
} as const;

export const AnimationConfig = {
  screenTransition: { duration: 350, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  cardExpand: { duration: 300, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  statusChange: { duration: 500 },
  tabSwitch: { duration: 250 },
  progressBar: { duration: 1000 },
} as const;
