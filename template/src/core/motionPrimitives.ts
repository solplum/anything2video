import {
  EASE,
  SPRING,
  springStep,
  type EaseFn,
  type SecondOrderConfig,
} from './motion';
import {clamp01, easeInCubic, seg, stepFrame} from './time';

export type Vec2 = readonly [number, number];

/**
 * Resample a closed 2D polygon ring to `count` evenly spaced vertices by perimeter arc length.
 */
export function resampleClosedRing(points: readonly Vec2[], count: number): Vec2[] {
  if (!Number.isInteger(count) || count < 3) {
    throw new Error(`resampleClosedRing requires integer count >= 3, got ${count}`);
  }
  if (points.length === 0) {
    throw new Error('resampleClosedRing requires at least 1 point');
  }
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error(`resampleClosedRing encountered non-finite vertex at index ${i}`);
    }
  }
  if (points.length === 1) {
    return Array.from({length: count}, () => [points[0][0], points[0][1]] as const);
  }

  const n = points.length;
  const cumulative = new Array<number>(n + 1);
  cumulative[0] = 0;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!Number.isFinite(segLen)) {
      throw new Error(`resampleClosedRing edge ${i} length overflowed`);
    }
    total += segLen;
    if (!Number.isFinite(total)) {
      throw new Error('resampleClosedRing perimeter overflowed');
    }
    cumulative[i + 1] = total;
  }

  if (total <= 1e-9) {
    const [ax, ay] = points[0];
    return Array.from({length: count}, () => [ax, ay] as const);
  }

  const out: Vec2[] = new Array(count);
  let edgeIdx = 0;
  for (let k = 0; k < count; k++) {
    const target = (k / count) * total;
    while (edgeIdx < n - 1 && cumulative[edgeIdx + 1] < target) {
      edgeIdx++;
    }
    const d0 = cumulative[edgeIdx];
    const d1 = cumulative[edgeIdx + 1];
    const span = d1 - d0;
    const a = points[edgeIdx];
    const b = points[(edgeIdx + 1) % n];
    const u = span > 1e-9 ? clamp01((target - d0) / span) : 0;
    out[k] = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  }
  return out;
}

/**
 * Normalize polygon winding using shoelace signed area so morph pairs never invert or twist.
 */
export function normalizeRingWinding(ring: readonly Vec2[], clockwise = true): Vec2[] {
  if (ring.length < 3) return ring.map(([x, y]) => [x, y] as const);
  let area2 = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % ring.length];
    area2 += x0 * y1 - x1 * y0;
  }
  const isClockwise = area2 >= 0;
  const copy = ring.map(([x, y]) => [x, y] as const);
  return isClockwise === clockwise ? copy : copy.reverse();
}

/**
 * Cyclically rotate `to` to minimize sum-of-squared vertex distances against `from`.
 */
export function alignRingRotation(from: readonly Vec2[], to: readonly Vec2[]): Vec2[] {
  if (from.length !== to.length) {
    throw new Error(`alignRingRotation requires equal lengths, got ${from.length} vs ${to.length}`);
  }
  const n = from.length;
  if (n === 0) return [];
  let bestShift = 0;
  let bestCost = Infinity;
  for (let shift = 0; shift < n; shift++) {
    let cost = 0;
    for (let i = 0; i < n; i++) {
      const a = from[i];
      const b = to[(i + shift) % n];
      const dx = a[0] - b[0];
      const dy = a[1] - b[1];
      cost += dx * dx + dy * dy;
    }
    if (cost < bestCost) {
      bestCost = cost;
      bestShift = shift;
    }
  }
  return Array.from({length: n}, (_, i) => to[(i + bestShift) % n]);
}

/**
 * Circular arc interpolation from `from` to `to` sweeping `arcRad` radians (Manim path_arc).
 */
export function pathArcPoint(from: Vec2, to: Vec2, t: number, arcRad: number): Vec2 {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (Math.abs(arcRad) < 1e-4 || (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6)) {
    return [from[0] + dx * t, from[1] + dy * t];
  }
  const half = arcRad * 0.5;
  const sinHalf = Math.sin(half);
  const cosHalf = Math.cos(half);
  if (Math.abs(sinHalf) < 1e-6) {
    return [from[0] + dx * t, from[1] + dy * t];
  }
  const mx = (from[0] + to[0]) * 0.5;
  const my = (from[1] + to[1]) * 0.5;
  const cotHalf = cosHalf / sinHalf;
  const cx = mx - dy * 0.5 * cotHalf;
  const cy = my + dx * 0.5 * cotHalf;
  const vx = from[0] - cx;
  const vy = from[1] - cy;
  const theta = arcRad * t;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  return [cx + vx * cosT - vy * sinT, cy + vx * sinT + vy * cosT];
}

