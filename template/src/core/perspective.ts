import {clamp01, seg} from './time';
import {powerIn, powerOut} from './narrative/dynamics';

export interface DepthCamera {
  readonly cx: number;
  readonly cy: number;
  readonly focal: number;
  readonly zCam: number;
  readonly zNear: number;
  readonly maxScale: number;
  readonly rollDeg?: number;
  readonly altitude?: number;
  readonly driftX?: number;
}

export interface DepthPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ProjectedPoint {
  readonly sx: number;
  readonly sy: number;
  readonly scale: number;
  readonly depth: number;
  readonly visible: boolean;
}

function assertPositive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be finite and > 0, got ${value}`);
  }
  return value;
}

/**
 * Project a 3D corridor coordinate (x lateral, y vertical relative to altitude, z depth index)
 * onto 2D screen coordinates with strict near-plane clamping to avoid flip or scale blowup.
 */
export function projectDepth(point: DepthPoint, cam: DepthCamera): ProjectedPoint {
  assertPositive(cam.focal, 'DepthCamera.focal');
  assertPositive(cam.zNear, 'DepthCamera.zNear');
  assertPositive(cam.maxScale, 'DepthCamera.maxScale');

  const rawDepth = point.z - cam.zCam;
  const visible = rawDepth >= cam.zNear;
  const depth = Math.max(cam.zNear, rawDepth);
  const scale = Math.min(cam.maxScale, cam.focal / depth);
  const xLocal = point.x + (cam.driftX ?? 0);
  const yLocal = point.y + (cam.altitude ?? 0);

  return {
    sx: cam.cx + xLocal * scale,
    sy: cam.cy + yLocal * scale,
    scale,
    depth: rawDepth,
    visible,
  };
}

/**
 * Clip a 3D line segment against the camera near plane `z = minZ` so behind-camera
 * anchors (such as backward cable stays) stay geometrically true instead of flipping across screen.
 */
export function clipSegmentToDepth(
  a: DepthPoint,
  b: DepthPoint,
  minZ: number
): readonly [DepthPoint, DepthPoint] | null {
  const da = a.z - minZ;
  const db = b.z - minZ;
  if (da < 0 && db < 0) return null;
  if (da >= 0 && db >= 0) return [a, b];
  const t = da / (da - db);
  const hit: DepthPoint = {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: minZ,
  };
  return da < 0 ? [hit, b] : [a, hit];
}

export interface DepthTrackSpec {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly startZ?: number;
  readonly baseSpeedPerSec?: number;
  readonly rushStartRatio?: number;
  readonly rushExtraZ?: number;
  readonly cx?: number;
  readonly cy?: number;
  readonly width?: number;
  readonly height?: number;
  readonly focal?: number;
  readonly zNear?: number;
  readonly maxScale?: number;
  readonly altitudeBase?: number;
  readonly altitudeAmp?: number;
  readonly driftAmp?: number;
  readonly rollAmpDeg?: number;
  readonly fps?: number;
}

export interface DepthTrackState {
  readonly camera: DepthCamera;
  readonly progress: number;
  readonly speedScalar: number;
}

/**
 * Evaluate a high-speed perspective corridor camera track with organic sway, banking roll,
 * and an end-of-shot rush acceleration burst that drives radial speed blur and wind lines.
 */
export function evalDepthTrack(frame: number, spec: DepthTrackSpec): DepthTrackState {
  if (!Number.isFinite(frame)) throw new Error(`evalDepthTrack frame must be finite, got ${frame}`);
  if (!Number.isInteger(spec.fromFrame) || !Number.isInteger(spec.toFrame) || spec.toFrame <= spec.fromFrame) {
    throw new Error(`DepthTrackSpec requires integer fromFrame < toFrame, got [${spec.fromFrame}, ${spec.toFrame}]`);
  }
  const fps = assertPositive(spec.fps ?? 30, 'DepthTrackSpec.fps');
  const startZ = spec.startZ ?? 0;
  const baseSpeed = spec.baseSpeedPerSec ?? 3.4;
  const rushRatio = clamp01(spec.rushStartRatio ?? 0.72);
  const rushExtra = spec.rushExtraZ ?? 5.4;
  const width = spec.width ?? 1920;
  const height = spec.height ?? 1080;
  const cxBase = spec.cx ?? width * 0.5;
  const cyBase = spec.cy ?? height * 0.41;
  // Focal is expressed in z-depth units normalized to 1080p so screen-unit lateral coordinates project cleanly.
  const focal = spec.focal ?? (Math.min(width, height) / 1080) * 1.26;
  const zNear = spec.zNear ?? 0.22;
  const maxScale = spec.maxScale ?? 8.5;
  const altBase = spec.altitudeBase ?? 315;
  const altAmp = spec.altitudeAmp ?? 175;
  const driftAmp = spec.driftAmp ?? 145;
  const rollAmpDeg = spec.rollAmpDeg ?? 4.8;

  const p = seg(frame, spec.fromFrame, spec.toFrame);
  const clampedFrame = Math.max(spec.fromFrame, Math.min(spec.toFrame, frame));
  const dtSec = (clampedFrame - spec.fromFrame) / fps;
  const rushP = rushRatio < 1 ? clamp01((p - rushRatio) / (1 - rushRatio)) : 0;
  const rushCurve = powerIn(3)(rushP);

  const zCam = startZ + dtSec * baseSpeed + 0.55 * Math.sin(dtSec * 2.1) + rushExtra * rushCurve;
  const altDip = Math.sin(p * Math.PI * 2.2) * altAmp * powerOut(2)(p) + rushCurve * altAmp * 1.65;
  const altitude = altBase + altDip;
  const cx = cxBase + Math.sin(dtSec * 1.56) * (width * 0.085);
  const cy = cyBase + Math.cos(dtSec * 2.95) * (height * 0.032);
  const driftX = Math.sin(dtSec * 2.19 + 0.2) * driftAmp;
  const rollDeg = Math.sin(dtSec * 2.27) * rollAmpDeg;

  const speedScalar = clamp01(0.32 + 0.35 * Math.abs(Math.sin(dtSec * 1.3)) + 0.65 * rushCurve);

  return {
    camera: {
      cx,
      cy,
      focal,
      zCam,
      zNear,
      maxScale,
      rollDeg,
      altitude,
      driftX,
    },
    progress: p,
    speedScalar,
  };
}

/** Return inclusive back-to-front integer depth indices for painter's-algorithm corridor rendering. */
export function visibleDepthRange(
  cam: DepthCamera,
  maxAheadUnits = 84,
  behindUnits = 0
): {readonly zMin: number; readonly zMax: number} {
  const zMin = Math.floor(cam.zCam - behindUnits);
  const zMax = Math.ceil(cam.zCam + maxAheadUnits);
  return {zMin, zMax};
}
