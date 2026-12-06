export type PopUpLightPreset = 'day' | 'golden-hour' | 'dusk' | 'night';

export interface PopUpLightConfig {
  readonly key: string;
  readonly keyIntensity: number;
  readonly fill: string;
  readonly fillIntensity: number;
  readonly hemiSky: string;
  readonly hemiGround: string;
  readonly hemiIntensity: number;
  readonly leak: string;
  readonly wrap: number;
  readonly trans: number;
  readonly transTint: string;
  readonly haze: string;
  readonly skyTop: string;
  readonly skyBottom: string;
}

export const POPUP_PALETTE = {
  parchment: '#f3ead9',
  cream: '#f7f0e2',
  kraft: '#d8be96',
  sandstone: '#e7cfa8',
  warmUmber: '#473123',
  espressoInk: '#261a13',
  subBand: '#241913',
  slateIndigo: '#2e476b',
  deepCobalt: '#1e3252',
  celadon: '#4d705c',
  pineNeedle: '#325243',
  cinnabar: '#bd4f3b',
  terracotta: '#d6684f',
  plum: '#5a3656',
  violetPaper: '#42284e',
  ochre: '#d69b3a',
  antiqueGold: '#e5b755',
  paperCore: '#f4e6c8',
} as const;

export const POPUP_LIGHT_PRESETS: Record<PopUpLightPreset, PopUpLightConfig> = {
  day: {
    key: '#ffdcb2',
    keyIntensity: 2.35,
    fill: '#f2dcc2',
    fillIntensity: 0.78,
    hemiSky: '#fff5e4',
    hemiGround: '#8e6b4f',
    hemiIntensity: 1.05,
    leak: '#a0602c',
    wrap: 0.3,
    trans: 0.28,
    transTint: '#ffb070',
    haze: '#d8bf8e',
    skyTop: '#dfd0b6',
    skyBottom: '#bfa783',
  },
  'golden-hour': {
    key: '#ffc890',
    keyIntensity: 2.45,
    fill: '#b9bcd8',
    fillIntensity: 0.72,
    hemiSky: '#ffe8c8',
    hemiGround: '#6f5143',
    hemiIntensity: 0.98,
    leak: '#8f5034',
    wrap: 0.32,
    trans: 0.34,
    transTint: '#ffaa62',
    haze: '#e6c08a',
    skyTop: '#3e334a',
    skyBottom: '#78564c',
  },
  dusk: {
    key: '#ffb38a',
    keyIntensity: 2.25,
    fill: '#6f63a8',
    fillIntensity: 0.82,
    hemiSky: '#d4b3c9',
    hemiGround: '#3d304c',
    hemiIntensity: 0.92,
    leak: '#6a4a8a',
    wrap: 0.36,
    trans: 0.28,
    transTint: '#ffa06e',
    haze: '#c98fa0',
    skyTop: '#24233b',
    skyBottom: '#57405d',
  },
  night: {
    key: '#c8d6ff',
    keyIntensity: 1.85,
    fill: '#7890d0',
    fillIntensity: 0.65,
    hemiSky: '#90a6df',
    hemiGround: '#1a2342',
    hemiIntensity: 0.86,
    leak: '#26368a',
    wrap: 0.42,
    trans: 0.14,
    transTint: '#8cb0ff',
    haze: '#0e1a44',
    skyTop: '#10182e',
    skyBottom: '#223156',
  },
};

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const expanded = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(expanded, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

export function mixHex(hexA: string, hexB: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(hexA);
  const [br, bg, bb] = hexToRgb(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(ar + (br - ar) * k, ag + (bg - ag) * k, ab + (bb - ab) * k);
}

export function shadePaper(hex: string, amount: number): string {
  return amount < 0
    ? mixHex(hex, '#2b1a0e', Math.min(1, -amount))
    : mixHex(hex, '#fff7e8', Math.min(1, amount));
}

export function rgbaHex(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Darkened paper stock side color (never a bright white sticker halo). */
export function edgeColorFor(printColor: string, core: string = POPUP_PALETTE.paperCore): string {
  const [r, g, b] = hexToRgb(printColor);
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  return lum < 0.42
    ? mixHex(shadePaper(printColor, -0.5), core, 0.06)
    : mixHex(shadePaper(printColor, -0.45), core, 0.1);
}