/**
 * Morph between two closed polygon rings with arc-length resampling, winding normalization,
 * minimum-distance rotation alignment, and optional circular arc trajectory.
 */
export function morphRing(
  from: readonly Vec2[],
  to: readonly Vec2[],
  t: number,
  opts: {count?: number; arcRad?: number; clampT?: boolean} = {},
): Vec2[] {
  const {count = 72, arcRad = 0, clampT = true} = opts;
  const p = clampT ? clamp01(t) : t;
  const ringA = normalizeRingWinding(resampleClosedRing(from, count), true);
  const ringB = alignRingRotation(ringA, normalizeRingWinding(resampleClosedRing(to, count), true));
  if (Math.abs(arcRad) < 1e-4) {
    return ringA.map((a, i) => [a[0] + (ringB[i][0] - a[0]) * p, a[1] + (ringB[i][1] - a[1]) * p] as const);
  }
  return ringA.map((a, i) => pathArcPoint(a, ringB[i], p, arcRad));
}

export function ringToSvgPath(ring: readonly Vec2[], closed = true): string {
  if (ring.length === 0) return '';
  const body = ring.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');
  return closed ? `${body} Z` : body;
}

/**
 * Staggered cascade fitting `count` items inside `[startFrame, startFrame + totalDuration]`.
 */
export function laggedWave(
  frame: number,
  startFrame: number,
  index: number,
  count: number,
  totalDuration: number,
  lagRatio = 0.25,
  ease: EaseFn = EASE.emphasizedDecel,
): number {
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`laggedWave requires integer count >= 1, got ${count}`);
  }
  if (!Number.isFinite(totalDuration) || totalDuration <= 0) {
    throw new Error(`laggedWave requires positive totalDuration, got ${totalDuration}`);
  }
  if (!Number.isFinite(lagRatio) || lagRatio < 0) {
    throw new Error(`laggedWave requires non-negative lagRatio, got ${lagRatio}`);
  }
  const idx = Math.max(0, Math.min(count - 1, index));
  const denom = 1 + lagRatio * Math.max(0, count - 1);
  const subDur = totalDuration / denom;
  const itemStart = startFrame + idx * lagRatio * subDur;
  return ease(seg(frame, itemStart, itemStart + subDur));
}

export function rushInto(t: number): number {
  const x = clamp01(t);
  if (x === 0 || x === 1) return x;
  return 1 - Math.cos((x * Math.PI) / 2);
}

export function rushFrom(t: number): number {
  const x = clamp01(t);
  if (x === 0 || x === 1) return x;
  return Math.sin((x * Math.PI) / 2);
}

export function smoothBump(t: number): number {
  const x = clamp01(t);
  const s = Math.sin(Math.PI * x);
  return s * s;
}

/**
 * Finite central-difference derivative of `springStep` in units/sec.
 */
export function springVelocity(sec: number, cfg: SecondOrderConfig): number {
  if (sec <= 0) return 0;
  const dt = 1e-3;
  const s0 = Math.max(0, sec - dt);
  const s1 = sec + dt;
  return (springStep(s1, cfg) - springStep(s0, cfg)) / (s1 - s0);
}

/**
 * Anticipation pullback to `-pullback` followed by second-order spring launch to `1`.
 */
export function anticipateOvershoot(
  frame: number,
  startFrame: number,
  endFrame: number,
  opts: {pullback?: number; anticipateRatio?: number; springCfg?: SecondOrderConfig; fps?: number} = {},
): number {
  const {pullback = 0.16, anticipateRatio = 0.24, springCfg = SPRING.bouncy, fps = 30} = opts;
  if (endFrame <= startFrame) return frame >= startFrame ? 1 : 0;
  if (frame <= startFrame) return 0;
  const ratio = clamp01(anticipateRatio);
  const releaseFrame = startFrame + (endFrame - startFrame) * ratio;
  if (frame < releaseFrame && ratio > 0) {
    return -pullback * easeInCubic(seg(frame, startFrame, releaseFrame));
  }
  const launchSpanSec = Math.max(0.15, (endFrame - releaseFrame) / fps);
  const sec = ((frame - releaseFrame) / fps) * (0.78 / launchSpanSec);
  return -pullback + (1 + pullback) * springStep(sec, springCfg);
}

