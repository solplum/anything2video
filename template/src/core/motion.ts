import {hashSeed, mulberry32} from './rand';
import {clamp01, seg, stepFrame} from './time';

export type EaseFn = (t: number) => number;

/**
 * Solve cubic Bezier Y(t) for input progress X(t) = x using Newton-Raphson
 * with bisection fallback, matching CSS/Material cubic-bezier semantics.
 */
export function cubicBezier(x1: number, y1: number, x2: number, y2: number): EaseFn {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;

  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  return (t: number): number => {
    const x = clamp01(t);
    if (x === 0 || x === 1) return x;
    let u = x;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(u) - x;
      if (Math.abs(err) < 1e-6) return sampleY(u);
      const dx = sampleDX(u);
      if (Math.abs(dx) < 1e-6) break;
      u -= err / dx;
    }
    let lo = 0;
    let hi = 1;
    u = x;
    for (let i = 0; i < 24; i++) {
      const val = sampleX(u);
      if (Math.abs(val - x) < 1e-6) break;
      if (x > val) lo = u;
      else hi = u;
      u = 0.5 * (lo + hi);
    }
    return sampleY(u);
  };
}

/** Standard motion easing tokens (Material 3 + classic animation curves). */
export const EASE = {
  standard: cubicBezier(0.2, 0, 0, 1),
  /** Fast entrance with long decelerating settle. */
  emphasizedDecel: cubicBezier(0.05, 0.7, 0.1, 1),
  /** Accelerating exit; pair with ~0.6x entrance duration. */
  emphasizedAccel: cubicBezier(0.3, 0, 0.8, 0.15),
  glide: cubicBezier(0.45, 0, 0.25, 1),
  snap: cubicBezier(0.7, 0, 0.2, 1),
  easeInBack: (t: number, s = 1.70158): number => {
    const x = clamp01(t);
    return (s + 1) * x * x * x - s * x * x;
  },
  /** Pulls back ~8% before accelerating forward to 1. */
  anticipate: (t: number): number => {
    const x = clamp01(t);
    const s = 1.5;
    return (s + 1) * x * x * x - s * x * x;
  },
} as const;

export interface SecondOrderConfig {
  /** Natural frequency in Hz. */
  f: number;
  /** Damping ratio (<1 overshoots, =1 critically damped, >1 overdamped). */
  zeta: number;
  /** Initial velocity response (<0 creates anticipation pull-back). */
  r?: number;
}

/**
 * Closed-form unit-step response of second-order dynamics:
 * k2*y'' + k1*y' + y = u(t) + k3*u'(t), pure function of elapsed seconds.
 */
export function springStep(sec: number, cfg: SecondOrderConfig): number {
  const {f, zeta, r = 0} = cfg;
  if (!Number.isFinite(f) || f <= 0 || !Number.isFinite(zeta) || zeta < 0 || !Number.isFinite(r)) {
    throw new Error(`Invalid SecondOrderConfig: f=${f}, zeta=${zeta}, r=${r}`);
  }
  if (sec <= 0) return 0;
  const w = 2 * Math.PI * f;
  const v0 = r * zeta * w;

  if (Math.abs(zeta - 1) < 1e-6) {
    const e = Math.exp(-w * sec);
    return 1 - e * (1 + w * sec) + v0 * sec * e;
  }
  if (zeta < 1) {
    const wd = w * Math.sqrt(1 - zeta * zeta);
    const e = Math.exp(-zeta * w * sec);
    return 1 - e * (Math.cos(wd * sec) + ((zeta * w) / wd) * Math.sin(wd * sec)) + (v0 * e * Math.sin(wd * sec)) / wd;
  }
  const sq = Math.sqrt(zeta * zeta - 1);
  const s1 = -w * (zeta - sq);
  const s2 = -w * (zeta + sq);
  const denom = s1 - s2;
  const e1 = Math.exp(s1 * sec);
  const e2 = Math.exp(s2 * sec);
  return 1 + (s2 * e1 - s1 * e2) / denom + (v0 * (e1 - e2)) / denom;
}

/** Second-order spring presets tuned for deterministic 30fps motion. */
export const SPRING: Record<'gentle' | 'snappy' | 'bouncy' | 'heavy' | 'stamp' | 'windup', SecondOrderConfig> = {
  gentle: {f: 1.6, zeta: 0.9, r: 0},
  snappy: {f: 2.8, zeta: 0.72, r: 0},
  bouncy: {f: 2.4, zeta: 0.45, r: 0},
  heavy: {f: 1.2, zeta: 1.0, r: 0},
  stamp: {f: 3.5, zeta: 0.55, r: -0.6},
  windup: {f: 2.0, zeta: 0.7, r: -1.5},
};

export function springTo(
  frame: number,
  f0: number,
  from: number,
  to: number,
  cfg: SecondOrderConfig = SPRING.snappy,
  fps = 30
): number {
  const sec = (frame - f0) / fps;
  return from + (to - from) * springStep(sec, cfg);
}

/** Approximate frame count until springStep remains within eps of 1. */
export function settleFrames(cfg: SecondOrderConfig, eps = 0.005, fps = 30): number {
  const maxFrames = Math.max(1, Math.round(10 * fps));
  let lastOutside = 1;
  for (let k = 1; k <= maxFrames; k++) {
    const val = springStep(k / fps, cfg);
    if (Math.abs(val - 1) > eps) lastOutside = k;
  }
  return lastOutside + 1;
}

export interface TweenKey {
  f: number;
  v: number;
  ease?: EaseFn;
}

