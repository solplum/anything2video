import {fbm1, EASE} from '../motion';
import {type CameraEase, type CameraState, zlerp} from '../camera';
import {clamp01, easeInOutCubic, easeOutCubic, easeOutExpo, smooth} from '../time';

export type ShotScale = 'extreme-wide' | 'wide' | 'medium' | 'close-up' | 'extreme-close';

export type ShotMotion =
  | {
      readonly kind: 'push';
      readonly toZoom: number;
      readonly toCx?: number;
      readonly toCy?: number;
    }
  | {
      readonly kind: 'pull';
      readonly toZoom: number;
      readonly toCx?: number;
      readonly toCy?: number;
    }
  | {
      readonly kind: 'track';
      readonly toCx: number;
      readonly toCy?: number;
      readonly toZoom?: number;
    }
  | {
      readonly kind: 'hold-drift';
      readonly amp?: number;
      readonly rotDeg?: number;
      readonly freq?: number;
      readonly seed?: string;
    };

export interface StoryShot {
  readonly id: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly scale: ShotScale;
  readonly cx: number;
  readonly cy: number;
  readonly zoom: number;
  readonly rot?: number;
  readonly motion?: ShotMotion;
  readonly cutMode?: 'cut' | 'ease';
  readonly transitionFrames?: number;
  readonly ease?: CameraEase;
}

export interface CameraShakeSpec {
  readonly impactFrame: number;
  readonly durationFrames?: number;
  readonly ampX?: number;
  readonly ampY?: number;
  readonly rotDeg?: number;
  readonly seed?: string;
}

export interface EvaluatedShot {
  readonly shotId: string;
  readonly shotIndex: number;
  readonly scale: ShotScale;
  readonly localFrame: number;
  readonly progress: number;
  readonly camera: CameraState;
}

function assertFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite, got ${value}`);
  return value;
}

function assertPositive(value: number, label: string): number {
  assertFinite(value, label);
  if (value <= 0) throw new Error(`${label} must be > 0, got ${value}`);
  return value;
}

function applyShotEase(p: number, ease: CameraEase = 'inOutCubic'): number {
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

function validateShots(shots: readonly StoryShot[]): void {
  if (!Array.isArray(shots) || shots.length === 0) {
    throw new Error('evaluateShotTrack requires at least one StoryShot');
  }
  const seenIds = new Set<string>();
  let prevTo = -Infinity;
  for (const [idx, shot] of shots.entries()) {
    if (!shot || typeof shot.id !== 'string' || !shot.id.trim()) {
      throw new Error(`StoryShot #${idx} requires a non-empty id`);
    }
    if (seenIds.has(shot.id)) {
      throw new Error(`Duplicate StoryShot id "${shot.id}"`);
    }
    seenIds.add(shot.id);
    if (!Number.isInteger(shot.fromFrame) || !Number.isInteger(shot.toFrame) || shot.fromFrame > shot.toFrame) {
      throw new Error(`StoryShot "${shot.id}" has invalid frame range [${shot.fromFrame}, ${shot.toFrame}]`);
    }
    if (shot.fromFrame <= prevTo) {
      throw new Error(`StoryShot "${shot.id}" overlaps or is out of order (fromFrame=${shot.fromFrame} <= prev toFrame=${prevTo})`);
    }
    prevTo = shot.toFrame;
    assertFinite(shot.cx, `StoryShot "${shot.id}".cx`);
    assertFinite(shot.cy, `StoryShot "${shot.id}".cy`);
    assertPositive(shot.zoom, `StoryShot "${shot.id}".zoom`);
    if (shot.rot !== undefined) assertFinite(shot.rot, `StoryShot "${shot.id}".rot`);
    if (shot.transitionFrames !== undefined) {
      assertFinite(shot.transitionFrames, `StoryShot "${shot.id}".transitionFrames`);
      if (shot.transitionFrames < 0) {
        throw new Error(`StoryShot "${shot.id}".transitionFrames must be >= 0`);
      }
    }
    if (shot.motion) {
      const m = shot.motion;
      if (m.kind === 'push' || m.kind === 'pull') {
        assertPositive(m.toZoom, `StoryShot "${shot.id}".motion.toZoom`);
        if (m.toCx !== undefined) assertFinite(m.toCx, `StoryShot "${shot.id}".motion.toCx`);
        if (m.toCy !== undefined) assertFinite(m.toCy, `StoryShot "${shot.id}".motion.toCy`);
      } else if (m.kind === 'track') {
        assertFinite(m.toCx, `StoryShot "${shot.id}".motion.toCx`);
        if (m.toCy !== undefined) assertFinite(m.toCy, `StoryShot "${shot.id}".motion.toCy`);
        if (m.toZoom !== undefined) assertPositive(m.toZoom, `StoryShot "${shot.id}".motion.toZoom`);
      } else if (m.kind === 'hold-drift') {
        if (m.amp !== undefined) assertFinite(m.amp, `StoryShot "${shot.id}".motion.amp`);
        if (m.rotDeg !== undefined) assertFinite(m.rotDeg, `StoryShot "${shot.id}".motion.rotDeg`);
        if (m.freq !== undefined) assertPositive(m.freq, `StoryShot "${shot.id}".motion.freq`);
      }
    }
  }
}