/**
 * Area-preserving (`sx * sy === 1`) velocity-aligned stretch & squash deformation.
 */
export function velocityStretch(
  vx: number,
  vy: number,
  opts: {gain?: number; maxStretch?: number; threshold?: number} = {},
): {angleDeg: number; sx: number; sy: number; speed: number} {
  const {gain = 0.014, maxStretch = 1.48, threshold = 2.0} = opts;
  const speed = Math.hypot(vx, vy);
  if (!Number.isFinite(speed) || speed <= threshold) {
    return {angleDeg: 0, sx: 1, sy: 1, speed: Number.isFinite(speed) ? speed : 0};
  }
  const excess = speed - threshold;
  const sx = 1 + (maxStretch - 1) * (1 - Math.exp(-excess * gain));
  const sy = 1 / sx;
  const angleDeg = (Math.atan2(vy, vx) * 180) / Math.PI;
  return {angleDeg, sx, sy, speed};
}

/**
 * Deterministic multi-tap trailing follow-through chain evaluated purely at past frame offsets.
 */
export function followChain<T>(
  frame: number,
  evalAt: (f: number) => T,
  links: number,
  lagFrames = 1.6,
): ReadonlyArray<{value: T; index: number; alpha: number}> {
  if (!Number.isInteger(links) || links < 1) {
    throw new Error(`followChain requires integer links >= 1, got ${links}`);
  }
  const decay = 0.58;
  return Array.from({length: links}, (_, index) => ({
    value: evalAt(frame - index * lagFrames),
    index,
    alpha: index === 0 ? 1 : Math.pow(decay, index),
  }));
}

/**
 * Shutter-angle temporal sub-frame sample schedule ending at `frame`.
 */
export function shutterSamples(
  frame: number,
  opts: {shutterAngle?: number; samples?: number} = {},
): ReadonlyArray<{frame: number; weight: number}> {
  const {shutterAngle = 180, samples = 5} = opts;
  if (!Number.isInteger(samples) || samples < 1) {
    throw new Error(`shutterSamples requires integer samples >= 1, got ${samples}`);
  }
  if (samples === 1 || shutterAngle <= 0) {
    return [{frame, weight: 1}];
  }
  const spanFrames = clamp01(shutterAngle / 360);
  const rawWeights = Array.from({length: samples}, (_, i) => {
    const frac = i / (samples - 1);
    return 0.25 + 0.75 * frac * frac;
  });
  const totalW = rawWeights.reduce((acc, w) => acc + w, 0);
  return rawWeights.map((w, i) => {
    const frac = i / (samples - 1);
    return {
      frame: frame - (1 - frac) * spanFrames,
      weight: w / totalW,
    };
  });
}

export interface HitstopSpec {
  at: number;
  holdFrames: number;
}

/**
 * Piecewise-monotonic time remap that freezes motion during disjoint `[at, at + holdFrames)` windows.
 */
export function hitstopWarp(
  frame: number,
  hits: readonly HitstopSpec[],
): {warpedFrame: number; inHitstop: boolean; hitAge: number; hitProgress: number; activeIndex: number} {
  const sorted = [...hits]
    .filter((h) => h.holdFrames > 0)
    .sort((a, b) => a.at - b.at);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].at < sorted[i - 1].at + sorted[i - 1].holdFrames) {
      throw new Error(
        `hitstopWarp requires disjoint windows: [${sorted[i - 1].at}, ${sorted[i - 1].at + sorted[i - 1].holdFrames}) overlaps ${sorted[i].at}`,
      );
    }
  }
  let consumedHold = 0;
  for (let i = 0; i < sorted.length; i++) {
    const hit = sorted[i];
    if (frame < hit.at) {
      return {
        warpedFrame: frame - consumedHold,
        inHitstop: false,
        hitAge: 0,
        hitProgress: 0,
        activeIndex: -1,
      };
    }
    const holdEnd = hit.at + hit.holdFrames;
    if (frame < holdEnd) {
      const hitAge = frame - hit.at;
      return {
        warpedFrame: hit.at - consumedHold,
        inHitstop: true,
        hitAge,
        hitProgress: clamp01(hitAge / hit.holdFrames),
        activeIndex: i,
      };
    }
    consumedHold += hit.holdFrames;
  }
  return {
    warpedFrame: frame - consumedHold,
    inHitstop: false,
    hitAge: 0,
    hitProgress: 0,
    activeIndex: -1,
  };
}

