export const FLAT_COLORS = {
  ivory: '#f7f4ec',
  creamAlt: '#ede7d7',
  ink: '#162032',
  muted: '#5b677d',
  coral: '#ef5350',
  cobalt: '#2563eb',
  mustard: '#f59e0b',
  mint: '#10b981',
  subBand: '#162032',
} as const;

export type FlatToneKey = 'ink' | 'coral' | 'cobalt' | 'mustard' | 'mint' | 'muted' | 'ivory';

export function resolveFlatColor(tone?: FlatToneKey | string): string {
  switch (tone) {
    case 'coral':
      return FLAT_COLORS.coral;
    case 'cobalt':
      return FLAT_COLORS.cobalt;
    case 'mustard':
      return FLAT_COLORS.mustard;
    case 'mint':
      return FLAT_COLORS.mint;
    case 'muted':
      return FLAT_COLORS.muted;
    case 'ivory':
      return FLAT_COLORS.ivory;
    case 'ink':
    case undefined:
      return FLAT_COLORS.ink;
    default:
      return tone;
  }
}
