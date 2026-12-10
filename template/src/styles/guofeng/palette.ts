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
  cinnabarDeep: '#961e15',
  mineralBlue: '#3d5960',
  celadon: '#5a7a74',
  indigoWash: '#2d444e',
  goldOchre: '#b88a3c',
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
