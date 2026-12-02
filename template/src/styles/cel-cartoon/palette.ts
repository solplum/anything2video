export const CEL_COLORS = {
  paper: '#fff6d9',
  ink: '#211d30',
  coral: '#ff766e',
  coralShade: '#ca435e',
  teal: '#60dfbb',
  tealShade: '#209f91',
  blue: '#81adff',
  blueShade: '#4e6cce',
  yellow: '#ffdd65',
  yellowShade: '#e9a33c',
} as const;

export const CEL_PAINT = {
  coral: {fill: CEL_COLORS.coral, shade: CEL_COLORS.coralShade},
  teal: {fill: CEL_COLORS.teal, shade: CEL_COLORS.tealShade},
  blue: {fill: CEL_COLORS.blue, shade: CEL_COLORS.blueShade},
  yellow: {fill: CEL_COLORS.yellow, shade: CEL_COLORS.yellowShade},
} as const;

export type CelTone = keyof typeof CEL_PAINT;
