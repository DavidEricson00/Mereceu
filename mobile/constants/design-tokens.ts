import type { TextStyle } from 'react-native';

import { Colors } from '@/constants/colors';

export const FontFamily = {
  displayRegular: 'Fredoka_400Regular',
  displayMedium: 'Fredoka_500Medium',
  displaySemiBold: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  bodyRegular: 'Nunito_400Regular',
  bodyMedium: 'Nunito_500Medium',
  bodySemiBold: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_700Bold',
  bodyExtraBold: 'Nunito_800ExtraBold',
} as const;

export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
} as const;

export const Shadows = {
  none: 'none',
  card: '0 2px 8px rgba(20, 27, 43, 0.05)',
  raised: '0 6px 18px rgba(0, 74, 198, 0.10)',
  gold: '0 6px 16px rgba(245, 158, 11, 0.18)',
  overlay: '0 10px 28px rgba(20, 27, 43, 0.18)',
} as const;

export const Motion = {
  press: 120,
  fast: 150,
  base: 240,
  slow: 360,
  celebration: 1600,
} as const;

export const IconSize = {
  xs: 16,
  sm: 18,
  md: 22,
  lg: 28,
  xl: 36,
} as const;

export const TouchTarget = {
  min: 48,
  childPrimary: 56,
} as const;

export const Typography = {
  display: {
    fontFamily: FontFamily.displayBold,
    fontSize: 30,
    lineHeight: 36,
    color: Colors.textDark,
  },
  title: {
    fontFamily: FontFamily.displaySemiBold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.textDark,
  },
  subtitle: {
    fontFamily: FontFamily.displayMedium,
    fontSize: 19,
    lineHeight: 25,
    color: Colors.textDark,
  },
  headline: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 17,
    lineHeight: 23,
    color: Colors.textDark,
  },
  body: {
    fontFamily: FontFamily.bodyRegular,
    fontSize: 16,
    lineHeight: 23,
    color: Colors.textDark,
  },
  bodySemiBold: {
    fontFamily: FontFamily.bodySemiBold,
    fontSize: 16,
    lineHeight: 23,
    color: Colors.textDark,
  },
  bodyBold: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 16,
    lineHeight: 23,
    color: Colors.textDark,
  },
  label: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 14,
    lineHeight: 20,
    color: Colors.textSecondary,
  },
  caption: {
    fontFamily: FontFamily.bodyMedium,
    fontSize: 13,
    lineHeight: 18,
    color: Colors.textGray,
  },
  button: {
    fontFamily: FontFamily.bodyBold,
    fontSize: 16,
    lineHeight: 22,
    color: Colors.onPrimary,
  },
  pointsLarge: {
    fontFamily: FontFamily.displayBold,
    fontSize: 36,
    lineHeight: 42,
    fontVariant: ['tabular-nums'],
    color: Colors.goldDeep,
  },
  pointsMedium: {
    fontFamily: FontFamily.displayBold,
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
    color: Colors.goldDeep,
  },
  pointsSmall: {
    fontFamily: FontFamily.displaySemiBold,
    fontSize: 15,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
    color: Colors.goldDeep,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof Typography;
