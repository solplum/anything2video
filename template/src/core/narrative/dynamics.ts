import type {CameraState} from '../camera';
import type {EaseFn} from '../motion';
import {clamp01, seg} from '../time';

function positiveFinite(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be finite and > 0, got ${value}`);
  }
  return value;
}

function finite(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be finite, got ${value}`);
  }
  return value;
}

/** Asymmetric power-in curve (t^exponent) for rapid dive/approach acceleration. */
export function powerIn(exponent = 3): EaseFn {
  const n = positiveFinite(exponent, 'powerIn.exponent');
  return (t: number): number => Math.pow(clamp01(t), n);
}

/** Asymmetric power-out curve (1 - (1 - t)^exponent) for snappy arrival and settle. */
export function powerOut(exponent = 3): EaseFn {
  const n = positiveFinite(exponent, 'powerOut.exponent');
  return (t: number): number => 1 - Math.pow(1 - clamp01(t), n);
}

/** Frame-based asymmetric rush curve over [f0, f1]: slow build then explosive surge. */
export function rushCurve(frame: number, f0: number, f1: number, exponent = 3): number {
  finite(frame, 'rushCurve.frame');
  return powerIn(exponent)(seg(frame, f0, f1));
}

/** Frame-based snap-out curve over [f0, f1]: immediate burst decelerating cleanly into hold. */
export function snapOutCurve(frame: number, f0: number, f1: number, exponent = 3): number {
  finite(frame, 'snapOutCurve.frame');
  return powerOut(exponent)(seg(frame, f0, f1));
}

/** Damped sinusoidal structural recoil (models fast kinetic bounce after impact). */
export function impactKick(
  frame: number,
  atFrame: number,
  opts: {
    readonly halfLifeFrames?: number;
    readonly freqRad?: number;
    readonly maxFrames?: number;
  } = {}
): number {
  finite(frame, 'impactKick.frame');
  finite(atFrame, 'impactKick.atFrame');
  const halfLife = positiveFinite(opts.halfLifeFrames ?? 4.8, 'impactKick.halfLifeFrames');
  const freqRad = positiveFinite(opts.freqRad ?? 0.98, 'impactKick.freqRad');
  const maxFrames = positiveFinite(opts.maxFrames ?? halfLife * 5.2, 'impactKick.maxFrames');
  const dt = frame - atFrame;
  if (dt <= 0 || dt >= maxFrames) return 0;
  return Math.exp((-Math.LN2 * dt) / halfLife) * Math.sin(freqRad * dt);
}

/** Symmetrical Gaussian energy pulse peaked at `atFrame` (for flashes, radial blur bursts, and impact accents). */
export function energyPulse(frame: number, atFrame: number, widthFrames = 4.2): number {
  finite(frame, 'energyPulse.frame');
  finite(atFrame, 'energyPulse.atFrame');
  const w = positiveFinite(widthFrames, 'energyPulse.widthFrames');
  const d = (frame - atFrame) / w;
  if (Math.abs(d) > 4.5) return 0;
  return Math.exp(-(d * d));
}

export interface ImpactImpulseSpec {
  readonly impactFrame: number;
  readonly strength?: number;
  readonly zoomPeak?: number;
  readonly halfLifeFrames?: number;
  readonly maxFrames?: number;
  readonly ampXRatio?: number;
  readonly ampYRatio?: number;
  readonly rotDeg?: number;
  readonly freqX?: number;
  readonly freqY?: number;
  readonly freqRot?: number;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
}

export interface ImpactImpulseState {
  readonly active: boolean;
  readonly dx: number;
  readonly dy: number;
  readonly rotationDeg: number;
  readonly zoomFactor: number;
  readonly intensity: number;
}

/**
 * Evaluate high-tension camera impact punch at `frame`.
 * Frame 0 hits peak zoom punch and fast decoupled X/Y/rotation decay scaled to viewport size.
 */
