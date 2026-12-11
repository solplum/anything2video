import {EASE} from './motion';
import {clamp01, seg} from './time';
import type {BeatGrid} from './types';

export type BeatCueKind = 'downbeat' | 'beat';

export interface BeatSyncOptions {
  kind?: BeatCueKind;
  minGapFrames?: number;
  sourceOffsetSec?: number;
  fps?: number;
}

export interface BeatHitState {
  hasGrid: boolean;
  cueFrames: readonly number[];
  activeIndex: number;
  lastCueFrame: number | null;
  nextCueFrame: number | null;
  framesSinceCue: number;
  pulse: number;
}

export interface BeatSegmentState {
  index: number;
  segmentStart: number;
  segmentEnd: number;
  segmentLocal: number;
  segmentLength: number;
  segmentProgress: number;
  boundaries: readonly number[];
  gridLocked: boolean;
}

export interface BeatBoundariesResult {
  boundaries: readonly number[];
  gridLocked: boolean;
}

export interface BeatHitFrameResult {
  frame: number;
  gridLocked: boolean;
}

function assertValidSpan(startFrame: number, endFrame: number, label: string): void {
  if (!Number.isFinite(startFrame) || !Number.isFinite(endFrame) || startFrame > endFrame) {
    throw new Error(`${label} requires finite startFrame <= endFrame, got [${startFrame}, ${endFrame}]`);
  }
}

function assertValidTimingOpts(fps: number, minGapFrames: number, sourceOffsetSec: number, label: string): void {
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new Error(`${label} requires positive finite fps, got ${fps}`);
  }
  if (!Number.isInteger(minGapFrames) || minGapFrames < 1) {
    throw new Error(`${label} requires integer minGapFrames >= 1, got ${minGapFrames}`);
  }
  if (!Number.isFinite(sourceOffsetSec)) {
    throw new Error(`${label} requires finite sourceOffsetSec, got ${sourceOffsetSec}`);
  }
}

export function extractBeatFrames(
  beatGrid: BeatGrid | null | undefined,
  startFrame: number,
  endFrame: number,
  opts: BeatSyncOptions = {},
): number[] {
  assertValidSpan(startFrame, endFrame, 'extractBeatFrames');
  const fps = opts.fps ?? 30;
  const minGapFrames = opts.minGapFrames ?? 1;
  const sourceOffsetSec = opts.sourceOffsetSec ?? 0;
  const kind = opts.kind ?? 'downbeat';
  assertValidTimingOpts(fps, minGapFrames, sourceOffsetSec, 'extractBeatFrames');
  if (!beatGrid) return [];

  const rawSec = kind === 'beat' ? beatGrid.beats_s : beatGrid.downbeats_s;
  if (!Array.isArray(rawSec) || rawSec.length === 0) return [];

  const sorted = rawSec
    .map((s) => {
      if (!Number.isFinite(s) || s < 0) {
        throw new Error(`extractBeatFrames received invalid beat time: ${s}`);
      }
      return Math.round((s - sourceOffsetSec) * fps) + 1;
    })
    .filter((f) => f >= startFrame && f <= endFrame)
    .sort((a, b) => a - b);

  const out: number[] = [];
  for (const f of sorted) {
    if (out.length === 0 || f - out[out.length - 1] >= minGapFrames) {
      out.push(f);
    }
  }
  return out;
}

