import {clamp01} from '../../core/time';

export type MineralThemeId = 'storm' | 'jade' | 'forge' | 'dusk';

export interface MineralPalette {
  readonly skyTop: string;
  readonly skyMid: string;
  readonly skyBase: string;
  readonly cloudDark: string;
  readonly cloudLight: string;
  readonly cloudRim: string;
  readonly ridgeColors: readonly [string, string, string, string];
  readonly sunGlow: string;
  readonly sunCore: string;
  readonly waterTint: string;
  readonly waterDeep: string;
  readonly accent: string;
  readonly gold: string;
}

export const MINERAL_TOKENS = {
  indigo: '#071320',
  slate: '#101D2B',
  deepTeal: '#0B3F56',
  mineralJade: '#158893',
  celadon: '#AFFBF2',
  cinnabar: '#F2401D',
  vermilion: '#D64424',
  amber: '#FFA34D',
  gold: '#EBB969',
  pearl: '#FFF0CE',
  warmWhite: '#FFF9E2',
} as const;

export const MINERAL_THEMES: Record<MineralThemeId, MineralPalette> = {
  storm: {
    skyTop: '#071520',
    skyMid: '#183C49',
    skyBase: '#3E6568',
    cloudDark: '#0C212D',
    cloudLight: '#496E6F',
    cloudRim: '#E45224',
    ridgeColors: ['#4D6F6E', '#2A4E55', '#15333E', '#0A1E29'],
    sunGlow: '#FFD992',
    sunCore: '#FFF2CB',
    waterTint: '#15717E',
    waterDeep: '#051926',
    accent: '#F2401D',
    gold: '#EBB969',
  },
  jade: {
    skyTop: '#244A58',
    skyMid: '#79A29C',
    skyBase: '#F2D09F',
    cloudDark: '#2E595E',
    cloudLight: '#9AC0B2',
    cloudRim: '#FFB870',
    ridgeColors: ['#A5B49E', '#679792', '#30696B', '#103B46'],
    sunGlow: '#FFE29A',
    sunCore: '#FFF8DF',
    waterTint: '#1C7E87',
    waterDeep: '#072231',
    accent: '#F2401D',
    gold: '#EBB969',
  },
  forge: {
    skyTop: '#141019',
    skyMid: '#3B2324',
    skyBase: '#8A3B23',
    cloudDark: '#1A131C',
    cloudLight: '#5D352B',
    cloudRim: '#FF7D2E',
    ridgeColors: ['#693F34', '#462624', '#29171B', '#140C13'],
    sunGlow: '#FF9838',
    sunCore: '#FFE79E',
    waterTint: '#1F3A47',
    waterDeep: '#08121B',
    accent: '#FF541C',
    gold: '#FFD37A',
  },
  dusk: {
    skyTop: '#1B243D',
    skyMid: '#584457',
    skyBase: '#DB7347',
    cloudDark: '#272940',
    cloudLight: '#8B5956',
    cloudRim: '#FF9A4D',
    ridgeColors: ['#6C5F6E', '#464559', '#252E43', '#0D1B2D'],
    sunGlow: '#FFAA56',
    sunCore: '#FFE8A3',
    waterTint: '#1E4660',
    waterDeep: '#071426',
    accent: '#F5532D',
    gold: '#FFD889',
  },
};

export function hexToRgb(hex: string): readonly [number, number, number] {
  const clean = hex.startsWith('#') ? hex.slice(1) : hex;
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const u = clamp01(t);
  const [r0, g0, b0] = hexToRgb(hexA);
  const [r1, g1, b1] = hexToRgb(hexB);
  const r = Math.round(r0 + (r1 - r0) * u);
  const g = Math.round(g0 + (g1 - g0) * u);
  const b = Math.round(b0 + (b1 - b0) * u);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function hexRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${clamp01(alpha).toFixed(3)})`;
}

/** Smoothly interpolate between two mineral palettes (e.g. jade -> dusk sunset transition). */
export function mixPalettes(a: MineralPalette, b: MineralPalette, t: number): MineralPalette {
  const u = clamp01(t);
  if (u <= 0.001) return a;
  if (u >= 0.999) return b;
  return {
    skyTop: mixHex(a.skyTop, b.skyTop, u),
    skyMid: mixHex(a.skyMid, b.skyMid, u),
    skyBase: mixHex(a.skyBase, b.skyBase, u),
    cloudDark: mixHex(a.cloudDark, b.cloudDark, u),
    cloudLight: mixHex(a.cloudLight, b.cloudLight, u),
    cloudRim: mixHex(a.cloudRim, b.cloudRim, u),
    ridgeColors: [
      mixHex(a.ridgeColors[0], b.ridgeColors[0], u),
      mixHex(a.ridgeColors[1], b.ridgeColors[1], u),
      mixHex(a.ridgeColors[2], b.ridgeColors[2], u),
      mixHex(a.ridgeColors[3], b.ridgeColors[3], u),
    ],
    sunGlow: mixHex(a.sunGlow, b.sunGlow, u),
    sunCore: mixHex(a.sunCore, b.sunCore, u),
    waterTint: mixHex(a.waterTint, b.waterTint, u),
    waterDeep: mixHex(a.waterDeep, b.waterDeep, u),
    accent: mixHex(a.accent, b.accent, u),
    gold: mixHex(a.gold, b.gold, u),
  };
}
