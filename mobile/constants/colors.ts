export const Colors = {
  // Azul — ações principais, navegação e estrutura
  primary: '#004AC6',
  primaryDark: '#003694',
  primaryLight: '#3B82F6',
  primarySoft: '#E8F0FE',
  primarySurface: '#F0F4FF',

  // Amarelo / Ouro — exclusivamente pontos, recompensas e conquistas
  gold: '#F59E0B',
  goldDark: '#B45309',
  goldDeep: '#92400E',
  goldLight: '#FBBF24',
  goldSoft: '#FEF3C7',
  goldBorder: '#FDE68A',
  onGold: '#451A03',

  // Superfícies e neutros
  background: '#F7F9FC',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  border: '#D8E0EE',
  borderSubtle: '#E8EEF7',
  textDark: '#141B2B',
  textSecondary: '#4B5568',
  textGray: '#6B7280',
  textMuted: '#94A3B8',
  onPrimary: '#FFFFFF',
  overlay: 'rgba(20, 27, 43, 0.45)',

  // Semânticas harmonizadas com azul e amarelo
  success: '#15803D',
  successSoft: '#DCFCE7',
  successBorder: '#BBF7D0',

  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  dangerBorder: '#FECACA',

  warning: '#D97706',
  warningSoft: '#FEF3C7',
  warningBorder: '#FDE68A',

  info: '#0369A1',
  infoSoft: '#E0F2FE',
  infoBorder: '#BAE6FD',
} as const;

export type ColorToken = keyof typeof Colors;
