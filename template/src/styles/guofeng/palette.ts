export const GUOFENG_COLORS = {
  paper: '#f2ead9',
  paperWarm: '#ece0c7',
  paperShadow: '#ded1b4',
  inkDense: '#171614',
  inkHeavy: '#36332d',
  inkMid: '#6e685c',
  inkLight: '#a79f8e',
  inkPale: '#cfc7b6',
  vermilion: '#b8291e',
  mineralBlue: '#3d5960',
  ruleLine: '#c8bc9e',
  brocade: '#d8cbb4',
  woodRoller: '#593c24',
  woodDark: '#382413',
} as const;

export type InkToneKey = 'dense' | 'heavy' | 'mid' | 'light' | 'vermilion' | 'mineral';

export function resolveInkColor(tone: InkToneKey | string): string {
  switch (tone) {
    case 'dense':
      return GUOFENG_COLORS.inkDense;
    case 'heavy':
      return GUOFENG_COLORS.inkHeavy;
    case 'mid':
      return GUOFENG_COLORS.inkMid;
    case 'light':
      return GUOFENG_COLORS.inkLight;
    case 'vermilion':
      return GUOFENG_COLORS.vermilion;
    case 'mineral':
      return GUOFENG_COLORS.mineralBlue;
    default:
      return tone;
  }
}
