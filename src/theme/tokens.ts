export const colors = {
  bg: '#0b1015',
  bgElevated: '#10161d',
  panel: '#17202a',
  panelAlt: '#1d2733',
  border: '#2a3643',
  text: '#f2f4f7',
  textMuted: '#99a7b8',
  accent: '#ff7a45',
  accentSoft: '#3a261d',
  success: '#43d28f',
  warning: '#f3be4b',
  danger: '#ff6666',
  info: '#59b7ff',
} as const;

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
  xxl: 36,
} as const;

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
} as const;

export const fonts = {
  display: 'BebasNeue_400Regular',
  body: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  bold: 'SpaceGrotesk_700Bold',
} as const;

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.18,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 10 },
  elevation: 4,
};