/**
 * Steps frame cadence down to `burstFps` inside `[impactFrame, impactFrame + burstFrames]`.
 */
export function steppedImpactFrame(
  frame: number,
  impactFrame: number,
  opts: {burstFrames?: number; burstFps?: number; fps?: number} = {},
): number {
  const {burstFrames = 14, burstFps = 12, fps = 30} = opts;
  if (frame < impactFrame || frame > impactFrame + burstFrames) return frame;
  return impactFrame + stepFrame(frame - impactFrame, burstFps, fps);
}

export interface SpringImpulseOpts {
  amp?: number;
  f?: number;
  zeta?: number;
  fps?: number;
}

/**
 * Closed-form underdamped second-order impulse response normalized so its first positive peak equals `amp`.
 */
export function springImpulse(
  frame: number,
  triggerFrame: number,
  opts: SpringImpulseOpts = {},
): number {
  const {amp = 1, f = 3.2, zeta = 0.42, fps = 30} = opts;
  if (
    !Number.isFinite(amp) ||
    !Number.isFinite(f) ||
    f <= 0 ||
    !Number.isFinite(zeta) ||
    zeta <= 0 ||
    zeta >= 1 ||
    !Number.isFinite(fps) ||
    fps <= 0
  ) {
    throw new Error(`Invalid springImpulse params: amp=${amp}, f=${f}, zeta=${zeta}, fps=${fps}`);
  }
  if (frame <= triggerFrame) return 0;
  const t = (frame - triggerFrame) / fps;
  const w = 2 * Math.PI * f;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  const tPeak = Math.acos(zeta) / wd;
  const norm = Math.exp(-zeta * w * tPeak) * Math.sin(wd * tPeak);
  if (norm <= 1e-9) return 0;
  return (amp * Math.exp(-zeta * w * t) * Math.sin(wd * t)) / norm;
}

export interface WavefrontCascadeOpts {
  startFrame: number;
  speedCellsPerFrame?: number;
  settleFrames?: number;
  ease?: EaseFn;
}

/**
 * Distance-driven frontier wave arriving at `startFrame + dist / speedCellsPerFrame`.
 */
export function wavefrontCascade(
  frame: number,
  dist: number,
  opts: WavefrontCascadeOpts,
): {progress: number; impulse: number; active: boolean} {
  const {startFrame, speedCellsPerFrame = 0.25, settleFrames = 10, ease = EASE.emphasizedDecel} = opts;
  if (!Number.isFinite(dist) || dist < 0) {
    throw new Error(`wavefrontCascade requires non-negative finite dist, got ${dist}`);
  }
  if (!Number.isFinite(speedCellsPerFrame) || speedCellsPerFrame <= 0) {
    throw new Error(`wavefrontCascade requires positive speedCellsPerFrame, got ${speedCellsPerFrame}`);
  }
  if (!Number.isFinite(settleFrames) || settleFrames <= 0) {
    throw new Error(`wavefrontCascade requires positive settleFrames, got ${settleFrames}`);
  }
  const arriveFrame = startFrame + dist / speedCellsPerFrame;
  const raw = seg(frame, arriveFrame, arriveFrame + settleFrames);
  return {
    progress: ease(raw),
    impulse: smoothBump(raw),
    active: frame >= arriveFrame,
  };
}

/**
 * Snap a coordinate or dimension onto integer multiples of `pixel`.
 */
export function pixelSnap(value: number, pixel: number): number {
  if (!Number.isFinite(pixel) || pixel <= 0) {
    throw new Error(`pixelSnap requires positive finite pixel size, got ${pixel}`);
  }
  return Math.round(value / pixel) * pixel || 0;
}

/**
 * Compute pixel-grid-aligned squash/stretch dimensions anchored at bottom-center.
 */
