import {clamp01, seg} from '../time';
import {powerIn, powerOut} from './dynamics';

export type FlybyDirection = 'left-to-right' | 'right-to-left' | 'bottom-to-top' | 'top-to-bottom';
export type FlybyPhase = 'before' | 'enter' | 'peak' | 'exit' | 'after';

export interface FlybySpec {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly width?: number;
  readonly height?: number;
  readonly direction?: FlybyDirection;
  readonly peakScale?: number;
  readonly minScale?: number;
  readonly cutMarginFrames?: number;
}

export interface FlybyState {
  readonly active: boolean;
  readonly phase: FlybyPhase;
  readonly progress: number;
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly velocityPxPerFrame: number;
  readonly coverage: number;
  readonly cutSafe: boolean;
}

/**
 * Evaluate a fast foreground silhouette flyby (typically 6-14 frames) across the viewport.
 * Peak scale & coverage coincide at mid-crossing, exposing a 1-3f `cutSafe` occlusion window.
 */
export function evalFlyby(frame: number, spec: FlybySpec): FlybyState {
  if (!Number.isFinite(frame)) throw new Error(`evalFlyby frame must be finite, got ${frame}`);
  if (!Number.isInteger(spec.fromFrame) || !Number.isInteger(spec.toFrame) || spec.toFrame <= spec.fromFrame) {
    throw new Error(`FlybySpec requires integer fromFrame < toFrame, got [${spec.fromFrame}, ${spec.toFrame}]`);
  }
  const width = spec.width ?? 1920;
  const height = spec.height ?? 1080;
  const dir: FlybyDirection = spec.direction ?? 'right-to-left';
  const minScale = spec.minScale ?? 0.72;
  const peakScale = spec.peakScale ?? 3.85;
  const cutMargin = Math.max(0.5, spec.cutMarginFrames ?? 1.25);

  if (frame < spec.fromFrame) {
    return {
      active: false,
      phase: 'before',
      progress: 0,
      x: dir === 'left-to-right' ? -width * 0.45 : dir === 'right-to-left' ? width * 1.45 : width * 0.5,
      y: dir === 'top-to-bottom' ? -height * 0.45 : dir === 'bottom-to-top' ? height * 1.45 : height * 0.5,
      scale: minScale,
      velocityPxPerFrame: 0,
      coverage: 0,
      cutSafe: false,
    };
  }
  if (frame > spec.toFrame) {
    return {
      active: false,
      phase: 'after',
      progress: 1,
      x: dir === 'left-to-right' ? width * 1.45 : dir === 'right-to-left' ? -width * 0.45 : width * 0.5,
      y: dir === 'top-to-bottom' ? height * 1.45 : dir === 'bottom-to-top' ? -height * 0.45 : height * 0.5,
      scale: minScale,
      velocityPxPerFrame: 0,
      coverage: 0,
      cutSafe: false,
    };
  }

  const rawP = seg(frame, spec.fromFrame, spec.toFrame);
  // Subtle S-accel through center so peak crossing is crisp and never lingers in front of subject.
  const travel = rawP < 0.5 ? 0.5 * powerIn(1.35)(rawP * 2) : 0.5 + 0.5 * powerOut(1.35)((rawP - 0.5) * 2);
  const posAt = (u: number): [number, number] => {
    const t = u < 0.5 ? 0.5 * powerIn(1.35)(u * 2) : 0.5 + 0.5 * powerOut(1.35)((u - 0.5) * 2);
    if (dir === 'left-to-right') return [-width * 0.42 + width * 1.84 * t, height * 0.52];
    if (dir === 'right-to-left') return [width * 1.42 - width * 1.84 * t, height * 0.52];
    if (dir === 'top-to-bottom') return [width * 0.5, -height * 0.42 + height * 1.84 * t];
    return [width * 0.5, height * 1.42 - height * 1.84 * t];
  };
  const [x, y] = posAt(rawP);
  const span = spec.toFrame - spec.fromFrame;
  const [px, py] = posAt(clamp01(rawP - 1 / span));
  const velocityPxPerFrame = Math.hypot(x - px, y - py);

  const bell = Math.exp(-Math.pow((rawP - 0.5) / 0.24, 2));
  const scale = minScale + (peakScale - minScale) * bell;
  const coverage = clamp01(Math.exp(-Math.pow((rawP - 0.5) / 0.19, 2)));
  const midFrame = 0.5 * (spec.fromFrame + spec.toFrame);
  const cutSafe = Math.abs(frame - midFrame) <= cutMargin;
  const phase: FlybyPhase = cutSafe ? 'peak' : travel < 0.5 ? 'enter' : 'exit';

  return {
    active: true,
    phase,
    progress: travel,
    x,
    y,
    scale,
    velocityPxPerFrame,
    coverage,
    cutSafe,
  };
}

