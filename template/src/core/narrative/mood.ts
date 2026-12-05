import {EASE} from '../motion';
import {clamp01, seg} from '../time';
import type {ActMoodId, ActMoodSpec, ActPaletteKey} from './types';

export const ACT_MOODS: Record<ActMoodId, ActMoodSpec> = {
  'dusk-amber': {
    id: 'dusk-amber',
    bgTop: '#0A1424',
    bgMid: '#132036',
    bgHorizon: '#F47A1E',
    fog: '#B4C8DC',
    accent: '#FFAA3B',
    accentSoft: '#E86B1A',
    rimLight: '#FFB85C',
    textPrimary: '#F2F4F7',
    textAccent: '#E5B567',
    inkShadow: '#070C14',
  },
  'midnight-slate': {
    id: 'midnight-slate',
    bgTop: '#131E30',
    bgMid: '#1C2A40',
    bgHorizon: '#2C3E57',
    fog: '#4E6380',
    accent: '#E4BA68',
    accentSoft: '#F7B955',
    rimLight: '#FFF4D2',
    textPrimary: '#F5F1E6',
    textAccent: '#F2BE5C',
    inkShadow: '#09101C',
  },
  'memory-warm': {
    id: 'memory-warm',
    bgTop: '#241812',
    bgMid: '#4A2C18',
    bgHorizon: '#E09648',
    fog: '#F5D3A0',
    accent: '#F5C25C',
    accentSoft: '#D67C32',
    rimLight: '#FFE7B3',
    textPrimary: '#FFF8EB',
    textAccent: '#F7C66E',
    inkShadow: '#160D08',
  },
  'crisis-crimson': {
    id: 'crisis-crimson',
    bgTop: '#12080B',
    bgMid: '#2D0D14',
    bgHorizon: '#B82824',
    fog: '#702022',
    accent: '#FF4A4A',
    accentSoft: '#D9362E',
    rimLight: '#FF8A50',
    textPrimary: '#F6ECEE',
    textAccent: '#FF6B5A',
    inkShadow: '#090305',
  },
  'dawn-gold': {
    id: 'dawn-gold',
    bgTop: '#1B2D48',
    bgMid: '#4C5A70',
    bgHorizon: '#F5B55D',
    fog: '#F2D8B0',
    accent: '#F5C45E',
    accentSoft: '#E89238',
    rimLight: '#FFF0C2',
    textPrimary: '#FAF8F2',
    textAccent: '#F7CE76',
    inkShadow: '#0E1726',
  },
  'deep-space': {
    id: 'deep-space',
    bgTop: '#05080F',
    bgMid: '#090F1A',
    bgHorizon: '#10223C',
    fog: '#4DB8D8',
    accent: '#D8B665',
    accentSoft: '#6CE2FF',
    rimLight: '#C8F8FF',
    textPrimary: '#F0F4FA',
    textAccent: '#D8B665',
    inkShadow: '#020408',
  },
  'blueprint-navy': {
    id: 'blueprint-navy',
    bgTop: '#081830',
    bgMid: '#0C2342',
    bgHorizon: '#163A66',
    fog: '#4F88B8',
    accent: '#6CE2FF',
    accentSoft: '#3A7CA8',
    rimLight: '#D4F4FF',
    textPrimary: '#F4F8FC',
    textAccent: '#7DE4FF',
    inkShadow: '#040C18',
  },
  'underworld-jade': {
    id: 'underworld-jade',
    bgTop: '#081214',
    bgMid: '#102426',
    bgHorizon: '#1F4B47',
    fog: '#5AF0C8',
    accent: '#5AF0C8',
    accentSoft: '#1F6B5D',
    rimLight: '#A8FCE4',
    textPrimary: '#ECF4F2',
    textAccent: '#6CEAC8',
    inkShadow: '#04090A',
  },
};