function validateShakes(shakes: readonly CameraShakeSpec[]): void {
  for (const [idx, s] of shakes.entries()) {
    assertFinite(s.impactFrame, `CameraShakeSpec #${idx}.impactFrame`);
    if (s.durationFrames !== undefined) assertPositive(s.durationFrames, `CameraShakeSpec #${idx}.durationFrames`);
    if (s.ampX !== undefined) assertFinite(s.ampX, `CameraShakeSpec #${idx}.ampX`);
    if (s.ampY !== undefined) assertFinite(s.ampY, `CameraShakeSpec #${idx}.ampY`);
    if (s.rotDeg !== undefined) assertFinite(s.rotDeg, `CameraShakeSpec #${idx}.rotDeg`);
  }
}

function evalRawShotCamera(shot: StoryShot, frame: number, fps: number): CameraState {
  const span = shot.toFrame - shot.fromFrame;
  const rawP = span <= 0 ? 1 : clamp01((frame - shot.fromFrame) / span);
  const p = applyShotEase(rawP, shot.ease ?? 'inOutCubic');
  const baseRot = shot.rot ?? 0;
  const motion = shot.motion;

  if (!motion) {
    return {cx: shot.cx, cy: shot.cy, zoom: shot.zoom, rot: baseRot};
  }
  if (motion.kind === 'push' || motion.kind === 'pull') {
    const toCx = motion.toCx ?? shot.cx;
    const toCy = motion.toCy ?? shot.cy;
    return {
      cx: shot.cx + (toCx - shot.cx) * p,
      cy: shot.cy + (toCy - shot.cy) * p,
      zoom: zlerp(shot.zoom, motion.toZoom, p),
      rot: baseRot,
    };
  }
  if (motion.kind === 'track') {
    const toCy = motion.toCy ?? shot.cy;
    const toZoom = motion.toZoom ?? shot.zoom;
    return {
      cx: shot.cx + (motion.toCx - shot.cx) * p,
      cy: shot.cy + (toCy - shot.cy) * p,
      zoom: zlerp(shot.zoom, toZoom, p),
      rot: baseRot,
    };
  }
  const amp = motion.amp ?? 7;
  const rotDeg = motion.rotDeg ?? 0.28;
  const freq = motion.freq ?? 0.36;
  const seed = motion.seed ?? shot.id;
  const t = ((frame - shot.fromFrame) / fps) * freq;
  const envelope = Math.sin(clamp01(rawP) * Math.PI);
  return {
    cx: shot.cx + fbm1(`${seed}:cx`, t, 3) * amp * (0.35 + 0.65 * envelope),
    cy: shot.cy + fbm1(`${seed}:cy`, t + 17.3, 3) * amp * (0.35 + 0.65 * envelope),
    zoom: shot.zoom,
    rot: baseRot + fbm1(`${seed}:rot`, t + 31.9, 2) * rotDeg,
  };
}

