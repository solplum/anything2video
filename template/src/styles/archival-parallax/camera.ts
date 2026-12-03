import {easeInOutCubic, easeOutCubic, easeOutExpo, seg, smooth} from '../../core/time';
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