export function evalImpactImpulse(frame: number, spec: ImpactImpulseSpec): ImpactImpulseState {
  finite(frame, 'evalImpactImpulse.frame');
  finite(spec.impactFrame, 'ImpactImpulseSpec.impactFrame');
  const strength = Math.max(0, finite(spec.strength ?? 1, 'ImpactImpulseSpec.strength'));
  const zoomPeak = finite(spec.zoomPeak ?? 0.052, 'ImpactImpulseSpec.zoomPeak');
  const halfLife = positiveFinite(spec.halfLifeFrames ?? 3.1, 'ImpactImpulseSpec.halfLifeFrames');
  const maxFrames = positiveFinite(spec.maxFrames ?? 22, 'ImpactImpulseSpec.maxFrames');
  const vw = positiveFinite(spec.viewportWidth ?? 1920, 'ImpactImpulseSpec.viewportWidth');
  const vh = positiveFinite(spec.viewportHeight ?? 1080, 'ImpactImpulseSpec.viewportHeight');
  const ampX = (spec.ampXRatio ?? 0.011) * Math.min(vw, vh * 1.35);
  const ampY = (spec.ampYRatio ?? 0.029) * Math.min(vh, vw * 0.95);
  const rotDeg = finite(spec.rotDeg ?? 1.18, 'ImpactImpulseSpec.rotDeg');

  const dt = frame - spec.impactFrame;
  if (dt < 0 || dt > maxFrames || strength <= 0) {
    return {active: false, dx: 0, dy: 0, rotationDeg: 0, zoomFactor: 1, intensity: 0};
  }

  const env = strength * Math.exp((-Math.LN2 * dt) / halfLife);
  const freqX = spec.freqX ?? 1.75;
  const freqY = spec.freqY ?? 1.14;
  const freqRot = spec.freqRot ?? 1.04;

  // Frame 0 starts cleanly on peak zoom + slight lateral impulse, then oscillates rapidly to zero.
  const dx = ampX * env * Math.sin(dt * freqX + 0.35);
  const dy = ampY * env * Math.cos(dt * freqY);
  const rotationDeg = rotDeg * env * Math.sin(dt * freqRot + 0.25);
  const zoomFactor = 1 + zoomPeak * env;

  return {
    active: env > 0.004,
    dx,
    dy,
    rotationDeg,
    zoomFactor,
    intensity: clamp01(env),
  };
}

/** Compose an impact impulse onto a base camera state without mutating the input. */
export function composeImpact(camera: CameraState, impulse: ImpactImpulseState): CameraState {
  if (!impulse.active) return camera;
  return {
    cx: camera.cx + impulse.dx,
    cy: camera.cy + impulse.dy,
    zoom: camera.zoom * impulse.zoomFactor,
    rot: (camera.rot ?? 0) + impulse.rotationDeg,
  };
}

export interface ActionShotSpec {
  readonly id: string;
  readonly phase: string;
  readonly fromFrame: number;
  readonly toFrame: number;
}

export interface EvaluatedActionShot<T extends ActionShotSpec = ActionShotSpec> {
  readonly shot: T;
  readonly index: number;
  readonly localFrame: number;
  readonly durationFrames: number;
  readonly progress: number;
}

/** Validate contiguous 1-based Beat -> Shot -> Action frame windows and resolve the active shot. */
export function evalActionShot<T extends ActionShotSpec>(
  frame: number,
  shots: readonly T[]
): EvaluatedActionShot<T> {
  finite(frame, 'evalActionShot.frame');
  if (!Array.isArray(shots) || shots.length === 0) {
    throw new Error('evalActionShot requires a non-empty shot array');
  }
  const seen = new Set<string>();
  let expectedFrom = 1;
  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (!s || typeof s.id !== 'string' || !s.id.trim()) {
      throw new Error(`ActionShot #${i} requires a non-empty id`);
    }
    if (seen.has(s.id)) {
      throw new Error(`Duplicate ActionShot id "${s.id}"`);
    }
    seen.add(s.id);
    if (!Number.isInteger(s.fromFrame) || !Number.isInteger(s.toFrame) || s.toFrame < s.fromFrame) {
      throw new Error(`ActionShot "${s.id}" has invalid span [${s.fromFrame}, ${s.toFrame}]`);
    }
    if (s.fromFrame !== expectedFrom) {
      throw new Error(`ActionShot "${s.id}" must start at frame ${expectedFrom}, got ${s.fromFrame}`);
    }
    expectedFrom = s.toFrame + 1;
  }

  let idx = shots.length - 1;
  if (frame <= shots[0].fromFrame) {
    idx = 0;
  } else {
    for (let i = 0; i < shots.length; i++) {
      if (frame <= shots[i].toFrame) {
        idx = i;
        break;
      }
    }
  }
  const shot = shots[idx];
  const clamped = Math.min(shot.toFrame, Math.max(shot.fromFrame, frame));
  const durationFrames = shot.toFrame - shot.fromFrame + 1;
  const span = shot.toFrame - shot.fromFrame;
  return {
    shot,
    index: idx,
    localFrame: clamped - shot.fromFrame,
    durationFrames,
    progress: span <= 0 ? 1 : clamp01((clamped - shot.fromFrame) / span),
  };
}