export function pixelSquashBox(
  baseSize: number,
  sx: number,
  sy: number,
  pixel: number,
): {w: number; h: number; dx: number; dy: number} {
  if (!Number.isFinite(baseSize) || baseSize <= 0 || !Number.isFinite(sx) || sx <= 0 || !Number.isFinite(sy) || sy <= 0) {
    throw new Error(`Invalid pixelSquashBox params: baseSize=${baseSize}, sx=${sx}, sy=${sy}`);
  }
  const w = Math.max(pixel, pixelSnap(baseSize * sx, pixel));
  const h = Math.max(pixel, pixelSnap(baseSize * sy, pixel));
  return {
    w,
    h,
    dx: pixelSnap((baseSize - w) * 0.5, pixel),
    dy: pixelSnap(baseSize - h, pixel),
  };
}

export interface AreaScale {
  sx: number;
  sy: number;
}

/**
 * Clamp vertical scale `sy` into `[minSy, maxSy]` and return `{sx: 1 / sy, sy}`
 * so 2D area (`sx * sy === 1`) remains conserved without extreme distortion.
 */
export function areaScale(sy: number, minSy = 0.45, maxSy = 2.1): AreaScale {
  if (!Number.isFinite(sy) || sy <= 0) {
    throw new Error(`areaScale requires positive finite sy, got ${sy}`);
  }
  if (!Number.isFinite(minSy) || !Number.isFinite(maxSy) || minSy <= 0 || minSy > maxSy) {
    throw new Error(`Invalid areaScale bounds: [${minSy}, ${maxSy}]`);
  }
  const clampedSy = Math.min(maxSy, Math.max(minSy, sy));
  const sx = 1 / clampedSy;
  if (!Number.isFinite(sx)) {
    throw new Error(`areaScale reciprocal overflowed for sy=${clampedSy}`);
  }
  return {sx, sy: clampedSy};
}

/**
 * Smoothly gate trailing smear or echo intensity by instantaneous speed:
 * returns 0 at or below `threshold`, ramping linearly to 1 at `fullSpeed`.
 */
export function velocityGate(speed: number, threshold = 6, fullSpeed = 28): number {
  if (
    !Number.isFinite(threshold) ||
    threshold < 0 ||
    !Number.isFinite(fullSpeed) ||
    fullSpeed <= threshold ||
    !Number.isFinite(fullSpeed - threshold)
  ) {
    throw new Error(`Invalid velocityGate bounds: threshold=${threshold}, fullSpeed=${fullSpeed}`);
  }
  if (!Number.isFinite(speed) || speed <= threshold) return 0;
  return clamp01((speed - threshold) / (fullSpeed - threshold));
}

export interface ShockwaveRingOpts {
  durationFrames?: number;
  baseRadius?: number;
  maxRadius?: number;
  maxStroke?: number;
  minStroke?: number;
}

export interface ShockwaveRingState {
  active: boolean;
  progress: number;
  radius: number;
  opacity: number;
  strokeWidth: number;
}

/**
 * Deterministic expanding shockwave ring curve for collision impacts and kinetic beat slaps.
 */
export function shockwaveRing(
  frame: number,
  triggerFrame: number,
  opts: ShockwaveRingOpts = {},
): ShockwaveRingState {
  const {
    durationFrames = 16,
    baseRadius = 24,
    maxRadius = 240,
    maxStroke = 10,
  } = opts;
  const minStroke = opts.minStroke ?? Math.min(1.5, maxStroke);
  if (
    !Number.isFinite(frame) ||
    !Number.isFinite(triggerFrame) ||
    !Number.isFinite(durationFrames) ||
    durationFrames <= 0 ||
    !Number.isFinite(baseRadius) ||
    baseRadius < 0 ||
    !Number.isFinite(maxRadius) ||
    maxRadius < baseRadius ||
    !Number.isFinite(maxStroke) ||
    maxStroke < 0 ||
    !Number.isFinite(minStroke) ||
    minStroke < 0 ||
    minStroke > maxStroke
  ) {
    throw new Error(
      `Invalid shockwaveRing params: frame=${frame}, triggerFrame=${triggerFrame}, duration=${durationFrames}, r=[${baseRadius},${maxRadius}], stroke=[${minStroke},${maxStroke}]`,
    );
  }
  if (frame < triggerFrame || frame > triggerFrame + durationFrames) {
    return {
      active: false,
      progress: frame < triggerFrame ? 0 : 1,
      radius: baseRadius,
      opacity: 0,
      strokeWidth: minStroke,
    };
  }
  const raw = seg(frame, triggerFrame, triggerFrame + durationFrames);
  const progress = EASE.emphasizedDecel(raw);
  const radius = baseRadius + (maxRadius - baseRadius) * progress;
  const opacity = (1 - raw) * (1 - raw);
  const strokeWidth = maxStroke + (minStroke - maxStroke) * progress;
  return {active: true, progress, radius, opacity, strokeWidth};
}