function selectOptimalMonotonicCues(
  candidates: readonly number[],
  targets: readonly number[],
  startFrame: number,
  endFrame: number,
  minGap: number,
): number[] | null {
  const m = targets.length;
  const n = candidates.length;
  if (m === 0) return [];
  if (n < m) return null;

  const validTail = candidates.map((c) => endFrame - c + 1 >= minGap);
  const inf = Number.POSITIVE_INFINITY;
  const dp = Array.from({length: m}, () => new Float64Array(n).fill(inf));
  const prev = Array.from({length: m}, () => new Int32Array(n).fill(-1));

  for (let j = 0; j < n; j++) {
    if (candidates[j] - startFrame >= minGap && (m > 1 || validTail[j])) {
      dp[0][j] = Math.abs(candidates[j] - targets[0]);
    }
  }

  for (let k = 1; k < m; k++) {
    for (let j = k; j < n; j++) {
      if (k === m - 1 && !validTail[j]) continue;
      let bestCost = inf;
      let bestPrev = -1;
      for (let i = k - 1; i < j; i++) {
        if (!Number.isFinite(dp[k - 1][i])) continue;
        if (candidates[j] - candidates[i] < minGap) continue;
        const cost = dp[k - 1][i] + Math.abs(candidates[j] - targets[k]);
        if (cost < bestCost) {
          bestCost = cost;
          bestPrev = i;
        }
      }
      dp[k][j] = bestCost;
      prev[k][j] = bestPrev;
    }
  }

  let endCost = inf;
  let endIdx = -1;
  for (let j = m - 1; j < n; j++) {
    if ((m > 1 || validTail[j]) && dp[m - 1][j] < endCost) {
      endCost = dp[m - 1][j];
      endIdx = j;
    }
  }
  if (endIdx === -1) return null;

  const picked = new Array<number>(m);
  let cur = endIdx;
  for (let k = m - 1; k >= 0; k--) {
    picked[k] = candidates[cur];
    cur = prev[k][cur];
  }
  return picked;
}

