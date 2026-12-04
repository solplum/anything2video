import {fbm1} from './motion';
import {clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, seg, smooth} from './time';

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

export interface CameraPathKey extends CameraState {
  frame: number;
  /** True stops camera velocity at this keyframe; false/omitted passes smoothly through. */
  hold?: boolean;
  /** Optional damped overshoot (0..0.05) upon arriving at a hold keyframe. */
  settle?: number;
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

interface HermiteChannel {
  vals: number[];
  tangents: number[];
}

interface PreparedCameraPath {
  sorted: CameraPathKey[];
  source: {key: CameraPathKey; frame: number; zoom: number; hold?: boolean; settle?: number}[];
  frames: number[];
  cx: HermiteChannel;
  cy: HermiteChannel;
  lnZoom: HermiteChannel;
  rot: HermiteChannel;
}

const pathTracks = new WeakMap<readonly CameraPathKey[], PreparedCameraPath>();

function buildHermiteChannel(frames: number[], vals: number[], holds: boolean[]): HermiteChannel {
  const n = frames.length;
  const tangents = new Array<number>(n).fill(0);
  if (n <= 1) return {vals, tangents};

  const deltas = new Array<number>(n - 1);
  for (let k = 0; k < n - 1; k++) {
    deltas[k] = (vals[k + 1] - vals[k]) / (frames[k + 1] - frames[k]);
  }

  for (let i = 0; i < n; i++) {
    if (holds[i]) {
      tangents[i] = 0;
    } else if (i === 0) {
      tangents[i] = deltas[0];
    } else if (i === n - 1) {
      tangents[i] = deltas[n - 2];
    } else {
      tangents[i] = (vals[i + 1] - vals[i - 1]) / (frames[i + 1] - frames[i - 1]);
    }
  }

  for (let i = 1; i < n - 1; i++) {
    if (deltas[i - 1] * deltas[i] <= 0) tangents[i] = 0;
  }

  for (let k = 0; k < n - 1; k++) {
    const d = deltas[k];
    if (d === 0) {
      tangents[k] = 0;
      tangents[k + 1] = 0;
      continue;
    }
    let a = Math.max(0, tangents[k] / d);
    let b = Math.max(0, tangents[k + 1] / d);
    const mag = Math.hypot(a, b);
    if (mag > 3) {
      const tau = 3 / mag;
      a *= tau;
      b *= tau;
    }
    tangents[k] = a * d;
    tangents[k + 1] = b * d;
  }

  return {vals, tangents};
}

function preparePathTrack(keys: readonly CameraPathKey[]): PreparedCameraPath {
  const cached = pathTracks.get(keys);
  if (
    cached &&
    cached.source.length === keys.length &&
    cached.source.every(
      ({key, frame, zoom, hold, settle}, i) =>
        key === keys[i] && key.frame === frame && key.zoom === zoom && key.hold === hold && key.settle === settle
    )
  ) {
    return cached;
  }
  if (keys.length === 0) throw new Error('cameraPath requires at least one keyframe');
  const sorted = [...keys].sort((a, b) => a.frame - b.frame);
  sorted.forEach((key, i) => {
    positive(key.zoom, 'zoom');
    if (!Number.isFinite(key.frame) || (i && key.frame === sorted[i - 1].frame)) {
      throw new Error(`Invalid or duplicate camera key at ${key.frame}`);
    }
    if (key.settle !== undefined && (!Number.isFinite(key.settle) || key.settle < 0 || key.settle > 0.2)) {
      throw new Error(`Camera settle must be within [0, 0.2], got ${key.settle}`);
    }
  });
  const frames = sorted.map((k) => k.frame);
  const holds = sorted.map((k) => Boolean(k.hold));
  const prepared: PreparedCameraPath = {
    sorted,
    source: keys.map((key) => ({key, frame: key.frame, zoom: key.zoom, hold: key.hold, settle: key.settle})),
    frames,
    cx: buildHermiteChannel(frames, sorted.map((k) => k.cx), holds),
    cy: buildHermiteChannel(frames, sorted.map((k) => k.cy), holds),
    lnZoom: buildHermiteChannel(frames, sorted.map((k) => Math.log(k.zoom)), holds),
    rot: buildHermiteChannel(frames, sorted.map((k) => k.rot ?? 0), holds),
  };
  pathTracks.set(keys, prepared);
  return prepared;
}

function evalHermite(ch: HermiteChannel, frames: number[], segIdx: number, frame: number): number {
  const t0 = frames[segIdx];
  const t1 = frames[segIdx + 1];
  const h = t1 - t0;
  const s = (frame - t0) / h;
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  return h00 * ch.vals[segIdx] + h10 * h * ch.tangents[segIdx] + h01 * ch.vals[segIdx + 1] + h11 * h * ch.tangents[segIdx + 1];
}

function evalHoldSettle(sorted: CameraPathKey[], holdIdx: number, frame: number, fps = 30): number {
  const key = sorted[holdIdx];
  if (holdIdx <= 0 || !key.hold || !key.settle || frame <= key.frame) return 0;
  const sec = (frame - key.frame) / fps;
  if (sec > 1.5) return 0;
  const f = 2.8;
  const zeta = 0.6;
  const w = 2 * Math.PI * f;
  const wd = w * Math.sqrt(1 - zeta * zeta);
  let fade = 1;
  if (holdIdx < sorted.length - 1) {
    const nextF = sorted[holdIdx + 1].frame;
    fade = 1 - seg(frame, Math.max(key.frame + 1, nextF - 6), nextF);
  }
  // Peak of e^(-zeta*w*t)*sin(wd*t) is ~0.45, so 2.2 * settle peaks near settle * delta.
  return 2.2 * key.settle * Math.exp(-zeta * w * sec) * Math.sin(wd * sec) * fade;
}

/**
 * Continuous cubic-Hermite camera trajectory with Fritsch-Carlson monotonicity.
 * Pass keys preserve C1 velocity continuity; `hold: true` keys decelerate to rest.
 */
export function cameraPath(frame: number, keys: readonly CameraPathKey[], fps = 30): CameraState {
  const p = preparePathTrack(keys);
  const {sorted, frames} = p;
  if (frame <= frames[0]) {
    return {cx: sorted[0].cx, cy: sorted[0].cy, zoom: sorted[0].zoom, rot: sorted[0].rot ?? 0};
  }
  const lastIdx = sorted.length - 1;
  if (frame >= frames[lastIdx]) {
    const k = sorted[lastIdx];
    const s = evalHoldSettle(sorted, lastIdx, frame, fps);
    if (s === 0) return {cx: k.cx, cy: k.cy, zoom: k.zoom, rot: k.rot ?? 0};
    const prev = sorted[lastIdx - 1];
    return {
      cx: k.cx + (k.cx - prev.cx) * s,
      cy: k.cy + (k.cy - prev.cy) * s,
      zoom: Math.exp(Math.log(k.zoom) + Math.log(k.zoom / prev.zoom) * s),
      rot: (k.rot ?? 0) + ((k.rot ?? 0) - (prev.rot ?? 0)) * s,
    };
  }

  let segIdx = 0;
  for (let i = 0; i < sorted.length - 1; i++) {
    if (frame >= frames[i] && frame <= frames[i + 1]) {
      segIdx = i;
      break;
    }
  }
  let cx = evalHermite(p.cx, frames, segIdx, frame);
  let cy = evalHermite(p.cy, frames, segIdx, frame);
  let lz = evalHermite(p.lnZoom, frames, segIdx, frame);
  let rot = evalHermite(p.rot, frames, segIdx, frame);

  const s = evalHoldSettle(sorted, segIdx, frame, fps);
  if (s !== 0) {
    const prev = sorted[segIdx - 1];
    const curr = sorted[segIdx];
    cx += (curr.cx - prev.cx) * s;
    cy += (curr.cy - prev.cy) * s;
    lz += Math.log(curr.zoom / prev.zoom) * s;
    rot += ((curr.rot ?? 0) - (prev.rot ?? 0)) * s;
  }

  return {cx, cy, zoom: Math.exp(lz), rot};
}

export function handheld(
  seed: number | string,
  frame: number,
  opts: {amp?: number; rotDeg?: number; freq?: number; fps?: number} = {}
): {dx: number; dy: number; rot: number} {
  const {amp = 5, rotDeg = 0.35, freq = 0.42, fps = 30} = opts;
  const t = (frame / fps) * freq;
  return {
    dx: fbm1(`${seed}:hhx`, t, 3) * amp,
    dy: fbm1(`${seed}:hhy`, t + 19.1, 3) * amp,
    rot: fbm1(`${seed}:hhr`, t + 41.7, 2) * rotDeg,
  };
}

export function withHandheld(
  cam: CameraState,
  seed: number | string,
  frame: number,
  opts?: {amp?: number; rotDeg?: number; freq?: number; fps?: number}
): CameraState {
  const hh = handheld(seed, frame, opts);
  return {
    cx: cam.cx + hh.dx,
    cy: cam.cy + hh.dy,
    zoom: cam.zoom,
    rot: (cam.rot ?? 0) + hh.rot,
  };
}

export function cameraPathVelocity(
  frame: number,
  keys: readonly CameraPathKey[],
  fps = 30
): {vx: number; vy: number; vZoom: number; vRot: number; speed: number} {
  const a = cameraPath(frame - 0.5, keys, fps);
  const b = cameraPath(frame + 0.5, keys, fps);
  const vx = b.cx - a.cx;
  const vy = b.cy - a.cy;
  const vZoom = b.zoom - a.zoom;
  const vRot = (b.rot ?? 0) - (a.rot ?? 0);
  return {vx, vy, vZoom, vRot, speed: Math.hypot(vx, vy)};
}