export interface LayoutRect {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
}

/**
 * Pure deterministic bounding-rect interpolation for Bento Grid expansion and live cell redistribution.
 */
export function bentoLayoutInterpolate(
  fromRects: readonly LayoutRect[],
  toRects: readonly LayoutRect[],
  t: number,
  ease: EaseFn = EASE.emphasizedDecel,
): LayoutRect[] {
  if (fromRects.length !== toRects.length) {
    throw new Error(`bentoLayoutInterpolate requires equal lengths, got ${fromRects.length} vs ${toRects.length}`);
  }
  const p = ease(clamp01(t));
  return fromRects.map((a, i) => {
    const b = toRects[i];
    const rA = a.r ?? 0;
    const rB = b.r ?? 0;
    return {
      x: a.x + (b.x - a.x) * p,
      y: a.y + (b.y - a.y) * p,
      w: a.w + (b.w - a.w) * p,
      h: a.h + (b.h - a.h) * p,
      r: rA + (rB - rA) * p,
    };
  });
}

/**
 * Pure odometer/KPI numeric roll with rapid acceleration and crisp settle.
 */
export function slotRollValue(target: number, progress: number, ease: EaseFn = EASE.emphasizedDecel): number {
  if (!Number.isFinite(target)) {
    throw new Error(`slotRollValue requires finite target, got ${target}`);
  }
  return target * ease(clamp01(progress));
}

/**
 * Deterministic metallic/glass specular highlight sweep position and alpha envelope.
 */
export function specularSweepX(
  frame: number,
  startFrame: number,
  duration: number,
  spanWidth: number,
): {x: number; alpha: number; active: boolean} {
  if (!Number.isFinite(frame) || !Number.isFinite(startFrame) || !Number.isFinite(duration) || !Number.isFinite(spanWidth)) {
    throw new Error(`Invalid specularSweepX params`);
  }
  if (duration <= 0) return {x: -spanWidth, alpha: 0, active: false};
  if (frame < startFrame || frame > startFrame + duration) {
    return {x: frame < startFrame ? -spanWidth * 0.4 : spanWidth * 1.4, alpha: 0, active: false};
  }
  const raw = seg(frame, startFrame, startFrame + duration);
  const p = EASE.glide(raw);
  const x = -spanWidth * 0.35 + spanWidth * 1.7 * p;
  const alpha = clamp01(Math.sin(Math.PI * raw));
  return {x, alpha, active: true};
}

/**
 * Pure dynamic accordion split-screen viewport solver from non-negative pane weights.
 */
export function splitPaneRects(
  weights: readonly number[],
  bounds: LayoutRect,
  gap = 16,
  orientation: 'horizontal' | 'vertical' = 'horizontal',
): LayoutRect[] {
  if (weights.length === 0) return [];
  if (!Number.isFinite(gap) || gap < 0) {
    throw new Error(`splitPaneRects requires non-negative finite gap, got ${gap}`);
  }
  const totalWeight = weights.reduce((acc, w) => acc + Math.max(0, w), 0);
  if (!Number.isFinite(totalWeight) || totalWeight <= 1e-6) {
    throw new Error('splitPaneRects requires positive weight sum');
  }
  const n = weights.length;
  const totalGap = gap * Math.max(0, n - 1);
  const avail = (orientation === 'horizontal' ? bounds.w : bounds.h) - totalGap;
  const out: LayoutRect[] = [];
  let cursor = orientation === 'horizontal' ? bounds.x : bounds.y;
  for (let i = 0; i < n; i++) {
    const frac = Math.max(0, weights[i]) / totalWeight;
    const span = Math.max(0, avail * frac);
    if (orientation === 'horizontal') {
      out.push({x: cursor, y: bounds.y, w: span, h: bounds.h, r: bounds.r});
    } else {
      out.push({x: bounds.x, y: cursor, w: bounds.w, h: span, r: bounds.r});
    }
    cursor += span + gap;
  }
  return out;
}

/**
 * Pure deterministic R/G/B chromatic aberration vector offset tuples.
 */