export function tween(frame: number, keys: readonly TweenKey[]): number {
  if (!keys.length) throw new Error('tween() requires at least one keyframe');
  const sorted = [...keys].sort((a, b) => a.f - b.f);
  if (frame <= sorted[0].f) return sorted[0].v;
  const last = sorted[sorted.length - 1];
  if (frame >= last.f) return last.v;
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (frame >= a.f && frame <= b.f) {
      const p = (b.ease ?? EASE.standard)(seg(frame, a.f, b.f));
      return a.v + (b.v - a.v) * p;
    }
  }
  return last.v;
}

export interface StaggerOpts {
  each?: number;
  spread?: number;
  from?: 'start' | 'center' | 'end' | 'edges' | 'seed';
  seed?: number;
}

export function stagger(i: number, n: number, opts: StaggerOpts = {}): number {
  if (n <= 1) return 0;
  const idx = Math.max(0, Math.min(n - 1, i));
  const {each = 3, spread, from = 'start', seed = 0} = opts;
  let dist = idx;
  if (from === 'end') {
    dist = n - 1 - idx;
  } else if (from === 'center') {
    dist = Math.abs(idx - (n - 1) / 2);
  } else if (from === 'edges') {
    dist = (n - 1) / 2 - Math.abs(idx - (n - 1) / 2);
  } else if (from === 'seed') {
    const order = Array.from({length: n}, (_, k) => k);
    const rng = mulberry32(hashSeed('stagger', seed, n));
    for (let k = n - 1; k > 0; k--) {
      const j = Math.floor(rng() * (k + 1));
      [order[k], order[j]] = [order[j], order[k]];
    }
    dist = order[idx];
  }
  if (spread !== undefined) {
    let maxDist = n - 1;
    if (from === 'center' || from === 'edges') maxDist = (n - 1) / 2;
    return maxDist > 0 ? (dist / maxDist) * spread : 0;
  }
  return dist * each;
}

export function lagged(
  frame: number,
  start: number,
  i: number,
  each: number,
  dur: number,
  ease: EaseFn = EASE.emphasizedDecel
): number {
  const f0 = start + i * each;
  return ease(seg(frame, f0, f0 + dur));
}

function quinticFade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function grad1(seed: number | string, lattice: number): number {
  const h = hashSeed('noise1', seed, lattice);
  return (h & 1 ? 1 : -1) * (0.5 + ((h >>> 1) & 0xff) / 510);
}

/** Coherent 1D gradient noise in [-1, 1]. */
export function noise1(seed: number | string, t: number): number {
  const i0 = Math.floor(t);
  const i1 = i0 + 1;
  const x = t - i0;
  const u = quinticFade(x);
  const g0 = grad1(seed, i0) * x;
  const g1 = grad1(seed, i1) * (x - 1);
  // Max possible magnitude of (1-u)*x + u*(x-1) on [0,1] is 0.5 at x=0.5, so scale by 2.
  const val = ((1 - u) * g0 + u * g1) * 2;
  return Math.max(-1, Math.min(1, val));
}

export function fbm1(seed: number | string, t: number, oct = 3): number {
  let sum = 0;
  let amp = 1;
  let norm = 0;
  let freq = 1;
  for (let o = 0; o < oct; o++) {
    sum += amp * noise1(`${seed}:${o}`, t * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return norm > 0 ? sum / norm : 0;
}

export function drift(
  seed: number | string,
  frame: number,
  opts: {amp?: number; rotAmp?: number; freq?: number; fps?: number} = {}
): {dx: number; dy: number; rot: number} {
  const {amp = 5, rotAmp = 0.35, freq = 0.42, fps = 30} = opts;
  const t = (frame / fps) * freq;
  return {
    dx: fbm1(`${seed}:dx`, t, 3) * amp,
    dy: fbm1(`${seed}:dy`, t + 13.7, 3) * amp,
    rot: fbm1(`${seed}:rot`, t + 29.3, 2) * rotAmp,
  };
}

export function breathe(
  seed: number | string,
  frame: number,
  amp = 0.025,
  freq = 0.4,
  fps = 30
): number {
  return 1 + noise1(`${seed}:breathe`, (frame / fps) * freq) * amp;
}

export function boil(
  seed: number | string,
  frame: number,
  opts: {fps?: number; amp?: number; renderFps?: number} = {}
): {dx: number; dy: number} {
  const {fps = 12, amp = 1.5, renderFps = 30} = opts;
  const stepped = stepFrame(frame, fps, renderFps);
  const hx = hashSeed('boilX', seed, stepped);
  const hy = hashSeed('boilY', seed, stepped);
  const nx = (hx / 4294967295) * 2 - 1;
  const ny = (hy / 4294967295) * 2 - 1;
  return {dx: nx * amp, dy: ny * amp};
}

export function followThrough(
  frame: number,
  fn: (f: number) => number,
  opts: {taps?: number; decay?: number; gain?: number} = {}
): number {
  const {taps = 10, decay = 0.72, gain = 1} = opts;
  const current = fn(frame);
  let weighted = 0;
  let weightSum = 0;
  let w = 1;
  for (let k = 0; k < taps; k++) {
    weighted += w * fn(frame - k);
    weightSum += w;
    w *= decay;
  }
  const laggedAvg = weightSum > 0 ? weighted / weightSum : current;
  return current + gain * (laggedAvg - current);
}

export function velocity(fn: (f: number) => number, frame: number): number {
  return fn(frame) - fn(frame - 1);
}

export function blurFromVelocity(
  vx: number,
  vy: number,
  opts: {shutter?: number; cap?: number; min?: number} = {}
): {stdX: number; stdY: number; angle: number; speed: number} | null {
  const {shutter = 0.5, cap = 12, min = 6} = opts;
  const speed = Math.hypot(vx, vy);
  if (speed < min) return null;
  const std = Math.min(cap, speed * shutter);
  const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
  return {stdX: std, stdY: 0, angle, speed};
}