export function evaluateShotTrack(
  frame: number,
  shots: readonly StoryShot[],
  shakes: readonly CameraShakeSpec[] = [],
  fps = 30
): EvaluatedShot {
  assertFinite(frame, 'frame');
  assertPositive(fps, 'fps');
  validateShots(shots);
  validateShakes(shakes);

  let shotIndex = shots.length - 1;
  if (frame <= shots[0].fromFrame) {
    shotIndex = 0;
  } else {
    for (let i = 0; i < shots.length; i++) {
      if (frame <= shots[i].toFrame) {
        shotIndex = i;
        break;
      }
    }
  }

  const shot = shots[shotIndex];
  const clampedFrame = Math.min(shot.toFrame, Math.max(shot.fromFrame, frame));
  const span = shot.toFrame - shot.fromFrame;
  const progress = span <= 0 ? 1 : clamp01((clampedFrame - shot.fromFrame) / span);
  let cam = evalRawShotCamera(shot, clampedFrame, fps);

  if (shotIndex > 0 && shot.cutMode === 'ease') {
    const transFrames = shot.transitionFrames ?? 12;
    if (transFrames > 0 && clampedFrame < shot.fromFrame + transFrames) {
      const prev = shots[shotIndex - 1];
      const prevEnd = evalRawShotCamera(prev, prev.toFrame, fps);
      const blend = EASE.standard((clampedFrame - shot.fromFrame) / transFrames);
      cam = {
        cx: prevEnd.cx + (cam.cx - prevEnd.cx) * blend,
        cy: prevEnd.cy + (cam.cy - prevEnd.cy) * blend,
        zoom: zlerp(prevEnd.zoom, cam.zoom, blend),
        rot: (prevEnd.rot ?? 0) + ((cam.rot ?? 0) - (prevEnd.rot ?? 0)) * blend,
      };
    }
  }

  let shakeDx = 0;
  let shakeDy = 0;
  let shakeRot = 0;
  for (const s of shakes) {
    const dur = s.durationFrames ?? 14;
    if (frame >= s.impactFrame && frame < s.impactFrame + dur) {
      const elapsed = frame - s.impactFrame;
      const u = elapsed / dur;
      const decay = Math.exp(-u * 6.2) * (1 - u);
      const seed = s.seed ?? `shake-${s.impactFrame}`;
      const waveX = Math.cos(elapsed * 1.9) * 0.65 + fbm1(`${seed}:sx`, elapsed * 0.55, 2) * 0.35;
      const waveY = Math.sin(elapsed * 2.3 + 0.7) * 0.65 + fbm1(`${seed}:sy`, elapsed * 0.55 + 9.1, 2) * 0.35;
      shakeDx += waveX * (s.ampX ?? 16) * decay;
      shakeDy += waveY * (s.ampY ?? 12) * decay;
      shakeRot += Math.sin(elapsed * 1.7 + 0.4) * (s.rotDeg ?? 0.9) * decay;
    }
  }

  return {
    shotId: shot.id,
    shotIndex,
    scale: shot.scale,
    localFrame: clampedFrame - shot.fromFrame,
    progress,
    camera: {
      cx: cam.cx + shakeDx,
      cy: cam.cy + shakeDy,
      zoom: cam.zoom,
      rot: (cam.rot ?? 0) + shakeRot,
    },
  };
}

export function svgCameraTransform(cam: CameraState, viewWidth = 1920, viewHeight = 1080): string {
  assertPositive(cam.zoom, 'camera.zoom');
  assertFinite(cam.cx, 'camera.cx');
  assertFinite(cam.cy, 'camera.cy');
  assertPositive(viewWidth, 'viewWidth');
  assertPositive(viewHeight, 'viewHeight');
  const rot = cam.rot ? ` rotate(${cam.rot.toFixed(3)})` : '';
  return `translate(${(viewWidth / 2).toFixed(2)}, ${(viewHeight / 2).toFixed(2)})${rot} scale(${cam.zoom.toFixed(4)}) translate(${(-cam.cx).toFixed(2)}, ${(-cam.cy).toFixed(2)})`;
}

export function parallaxOffset(cam: CameraState, depth: number, refCx = 960): number {
  assertFinite(cam.cx, 'camera.cx');
  assertFinite(depth, 'depth');
  assertFinite(refCx, 'refCx');
  return (cam.cx - refCx) * (1 - depth);
}

export interface ShotMotionCoverageResult {
  readonly passed: boolean;
  readonly issues: string[];
}

/** Flag long (>= 36 frame) StoryShots with omitted or zero-displacement motion and uncovered >= 36 frame timeline spans. */
export function checkShotMotionCoverage(shots: readonly StoryShot[], totalFrames: number): ShotMotionCoverageResult {
  if (!Number.isInteger(totalFrames) || totalFrames < 1) {
    throw new Error(`totalFrames must be a positive integer, got ${totalFrames}`);
  }
  validateShots(shots);
  const issues: string[] = [];
  let cursor = 1;
  for (const shot of shots) {
    const gap = shot.fromFrame - cursor;
    if (gap >= 36) {
      issues.push(`Uncovered ${gap}-frame timeline gap [${cursor}..${shot.fromFrame - 1}] before shot "${shot.id}"`);
    }
    cursor = Math.max(cursor, shot.toFrame + 1);
    const span = shot.toFrame - shot.fromFrame + 1;
    if (span >= 36) {
      const m = shot.motion;
      let moves = false;
      if (m) {
        if (m.kind === 'push' || m.kind === 'pull') {
          moves = m.toZoom !== shot.zoom || (m.toCx !== undefined && m.toCx !== shot.cx) || (m.toCy !== undefined && m.toCy !== shot.cy);
        } else if (m.kind === 'track') {
          moves = m.toCx !== shot.cx || (m.toCy !== undefined && m.toCy !== shot.cy) || (m.toZoom !== undefined && m.toZoom !== shot.zoom);
        } else if (m.kind === 'hold-drift') {
          moves = (m.amp ?? 6) > 0 || (m.rotDeg ?? 0.3) > 0;
        }
      }
      if (!moves) {
        issues.push(`StoryShot "${shot.id}" spans ${span} frames (>=36) without active camera motion`);
      }
    }
  }
  const tailGap = totalFrames - cursor + 1;
  if (tailGap >= 36) {
    issues.push(`Uncovered ${tailGap}-frame timeline tail [${cursor}..${totalFrames}] after last shot`);
  }
  return {passed: issues.length === 0, issues};
}