export function chromaticShiftOffsets(
  intensity: number,
  angleDeg = 0,
): {rx: number; ry: number; gx: number; gy: number; bx: number; by: number} {
  if (!Number.isFinite(intensity) || !Number.isFinite(angleDeg)) {
    throw new Error(`Invalid chromaticShiftOffsets params: intensity=${intensity}, angleDeg=${angleDeg}`);
  }
  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.cos(rad) * intensity;
  const dy = Math.sin(rad) * intensity;
  return {
    rx: dx,
    ry: dy,
    gx: 0,
    gy: 0,
    bx: -dx,
    by: -dy,
  };
}

export interface IrisBladeSpec {
  index: number;
  points: string;
  pivotX: number;
  pivotY: number;
  angleDeg: number;
}

/**
 * Pure deterministic N-blade mechanical camera aperture polygon geometry.
 */
export function irisBladeTransforms(
  openProgress: number,
  bladeCount: number,
  cx: number,
  cy: number,
  radius: number,
): IrisBladeSpec[] {
  if (!Number.isInteger(bladeCount) || bladeCount < 3) {
    throw new Error(`irisBladeTransforms requires integer bladeCount >= 3, got ${bladeCount}`);
  }
  if (!Number.isFinite(radius) || radius <= 0) {
    throw new Error(`irisBladeTransforms requires positive finite radius, got ${radius}`);
  }
  const open = clamp01(openProgress);
  const out: IrisBladeSpec[] = [];
  const bladeSwingDeg = open * 52;
  const stepAngle = (2 * Math.PI) / bladeCount;
  const outerR = radius * 1.38;
  const pivotR = radius * 1.02;

  for (let i = 0; i < bladeCount; i++) {
    const baseTheta = i * stepAngle;
    const px = cx + Math.cos(baseTheta) * pivotR;
    const py = cy + Math.sin(baseTheta) * pivotR;
    const sweepRad = (bladeSwingDeg * Math.PI) / 180;
    const t0 = baseTheta - 0.15 + sweepRad;
    const t1 = baseTheta + stepAngle * 1.18 + sweepRad;
    const innerR = radius * (0.04 + 0.92 * open);

    const p1x = cx + Math.cos(baseTheta - 0.25) * outerR;
    const p1y = cy + Math.sin(baseTheta - 0.25) * outerR;
    const p2x = cx + Math.cos(baseTheta + stepAngle * 1.05) * outerR;
    const p2y = cy + Math.sin(baseTheta + stepAngle * 1.05) * outerR;
    const p3x = cx + Math.cos(t1) * innerR;
    const p3y = cy + Math.sin(t1) * innerR;
    const p4x = cx + Math.cos(t0) * Math.max(4, innerR * 0.65);
    const p4y = cy + Math.sin(t0) * Math.max(4, innerR * 0.65);

    out.push({
      index: i,
      points: `${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)} ${p4x.toFixed(1)},${p4y.toFixed(1)}`,
      pivotX: px,
      pivotY: py,
      angleDeg: (baseTheta * 180) / Math.PI + bladeSwingDeg,
    });
  }
  return out;
}

export interface AnamorphicFlareSpec {
  streakX: number;
  streakY: number;
  streakW: number;
  streakH: number;
  coreRadius: number;
  alpha: number;
  ghosts: ReadonlyArray<{x: number; y: number; r: number; alpha: number}>;
}

/**
 * Pure deterministic horizontal anamorphic optical streak and ghost-ring descriptors.
 */
export function anamorphicFlareLayers(
  cx: number,
  cy: number,
  intensity: number,
  width: number,
): AnamorphicFlareSpec {
  if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(width) || width <= 0) {
    throw new Error(`Invalid anamorphicFlareLayers params: cx=${cx}, cy=${cy}, width=${width}`);
  }
  const amp = clamp01(intensity);
  const streakW = width * (0.45 + 0.72 * amp);
  const streakH = 3 + 12 * amp;
  const ghosts = [-0.28, -0.14, 0.16, 0.34].map((offset, idx) => ({
    x: cx + offset * width * 0.42,
    y: cy + (idx % 2 === 0 ? -1 : 1) * 4 * amp,
    r: 18 + idx * 14,
    alpha: amp * (0.22 - idx * 0.035),
  }));
  return {
    streakX: cx - streakW * 0.5,
    streakY: cy - streakH * 0.5,
    streakW,
    streakH,
    coreRadius: 34 + 58 * amp,
    alpha: amp,
    ghosts,
  };
}