export function pickBeatBoundaries(
  beatGrid: BeatGrid | null | undefined,
  startFrame: number,
  endFrame: number,
  count: number,
  opts: Omit<BeatSyncOptions, 'kind'> & {kind?: BeatCueKind | 'auto'; strictGrid?: boolean} = {},
): BeatBoundariesResult {
  assertValidSpan(startFrame, endFrame, 'pickBeatBoundaries');
  if (!Number.isInteger(count) || count < 1) {
    throw new Error(`pickBeatBoundaries requires integer count >= 1, got ${count}`);
  }
  const fps = opts.fps ?? 30;
  const sourceOffsetSec = opts.sourceOffsetSec ?? 0;
  const span = endFrame - startFrame + 1;
  if (count > span) {
    throw new Error(`pickBeatBoundaries requires count (${count}) <= inclusive frame span (${span})`);
  }
  const defaultMinGap = Math.max(1, Math.min(Math.floor(span / count), Math.max(8, Math.floor(span / (count * 2.5)))));
  const minGap = opts.minGapFrames ?? defaultMinGap;
  assertValidTimingOpts(fps, minGap, sourceOffsetSec, 'pickBeatBoundaries');

  if (count === 1) {
    return {boundaries: [startFrame], gridLocked: Boolean(beatGrid)};
  }

  const evenFallback = Array.from({length: count}, (_, k) => startFrame + Math.round((k * span) / count));
  if (!beatGrid) {
    if (opts.strictGrid) {
      throw new Error(`pickBeatBoundaries(strictGrid) requires a beatGrid for ${count} segments`);
    }
    return {boundaries: evenFallback, gridLocked: false};
  }

  const targets = Array.from({length: count - 1}, (_, idx) => startFrame + Math.round(((idx + 1) * span) / count));
  const mode = opts.kind ?? 'auto';
  const channels: BeatCueKind[] = mode === 'auto' ? ['downbeat', 'beat'] : [mode];

  for (const ch of channels) {
    const rawCands = extractBeatFrames(beatGrid, startFrame, endFrame, {
      kind: ch,
      minGapFrames: 1,
      sourceOffsetSec,
      fps,
    }).filter((f) => f >= startFrame + minGap && f <= endFrame - minGap + 1);
    const picked = selectOptimalMonotonicCues(rawCands, targets, startFrame, endFrame, minGap);
    if (picked) {
      return {boundaries: [startFrame, ...picked], gridLocked: true};
    }
  }

  if (opts.strictGrid) {
    throw new Error(
      `pickBeatBoundaries could not lock ${count} segments within [${startFrame}, ${endFrame}] (minGap=${minGap})`,
    );
  }

  const fallbackPool = extractBeatFrames(beatGrid, startFrame, endFrame, {
    kind: mode === 'beat' ? 'beat' : 'downbeat',
    minGapFrames: 1,
    sourceOffsetSec,
    fps,
  });
  const anyCues =
    fallbackPool.length > 0
      ? fallbackPool
      : extractBeatFrames(beatGrid, startFrame, endFrame, {
          kind: 'beat',
          minGapFrames: 1,
          sourceOffsetSec,
          fps,
        });

  if (anyCues.length > 0) {
    const partial = [...evenFallback];
    for (let k = 1; k < count; k++) {
      const prev = partial[k - 1];
      const nextFloor = k === count - 1 ? endFrame - minGap + 1 : evenFallback[k + 1] - minGap;
      let best = partial[k];
      let bestDist = Infinity;
      for (const c of anyCues) {
        if (c - prev < minGap || c > nextFloor) continue;
        const d = Math.abs(c - partial[k]);
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      partial[k] = best;
    }
    return {boundaries: partial, gridLocked: false};
  }

  return {boundaries: evenFallback, gridLocked: false};
}

export function evalBeatSegment(
  frame: number,
  startFrame: number,
  endFrame: number,
  count: number,
  beatGrid: BeatGrid | null | undefined,
  opts: Omit<BeatSyncOptions, 'kind'> & {kind?: BeatCueKind | 'auto'; strictGrid?: boolean} = {},
): BeatSegmentState {
  if (!Number.isFinite(frame)) {
    throw new Error(`evalBeatSegment requires finite frame, got ${frame}`);
  }
  const {boundaries, gridLocked} = pickBeatBoundaries(beatGrid, startFrame, endFrame, count, opts);
  const clampedFrame = Math.min(endFrame, Math.max(startFrame, frame));
  let index = boundaries.length - 1;
  for (let i = 0; i < boundaries.length; i++) {
    const nextStart = i + 1 < boundaries.length ? boundaries[i + 1] : endFrame + 1;
    if (clampedFrame >= boundaries[i] && clampedFrame < nextStart) {
      index = i;
      break;
    }
  }
  const segmentStart = boundaries[index];
  const segmentEnd = index + 1 < boundaries.length ? boundaries[index + 1] - 1 : endFrame;
  const segmentLength = Math.max(1, segmentEnd - segmentStart + 1);
  const segmentLocal = Math.max(0, clampedFrame - segmentStart);
  const segmentProgress = clamp01(segmentLocal / Math.max(1, segmentLength - 1));
  return {
    index,
    segmentStart,
    segmentEnd,
    segmentLocal,
    segmentLength,
    segmentProgress,
    boundaries,
    gridLocked,
  };
}

export function pickBeatHitFrame(
  beatGrid: BeatGrid | null | undefined,
  startFrame: number,
  endFrame: number,
  targetFraction = 0.54,
  opts: Omit<BeatSyncOptions, 'kind'> & {kind?: BeatCueKind | 'auto'; marginFrames?: number} = {},
): BeatHitFrameResult {
  assertValidSpan(startFrame, endFrame, 'pickBeatHitFrame');
  if (!Number.isFinite(targetFraction)) {
    throw new Error(`pickBeatHitFrame requires finite targetFraction, got ${targetFraction}`);
  }
  const span = endFrame - startFrame;
  const ideal = Math.round(startFrame + span * clamp01(targetFraction));
  if (!beatGrid) {
    return {frame: ideal, gridLocked: false};
  }

  const margin = opts.marginFrames ?? Math.min(18, Math.max(6, Math.floor(span * 0.12)));
  if (!Number.isFinite(margin) || margin < 0) {
    throw new Error(`pickBeatHitFrame requires non-negative marginFrames, got ${margin}`);
  }
  const lo = Math.min(endFrame, startFrame + margin);
  const hi = Math.max(lo, endFrame - margin);
  const mode = opts.kind ?? 'auto';
  const channels: BeatCueKind[] = mode === 'auto' ? ['downbeat', 'beat'] : [mode];

  for (const ch of channels) {
    const cues = extractBeatFrames(beatGrid, lo, hi, {
      kind: ch,
      minGapFrames: 1,
      sourceOffsetSec: opts.sourceOffsetSec,
      fps: opts.fps,
    });
    if (cues.length > 0) {
      let best = cues[0];
      let bestDist = Math.abs(cues[0] - ideal);
      for (let i = 1; i < cues.length; i++) {
        const d = Math.abs(cues[i] - ideal);
        if (d < bestDist) {
          bestDist = d;
          best = cues[i];
        }
      }
      return {frame: best, gridLocked: true};
    }
  }
  return {frame: ideal, gridLocked: false};
}

export function evalBeatPulse(
  frame: number,
  startFrame: number,
  endFrame: number,
  beatGrid: BeatGrid | null | undefined,
  opts: BeatSyncOptions & {decayFrames?: number} = {},
): BeatHitState {
  if (!Number.isFinite(frame)) {
    throw new Error(`evalBeatPulse requires finite frame, got ${frame}`);
  }
  const decayFrames = opts.decayFrames ?? 9;
  if (!Number.isFinite(decayFrames) || decayFrames <= 0) {
    throw new Error(`evalBeatPulse requires positive decayFrames, got ${decayFrames}`);
  }
  const cueFrames = extractBeatFrames(beatGrid, startFrame, endFrame, {
    kind: opts.kind ?? 'beat',
    minGapFrames: opts.minGapFrames ?? 1,
    sourceOffsetSec: opts.sourceOffsetSec,
    fps: opts.fps,
  });
  if (cueFrames.length === 0) {
    return {
      hasGrid: false,
      cueFrames,
      activeIndex: -1,
      lastCueFrame: null,
      nextCueFrame: null,
      framesSinceCue: Number.POSITIVE_INFINITY,
      pulse: 0,
    };
  }

  let activeIndex = -1;
  for (let i = 0; i < cueFrames.length; i++) {
    if (cueFrames[i] <= frame) activeIndex = i;
    else break;
  }
  const lastCueFrame = activeIndex >= 0 ? cueFrames[activeIndex] : null;
  const nextCueFrame = activeIndex + 1 < cueFrames.length ? cueFrames[activeIndex + 1] : null;
  const framesSinceCue = lastCueFrame === null ? Number.POSITIVE_INFINITY : frame - lastCueFrame;
  const pulse =
    framesSinceCue <= decayFrames
      ? framesSinceCue === 0
        ? 1
        : Math.exp((-3.2 * framesSinceCue) / decayFrames)
      : 0;

  return {
    hasGrid: true,
    cueFrames,
    activeIndex,
    lastCueFrame,
    nextCueFrame,
    framesSinceCue,
    pulse: clamp01(pulse),
  };
}

export function evalAccordionWeights(
  frame: number,
  startFrame: number,
  endFrame: number,
  presets: readonly (readonly number[])[],
  beatGrid: BeatGrid | null | undefined,
  opts: Omit<BeatSyncOptions, 'kind'> & {kind?: BeatCueKind | 'auto'; transitionFrames?: number} = {},
): {weights: number[]; boundaries: readonly number[]; activeIndex: number; gridLocked: boolean} {
  if (presets.length === 0) {
    throw new Error('evalAccordionWeights requires at least one weight preset');
  }
  const cols = presets[0].length;
  if (cols === 0 || presets.some((p) => p.length !== cols)) {
    throw new Error('evalAccordionWeights requires non-empty equal-length weight presets');
  }
  const transitionFrames = opts.transitionFrames ?? 12;
  if (!Number.isFinite(transitionFrames) || transitionFrames < 0) {
    throw new Error(`evalAccordionWeights requires non-negative transitionFrames, got ${transitionFrames}`);
  }
  const segState = evalBeatSegment(frame, startFrame, endFrame, presets.length, beatGrid, opts);
  const idx = segState.index;
  if (idx === 0 || transitionFrames === 0) {
    return {
      weights: [...presets[idx]],
      boundaries: segState.boundaries,
      activeIndex: idx,
      gridLocked: segState.gridLocked,
    };
  }
  const p = EASE.emphasizedDecel(seg(frame, segState.segmentStart, segState.segmentStart + transitionFrames));
  const from = presets[idx - 1];
  const to = presets[idx];
  const weights = to.map((v, col) => from[col] + (v - from[col]) * p);
  return {
    weights,
    boundaries: segState.boundaries,
    activeIndex: idx,
    gridLocked: segState.gridLocked,
  };
}
