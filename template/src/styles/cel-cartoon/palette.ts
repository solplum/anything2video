export const CEL_COLORS = {
  paper: '#fbf2d8',
  paperWarm: '#f3e5c0',
  backdropSky: '#e8eff4',
  backdropGround: '#e6d8b5',
  ink: '#211d30',
  coral: '#ff766e',
  coralShade: '#ca435e',
  teal: '#56d8b4',
  tealShade: '#1d9789',
  blue: '#75a5ff',
  blueShade: '#4463c8',
  yellow: '#ffdc62',
  yellowShade: '#e59a32',
  pencilBlue: '#4f86c6',
  pegMetal: '#d7dce4',
  pegShade: '#9aa3b2',
  subtitleBand: '#f5e8ca',
} as const;

export const CEL_PAINT = {
  coral: {fill: CEL_COLORS.coral, shade: CEL_COLORS.coralShade},
  teal: {fill: CEL_COLORS.teal, shade: CEL_COLORS.tealShade},
  blue: {fill: CEL_COLORS.blue, shade: CEL_COLORS.blueShade},
  yellow: {fill: CEL_COLORS.yellow, shade: CEL_COLORS.yellowShade},
} as const;

export type CelTone = keyof typeof CEL_PAINT;