function requireMood(id: ActMoodId, frame?: number): ActMoodSpec {
  if (!Object.prototype.hasOwnProperty.call(ACT_MOODS, id)) {
    const loc = frame !== undefined ? ` at frame ${frame}` : '';
    throw new Error(`Unknown ActMoodId "${String(id)}"${loc}`);
  }
  return ACT_MOODS[id];
}

function parseHex6(hex: string): [number, number, number] {
  const m = /^#([\da-f]{6})$/i.exec(hex.trim());
  if (!m) {
    throw new Error(`Expected 6-digit hex color, received "${hex}"`);
  }
  const raw = m[1];
  return [
    parseInt(raw.slice(0, 2), 16),
    parseInt(raw.slice(2, 4), 16),
    parseInt(raw.slice(4, 6), 16),
  ];
}

function toHex2(channel: number): string {
  return Math.max(0, Math.min(255, Math.round(channel)))
    .toString(16)
    .padStart(2, '0');
}

export function lerpHex(hexA: string, hexB: string, t: number): string {
  const p = clamp01(t);
  if (p === 0) return hexA;
  if (p === 1) return hexB;
  const [r1, g1, b1] = parseHex6(hexA);
  const [r2, g2, b2] = parseHex6(hexB);
  const r = r1 + (r2 - r1) * p;
  const g = g1 + (g2 - g1) * p;
  const b = b1 + (b2 - b1) * p;
  return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`.toUpperCase();
}

function interpolateMood(from: ActMoodSpec, to: ActMoodSpec, t: number): ActMoodSpec {
  const p = EASE.standard(clamp01(t));
  if (p <= 0) return from;
  if (p >= 1) return to;
  return {
    id: p < 0.5 ? from.id : to.id,
    bgTop: lerpHex(from.bgTop, to.bgTop, p),
    bgMid: lerpHex(from.bgMid, to.bgMid, p),
    bgHorizon: lerpHex(from.bgHorizon, to.bgHorizon, p),
    fog: lerpHex(from.fog, to.fog, p),
    accent: lerpHex(from.accent, to.accent, p),
    accentSoft: lerpHex(from.accentSoft, to.accentSoft, p),
    rimLight: lerpHex(from.rimLight, to.rimLight, p),
    textPrimary: lerpHex(from.textPrimary, to.textPrimary, p),
    textAccent: lerpHex(from.textAccent, to.textAccent, p),
    inkShadow: lerpHex(from.inkShadow, to.inkShadow, p),
  };
}

function resolveMoodAt(frame: number, sorted: readonly ActPaletteKey[], idx: number): ActMoodSpec {
  const key = sorted[idx];
  const curMood = requireMood(key.mood, key.frame);
  if (idx <= 0) return curMood;
  const trans = Math.max(0, key.transitionFrames ?? 18);
  if (trans > 0 && frame < key.frame + trans) {
    const fromMood = resolveMoodAt(key.frame, sorted, idx - 1);
    const progress = seg(frame, key.frame, key.frame + trans);
    return interpolateMood(fromMood, curMood, progress);
  }
  return curMood;
}

export function resolveActMood(frame: number, keys: readonly ActPaletteKey[]): ActMoodSpec {
  if (!Number.isFinite(frame)) {
    throw new Error(`resolveActMood() expected finite frame, received ${frame}`);
  }
  if (!keys.length) {
    throw new Error('resolveActMood() requires at least one ActPaletteKey');
  }
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  for (const key of sorted) {
    if (!Number.isFinite(key.frame)) {
      throw new Error(`resolveActMood() expected finite keyframe frame, received ${key.frame}`);
    }
    requireMood(key.mood, key.frame);
  }
  if (frame <= sorted[0].frame) return requireMood(sorted[0].mood, sorted[0].frame);

  let activeIdx = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].frame <= frame) activeIdx = i;
    else break;
  }
  return resolveMoodAt(frame, sorted, activeIdx);
}
