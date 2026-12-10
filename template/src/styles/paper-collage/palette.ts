import {pillTextColor} from '../../core/Subtitles';

export const COLLAGE_COLORS = {
  desk: '#d6c6ac',
  cuttingMat: '#cbb99c',
  kraft: '#c4a478',
  kraftDeep: '#9f8056',
  cream: '#f7f1e3',
  paperPulp: '#fcf8ee',
  newsprint: '#e9dec8',
  espresso: '#261f1a',
  charcoal: '#4d433b',
  terracotta: '#d65745',
  terracottaDeep: '#b44132',
  prussian: '#2f5d8c',
  iceBlue: '#6492b8',
  ochre: '#e2a63b',
  sage: '#537c62',
  copper: '#c66d42',
  brass: '#cfa74e',
  brassDark: '#876724',
  tape: 'rgba(246, 232, 184, 0.78)',
  tapeEdge: 'rgba(205, 185, 132, 0.72)',
  subBand: '#261f1a',
} as const;

export type PaperToneKey = 'cream' | 'newsprint' | 'kraft' | 'kraftDeep' | 'terracotta' | 'prussian' | 'iceBlue' | 'ochre' | 'sage' | 'copper' | 'espresso';

export function resolvePaperColor(tone?: PaperToneKey | string): string {
  switch (tone) {
    case 'newsprint':
      return COLLAGE_COLORS.newsprint;
    case 'kraft':
      return COLLAGE_COLORS.kraft;
    case 'kraftDeep':
      return COLLAGE_COLORS.kraftDeep;
    case 'terracotta':
      return COLLAGE_COLORS.terracotta;
    case 'prussian':
      return COLLAGE_COLORS.prussian;
    case 'iceBlue':
      return COLLAGE_COLORS.iceBlue;
    case 'ochre':
      return COLLAGE_COLORS.ochre;
    case 'sage':
      return COLLAGE_COLORS.sage;
    case 'copper':
      return COLLAGE_COLORS.copper;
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
    case COLLAGE_COLORS.kraft:
    case COLLAGE_COLORS.ochre:
      return COLLAGE_COLORS.espresso;
    default:
      return pillTextColor(background);
  }
}
