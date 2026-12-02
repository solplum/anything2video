import {clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, smooth} from './time';

export interface CameraState {
  cx: number;
  cy: number;
  zoom: number;
  rot?: number;
}

export type CameraEase = 'inOutCubic' | 'outCubic' | 'outExpo' | 'smooth' | 'linear' | 'cut';

export interface CameraKeyframe extends CameraState {
  frame: number;
  ease?: CameraEase;
}

function positive(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) throw new Error(`Camera ${label} must be finite and positive`);
  return value;
}

export function zlerp(z0: number, z1: number, p: number): number {
  positive(z0, 'zoom');
  positive(z1, 'zoom');
  if (p <= 0) return z0;
  if (p >= 1) return z1;
  return Math.exp((1 - p) * Math.log(z0) + p * Math.log(z1));
}

export function coverZoom(radius: number, width = 1920, height = 1080): number {
  return Math.hypot(width / 2, height / 2) / positive(radius, 'radius');
}

function applyEase(p: number, ease: CameraEase = 'inOutCubic'): number {
  switch (ease) {
    case 'cut':
      return p >= 1 ? 1 : 0;
    case 'linear':
      return clamp01(p);
    case 'outCubic':
      return easeOutCubic(p);
    case 'outExpo':
      return easeOutExpo(p);
    case 'smooth':
      return smooth(p);
    case 'inOutCubic':
    default:
      return easeInOutCubic(p);
  }
}

type PreparedTrack = {
  sorted: CameraKeyframe[];
  source: {key: CameraKeyframe; frame: number; zoom: number}[];
};
const tracks = new WeakMap<readonly CameraKeyframe[], PreparedTrack>();

function prepareTrack(keys: readonly CameraKeyframe[]) {
  const cached = tracks.get(keys);
  if (
    cached &&
    cached.source.length === keys.length &&
    cached.source.every(({key, frame, zoom}, i) => key === keys[i] && key.frame === frame && key.zoom === zoom)
  )
    return cached.sorted;
  if (keys.length === 0) throw new Error('cameraAt requires at least one keyframe');
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  sorted.forEach((key, i) => {
    positive(key.zoom, 'zoom');
    if (!Number.isFinite(key.frame) || (i && key.frame === sorted[i - 1].frame))
      throw new Error(`Invalid or duplicate camera key at ${key.frame}`);
  });
  tracks.set(keys, {sorted, source: keys.map((key) => ({key, frame: key.frame, zoom: key.zoom}))});
  return sorted;
}

export function cameraAt(frame: number, keys: readonly CameraKeyframe[]): CameraState {
  const sorted = prepareTrack(keys);
  if (frame <= sorted[0].frame) {
    return {cx: sorted[0].cx, cy: sorted[0].cy, zoom: sorted[0].zoom, rot: sorted[0].rot ?? 0};
  }
  const last = sorted[sorted.length - 1];
  if (frame >= last.frame) {
    return {cx: last.cx, cy: last.cy, zoom: last.zoom, rot: last.rot ?? 0};
  }

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const rawP = (frame - a.frame) / (b.frame - a.frame);
      const p = applyEase(rawP, b.ease ?? 'inOutCubic');
      return {
        cx: a.cx + (b.cx - a.cx) * p,
        cy: a.cy + (b.cy - a.cy) * p,
        zoom: zlerp(a.zoom, b.zoom, p),
        rot: (a.rot ?? 0) + ((b.rot ?? 0) - (a.rot ?? 0)) * p,
      };
    }
  }
  return {cx: last.cx, cy: last.cy, zoom: last.zoom, rot: last.rot ?? 0};
}

export function worldToScreen(
  wx: number,
  wy: number,
  cam: CameraState,
  width = 1920,
  height = 1080
): [number, number] {
  positive(cam.zoom, 'zoom');
  const dx = (wx - cam.cx) * cam.zoom;
  const dy = (wy - cam.cy) * cam.zoom;
  const rad = ((cam.rot ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [width / 2 + dx * cos - dy * sin, height / 2 + dx * sin + dy * cos];
}

export function projectRectToScreen(
  [left, top, right, bottom]: [number, number, number, number],
  cam?: CameraState,
  width = 1920,
  height = 1080
): [number, number, number, number] {
  if (!cam) return [Math.floor(left), Math.floor(top), Math.ceil(right), Math.ceil(bottom)];
  const corners = [
    worldToScreen(left, top, cam, width, height), worldToScreen(right, top, cam, width, height),
    worldToScreen(left, bottom, cam, width, height), worldToScreen(right, bottom, cam, width, height),
  ];
  const xs = corners.map(([x]) => x);
  const ys = corners.map(([, y]) => y);
  return [Math.floor(Math.min(...xs)), Math.floor(Math.min(...ys)), Math.ceil(Math.max(...xs)), Math.ceil(Math.max(...ys))];
}

export function screenToWorld(
  sx: number,
  sy: number,
  cam: CameraState,
  width = 1920,
  height = 1080
): [number, number] {
  const dx = sx - width / 2;
  const dy = sy - height / 2;
  const rad = -((cam.rot ?? 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const rx = dx * cos - dy * sin;
  const ry = dx * sin + dy * cos;
  const z = positive(cam.zoom, 'zoom');
  return [cam.cx + rx / z, cam.cy + ry / z];
}

export function cameraCssTransform(cam: CameraState, width = 1920, height = 1080): string {
  const rot = cam.rot ? ` rotate(${cam.rot.toFixed(4)}deg)` : '';
  return `translate(${(width / 2).toFixed(2)}px, ${(height / 2).toFixed(2)}px)${rot} scale(${positive(cam.zoom, 'zoom')}) translate(${(-cam.cx).toFixed(2)}px, ${(-cam.cy).toFixed(2)}px)`;
}

export function applyCanvasCamera(
  ctx: CanvasRenderingContext2D,
  cam: CameraState,
  width = 1920,
  height = 1080
): void {
  positive(cam.zoom, 'zoom');
  ctx.translate(width / 2, height / 2);
  if (cam.rot) ctx.rotate((cam.rot * Math.PI) / 180);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.cx, -cam.cy);
}
