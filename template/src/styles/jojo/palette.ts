export const MANGA_PALETTES = {
  clash: {field: '#4c1d95', light: '#faf0d5', accent: '#facc15', counter: '#ec4899', ink: '#0c0a14'},
  vendetta: {field: '#8f163f', light: '#fff2de', accent: '#facc15', counter: '#35ead1', ink: '#0c0a14'},
  electric: {field: '#173d82', light: '#ebfbfb', accent: '#72efa1', counter: '#ec4899', ink: '#0c0a14'},
} as const;

export type MangaPaletteName = keyof typeof MANGA_PALETTES;

export const SCREENTONE = 'radial-gradient(circle at center, currentColor 0 1.6px, transparent 1.85px)';
