import {pillTextColor} from '../../core/Subtitles';

export const COLLAGE_COLORS = {
  desk: '#dfd2bc',
  cuttingMat: '#cbb99c',
  cream: '#f7f1e3',
  newsprint: '#e9dec8',
  espresso: '#261f1a',
  charcoal: '#4d433b',
  terracotta: '#d65745',
  prussian: '#2f5d8c',
  ochre: '#e2a63b',
  sage: '#537c62',
  tape: 'rgba(246, 232, 184, 0.78)',
  tapeEdge: 'rgba(205, 185, 132, 0.72)',
  subBand: '#261f1a',
} as const;

export type PaperToneKey = 'cream' | 'newsprint' | 'terracotta' | 'prussian' | 'ochre' | 'sage' | 'espresso';

export function resolvePaperColor(tone?: PaperToneKey | string): string {
  switch (tone) {
    case 'newsprint':
      return COLLAGE_COLORS.newsprint;
    case 'terracotta':
      return COLLAGE_COLORS.terracotta;
    case 'prussian':
      return COLLAGE_COLORS.prussian;
    case 'ochre':
      return COLLAGE_COLORS.ochre;
    case 'sage':
      return COLLAGE_COLORS.sage;
    case 'espresso':
      return COLLAGE_COLORS.espresso;
    case 'cream':
    case undefined:
      return COLLAGE_COLORS.cream;
    default:
      return tone;
  }
}

export function paperForeground(background: string): string {
  switch (background.toLowerCase()) {
    case COLLAGE_COLORS.espresso:
    case COLLAGE_COLORS.terracotta:
    case COLLAGE_COLORS.prussian:
    case COLLAGE_COLORS.sage:
      return COLLAGE_COLORS.cream;
    case COLLAGE_COLORS.cream:
    case COLLAGE_COLORS.newsprint:
    case COLLAGE_COLORS.ochre:
      return COLLAGE_COLORS.espresso;
    default:
      return pillTextColor(background);
  }
}
