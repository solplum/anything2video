import {clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, seg, smooth} from '../../core/time';
import {zlerp} from '../../core/camera';

export type MultiplaneCameraState = {
  cx: number;
  cy: number;
  zoom: number;
  dollyZ?: number;
  tilt?: number;
};

export type MultiplaneKeyframe = MultiplaneCameraState & {
  frame: number;
  ease?: 'inOutCubic' | 'outCubic' | 'outExpo' | 'smooth' | 'linear' | 'cut';
};

export type PlaneBox = readonly [left: number, top: number, right: number, bottom: number];

const easing = {
  inOutCubic: easeInOutCubic,
  outCubic: easeOutCubic,
  outExpo: easeOutExpo,
  smooth,
  linear: (p: number) => p,
  cut: (p: number) => Number(p === 1),
};

function cameraState({cx, cy, zoom, dollyZ = 0, tilt = 0}: MultiplaneCameraState) {
  if (![cx, cy, zoom, dollyZ, tilt].every(Number.isFinite) || zoom <= 0 || Math.abs(tilt) >= 90) {
    throw new Error('Multiplane camera requires finite values, positive zoom, and tilt between -90° and 90°');
  }
  return {cx, cy, zoom, dollyZ, tilt};
}

export function multiplaneCameraAt(frame: number, keyframes: readonly MultiplaneKeyframe[]): MultiplaneCameraState {
  if (!Number.isFinite(frame) || !keyframes.length) {
    throw new Error('multiplaneCameraAt requires a finite frame and at least one keyframe');
  }
  const keys = [...keyframes].sort((a, b) => a.frame - b.frame);
  const states = keys.map((key, i) => {
    if (!Number.isFinite(key.frame) || key.frame === keys[i - 1]?.frame) {
      throw new Error(`Invalid or duplicate multiplane camera key at ${key.frame}`);
    }
    return cameraState(key);
  });
  const end = keys.findIndex((key) => frame <= key.frame);
  if (end < 0) return states[states.length - 1];
  if (end === 0) return states[0];

  const a = states[end - 1];
  const b = states[end];
  const p = easing[keys[end].ease ?? 'inOutCubic'](seg(frame, keys[end - 1].frame, keys[end].frame));
  return {
    cx: a.cx + (b.cx - a.cx) * p,
    cy: a.cy + (b.cy - a.cy) * p,
    zoom: zlerp(a.zoom, b.zoom, p),
    dollyZ: a.dollyZ + (b.dollyZ - a.dollyZ) * p,
    tilt: a.tilt + (b.tilt - a.tilt) * p,
  };
}

export function planeTransform(cam: MultiplaneCameraState, depth: number, width: number, height: number) {
  if (![depth, width, height].every(Number.isFinite) || depth < 0 || width <= 0 || height <= 0) {
    throw new Error('planeTransform requires non-negative depth and positive viewport dimensions');
  }
  const {cx, cy, zoom, dollyZ, tilt} = cameraState(cam);
  const midX = width / 2;
  const midY = height / 2;
  const scale = Math.exp((Math.log(zoom) + dollyZ) * depth);
  const panX = (cx - midX) * depth;
  const panY = (cy - midY - Math.tan(tilt * Math.PI / 180) * midY) * depth;
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new Error('Multiplane camera zoom and dolly put the plane outside the supported scale range');
  }
  return {
    translateX: midX - (midX + panX) * scale,
    translateY: midY - (midY + panY) * scale,
    scale,
  };
}

function hermiteMonotone(y0: number, y1: number, y2: number, y3: number, t: number): number {
  const slope = (prev: number, curr: number, next: number) => {
    const d0 = curr - prev;
    const d1 = next - curr;
    if (d0 * d1 <= 0) return 0;
    const avg = 0.5 * (d0 + d1);
    const lim = 2 * Math.min(Math.abs(d0), Math.abs(d1));
    return Math.sign(avg) * Math.min(Math.abs(avg), lim);
  };
  const m1 = slope(y0, y1, y2);
  const m2 = slope(y1, y2, y3);
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;
  return h00 * y1 + h10 * m1 + h01 * y2 + h11 * m2;
}

/**
 * Continuous C1 monotone-clamped Hermite multiplane camera interpolation so interior
 * landmarks glide smoothly without velocity stalls or framing/crop overshoot (honors `ease: 'cut'`).
 */
export function multiplanePathAt(frame: number, keyframes: readonly MultiplaneKeyframe[]): MultiplaneCameraState {
  if (!Number.isFinite(frame) || !keyframes.length) {
    throw new Error('multiplanePathAt requires a finite frame and at least one keyframe');
  }
  const keys = [...keyframes].sort((a, b) => a.frame - b.frame);
  const states = keys.map((key, i) => {
    if (!Number.isFinite(key.frame) || key.frame === keys[i - 1]?.frame) {
      throw new Error(`Invalid or duplicate multiplane camera key at ${key.frame}`);
    }
    return cameraState(key);
  });
  const end = keys.findIndex((key) => frame <= key.frame);
  if (end < 0) return states[states.length - 1];
  if (end === 0) return states[0];
  if (keys[end].ease === 'cut') return states[end - 1];

  const t = clamp01(seg(frame, keys[end - 1].frame, keys[end].frame));
  const i0 = Math.max(0, end - 2);
  const i1 = end - 1;
  const i2 = end;
  const i3 = Math.min(states.length - 1, end + 1);
  const s0 = states[i0];
  const s1 = states[i1];
  const s2 = states[i2];
  const s3 = states[i3];

  const logZoom = hermiteMonotone(Math.log(s0.zoom), Math.log(s1.zoom), Math.log(s2.zoom), Math.log(s3.zoom), t);
  return {
    cx: hermiteMonotone(s0.cx, s1.cx, s2.cx, s3.cx, t),
    cy: hermiteMonotone(s0.cy, s1.cy, s2.cy, s3.cy, t),
    zoom: Math.max(0.2, Math.exp(logZoom)),
    dollyZ: hermiteMonotone(s0.dollyZ, s1.dollyZ, s2.dollyZ, s3.dollyZ, t),
    tilt: Math.max(-85, Math.min(85, hermiteMonotone(s0.tilt, s1.tilt, s2.tilt, s3.tilt, t))),
  };
}

export function projectPlaneBox(
  [left, top, right, bottom]: PlaneBox,
  cam: MultiplaneCameraState,
  depth: number,
  width: number,
  height: number,
): [number, number, number, number] {
  const {translateX, translateY, scale} = planeTransform(cam, depth, width, height);
  return [
    Math.floor(translateX + left * scale), Math.floor(translateY + top * scale),
    Math.ceil(translateX + right * scale), Math.ceil(translateY + bottom * scale),
  ];
}