export interface SweepWipeSpec {
  readonly cutFrame: number;
  readonly leadFrames?: number;
  readonly trailFrames?: number;
  readonly direction?: FlybyDirection;
  readonly width?: number;
  readonly height?: number;
}

export interface SweepWipeState {
  readonly active: boolean;
  readonly progress: number;
  readonly leadPos: number;
  readonly coverFrom: number;
  readonly coverTo: number;
  readonly coverage: number;
  readonly cutActive: boolean;
  readonly flashIntensity: number;
}

/**
 * Evaluate a momentum-driven directional wipe (foam wall, pillar, cloud surge) centered around `cutFrame`.
 * Guarantees complete coverage across `cutFrame` so the underlying scene can swap invisibly.
 */
export function evalSweepWipe(frame: number, spec: SweepWipeSpec): SweepWipeState {
  if (!Number.isFinite(frame)) throw new Error(`evalSweepWipe frame must be finite, got ${frame}`);
  if (!Number.isFinite(spec.cutFrame)) throw new Error(`SweepWipeSpec.cutFrame must be finite`);
  const leadFrames = Math.max(4, spec.leadFrames ?? 12);
  const trailFrames = Math.max(4, spec.trailFrames ?? 12);
  const dir: FlybyDirection = spec.direction ?? 'left-to-right';
  const width = spec.width ?? 1920;
  const height = spec.height ?? 1080;
  const axisLen = dir === 'left-to-right' || dir === 'right-to-left' ? width : height;
  const start = spec.cutFrame - leadFrames;
  const end = spec.cutFrame + trailFrames;
  const minEdge = -40;
  const maxEdge = axisLen + 40;
  const forward = dir === 'left-to-right' || dir === 'top-to-bottom';

  if (frame < start || frame > end) {
    const before = frame < start;
    const inactivePos = before ? (forward ? minEdge : maxEdge) : forward ? maxEdge : minEdge;
    return {
      active: false,
      progress: before ? 0 : 1,
      leadPos: inactivePos,
      coverFrom: inactivePos,
      coverTo: inactivePos,
      coverage: 0,
      cutActive: !before,
      flashIntensity: 0,
    };
  }

  // Normalize both halves around cutFrame so p=0.5 reaches exact 100% opaque coverage at cutFrame
  const p =
    frame <= spec.cutFrame
      ? 0.5 * seg(frame, start, spec.cutFrame)
      : 0.5 + 0.5 * seg(frame, spec.cutFrame, end);

  let leadPos: number;
  let coverFrom: number;
  let coverTo: number;
  if (p <= 0.5) {
    const k = p * 2;
    if (forward) {
      leadPos = minEdge + (maxEdge - minEdge) * k;
      coverFrom = minEdge;
      coverTo = leadPos;
    } else {
      leadPos = maxEdge - (maxEdge - minEdge) * k;
      coverFrom = leadPos;
      coverTo = maxEdge;
    }
  } else {
    const k = (p - 0.5) * 2;
    if (forward) {
      leadPos = minEdge + (maxEdge - minEdge) * k;
      coverFrom = leadPos;
      coverTo = maxEdge;
    } else {
      leadPos = maxEdge - (maxEdge - minEdge) * k;
      coverFrom = minEdge;
      coverTo = leadPos;
    }
  }

  const spanCoverage = clamp01((coverTo - coverFrom) / axisLen);
  const dCut = (frame - spec.cutFrame) / 2.6;
  const flashIntensity = Math.exp(-(dCut * dCut));

  return {
    active: true,
    progress: p,
    leadPos,
    coverFrom,
    coverTo,
    coverage: spanCoverage,
    cutActive: frame >= spec.cutFrame,
    flashIntensity,
  };
}
