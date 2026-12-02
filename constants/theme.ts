/**
 * WashLink Design System Contract
 * Direction: Crisp Laundry Ticket & Addis Daylight
 */

export const Colors = {
  canvas: '#F5F6F4',
  surface: '#FFFFFF',
  surfaceSubtle: '#EFF1EE',
  ink: '#111815',
  muted: '#5A6560',
  subtle: '#8A948F',
  border: '#E2E6E1',
  borderStrong: '#CBD2CC',

  brand: '#0B6E4F',
  brandPressed: '#08543C',
  brandTint: '#E8F3EE',
  brandBorder: '#B7DCCB',

  amber: '#B45309',
  amberTint: '#FEF3C7',
  sky: '#0369A1',
  skyTint: '#E0F2FE',
  danger: '#DC2626',
  dangerTint: '#FEE2E2',
  dangerBorder: '#FECACA',

  white: '#FFFFFF',
} as const;

export const Gradients = {
  brandHero: ['#064E3B', '#0B6E4F', '#10B981'] as const,
  brandHeader: ['#08543C', '#0B6E4F', '#10B981'] as const,
} as const;

export const Fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semiBold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const TabularNums = {
  fontVariant: ['tabular-nums'] as ('tabular-nums')[],
};
