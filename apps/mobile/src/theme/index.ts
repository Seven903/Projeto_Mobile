import { Dimensions } from 'react-native'

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window')

// ─── Colors ────────────────────────────────────────────────

export const Colors = {
  // Brand
  brand: '#00D4AA',
  brandDim: 'rgba(0,212,170,0.12)',
  brandGlow: 'rgba(0,212,170,0.25)',
  brand300: '#00FFD0',
  brand500: '#00A886',

  // Surfaces
  surfaceBase: '#0A0A0F',
  surfaceElevated: '#0F0F18',
  surfaceCard: '#141420',
  surfaceCardHover: '#1A1A2A',
  surfacePanel: 'rgba(255,255,255,0.03)',
  surfaceBorder: 'rgba(255,255,255,0.07)',
  surfaceBorderHover: 'rgba(255,255,255,0.15)',

  // Text
  textPrimary: '#F0EFE8',
  textSecondary: '#8A8880',
  textTertiary: '#555450',

  // Semantic
  danger: '#FF6B6B',
  dangerDim: 'rgba(255,107,107,0.12)',
  warning: '#FFB84D',
  warningDim: 'rgba(255,184,77,0.12)',
  info: '#4DA9FF',
  infoDim: 'rgba(77,169,255,0.12)',
  success: '#00D4AA',

  // AQI
  aqiGood: '#00D4AA',
  aqiModerate: '#FFB84D',
  aqiSensitive: '#FF8C42',
  aqiUnhealthy: '#FF6B6B',
  aqiVeryUnhealthy: '#B56BFF',
  aqiHazardous: '#A02020',

  // Transparent
  transparent: 'transparent',
  overlay: 'rgba(0,0,0,0.6)',
} as const

// ─── Severity colors ───────────────────────────────────────

export const SeverityColors = {
  critical: Colors.danger,
  high: '#FF8C42',
  medium: Colors.warning,
  low: Colors.info,
  info: Colors.textSecondary,
} as const

// ─── Typography ────────────────────────────────────────────

export const Typography = {
  // Font families (system fonts — safe for Expo Go)
  fontRegular: 'System',
  fontMedium: 'System',
  fontSemibold: 'System',
  fontBold: 'System',
  fontMono: 'Courier',

  // Font sizes
  size2xs: 10,
  sizeXs: 11,
  sizeSm: 12,
  sizeBase: 13,
  sizeMd: 14,
  sizeLg: 16,
  sizeXl: 18,
  size2xl: 20,
  size3xl: 24,
  size4xl: 28,
  size5xl: 32,

  // Line heights
  lineHeight2xs: 14,
  lineHeightXs: 16,
  lineHeightSm: 18,
  lineHeightBase: 20,
  lineHeightMd: 22,
  lineHeightLg: 24,
  lineHeightXl: 28,
  lineHeight2xl: 30,
  lineHeight3xl: 36,
} as const

// ─── Spacing ───────────────────────────────────────────────

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
} as const

// ─── Border radius ─────────────────────────────────────────

export const Radius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 10,
  xl: 12,
  '2xl': 16,
  full: 9999,
} as const

// ─── Shadows (Android elevation + iOS shadow) ──────────────

export const Shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  glow: {
    shadowColor: Colors.brand,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
} as const

// ─── Layout ────────────────────────────────────────────────

export const Layout = {
  screenWidth: SCREEN_WIDTH,
  screenHeight: SCREEN_HEIGHT,
  tabBarHeight: 60,
  headerHeight: 56,
  cardPadding: 16,
} as const
