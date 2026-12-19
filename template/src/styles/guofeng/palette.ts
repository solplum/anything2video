export const GUOFENG_COLORS = {
  paper: '#efe6d3',
  paperWarm: '#f5efdf',
  paperShadow: '#d9caac',
  inkDense: '#191916',
  inkHeavy: '#343630',
  inkMid: '#555a50',
  inkLight: '#858b7d',
  inkPale: '#babcae',
  vermilion: '#ab3025',
  cinnabarDeep: '#81271f',
  mineralBlue: '#435f62',
  celadon: '#698178',
  indigoWash: '#2d444e',
  goldOchre: '#aa8247',
  goldBright: '#d9b263',
  ruleLine: '#c8bc9e',
  brocade: '#d8cbb4',
  silkBorder: '#dfd3bc',
  silkTrim: '#a88c5e',
  woodRoller: '#593c24',
  woodDark: '#382413',
} as const;

export type InkToneKey = 'dense' | 'heavy' | 'mid' | 'light' | 'vermilion' | 'mineral' | 'gold' | 'celadon';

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
    case 'gold':
      return GUOFENG_COLORS.goldOchre;
    case 'celadon':
      return GUOFENG_COLORS.celadon;
    default:
      return tone;
  }
}
