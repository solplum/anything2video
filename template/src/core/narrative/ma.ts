import {clamp01} from '../time';
import type {StoryShot} from './staging';

export const MAX_NATIVE_MA_FRAMES = 35;
export const MAX_BURST_SLASH_FRAMES = 5;

export interface MaWindowSpec {
  readonly id: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly impactFrame: number;
  readonly slashFrames?: number;
  readonly audioLeadFrames?: number;
}

export type MaPhase = 'before' | 'ma' | 'slash' | 'impact1' | 'impact2' | 'after';

export interface MaBeatState {
  readonly phase: MaPhase;
  readonly inMa: boolean;
  readonly maProgress: number;
  readonly slashProgress: number;
  readonly impactPolarity: 'white' | 'black' | null;
  readonly audioVacuumActive: boolean;
}

export interface MaMusicVacuum {
  readonly cutAtSec: number;
  readonly resumeAfterSec: number;
  readonly vacuumDurSec: number;
}

/** Validate a breath-holding Ma window against native shot-coverage and burst-slash bounds. */
export function validateMaWindow(spec: MaWindowSpec): {
  readonly span: number;
  readonly slashFrames: number;
  readonly audioLeadFrames: number;
} {
  if (!spec || typeof spec.id !== 'string' || !spec.id.trim()) {
    throw new Error('MaWindowSpec requires a non-empty id');
  }
  for (const [k, v] of [
    ['fromFrame', spec.fromFrame],
    ['toFrame', spec.toFrame],
    ['impactFrame', spec.impactFrame],
  ] as const) {
    if (!Number.isInteger(v) || v < 1) {
      throw new Error(`MaWindowSpec "${spec.id}".${k} must be an integer >= 1, got ${v}`);
    }
  }
  if (spec.toFrame < spec.fromFrame) {
    throw new Error(`MaWindowSpec "${spec.id}" invalid range [${spec.fromFrame}, ${spec.toFrame}]`);
  }
  const span = spec.toFrame - spec.fromFrame + 1;
  if (span < 12 || span > MAX_NATIVE_MA_FRAMES) {
    throw new Error(
      `MaWindowSpec "${spec.id}" span ${span}f must be in [12, ${MAX_NATIVE_MA_FRAMES}] to stay native to shot coverage`
    );
  }
  const derivedSlash = spec.impactFrame - spec.toFrame - 1;
  const slashFrames = spec.slashFrames ?? derivedSlash;
  if (!Number.isInteger(slashFrames) || slashFrames < 1 || slashFrames > MAX_BURST_SLASH_FRAMES) {
    throw new Error(
      `MaWindowSpec "${spec.id}" slashFrames ${slashFrames} must be an integer in [1, ${MAX_BURST_SLASH_FRAMES}]`
    );
  }
  if (spec.impactFrame !== spec.toFrame + slashFrames + 1) {
    throw new Error(
      `MaWindowSpec "${spec.id}" impactFrame (${spec.impactFrame}) must equal toFrame + slashFrames + 1 (${spec.toFrame + slashFrames + 1})`
    );
  }
  const audioLeadFrames = spec.audioLeadFrames ?? 5;
  if (!Number.isInteger(audioLeadFrames) || audioLeadFrames < 0) {
    throw new Error(`MaWindowSpec "${spec.id}".audioLeadFrames must be an integer >= 0`);
  }
  return {span, slashFrames, audioLeadFrames};
}

/** Evaluate deterministic frame-level state for a Ma pause -> burst slash -> 2-frame impact sequence. */
export function evalMaWindow(frame: number, spec: MaWindowSpec): MaBeatState {
  if (!Number.isFinite(frame)) {
    throw new Error(`evalMaWindow() expected finite frame, got ${frame}`);
  }
  const {span, slashFrames, audioLeadFrames} = validateMaWindow(spec);
  const audioVacuumActive = frame >= spec.fromFrame - audioLeadFrames && frame < spec.impactFrame;

  if (frame < spec.fromFrame) {
    return {
      phase: 'before',
      inMa: false,
      maProgress: 0,
      slashProgress: 0,
      impactPolarity: null,
      audioVacuumActive,
    };
  }
  if (frame <= spec.toFrame) {
    return {
      phase: 'ma',
      inMa: true,
      maProgress: span <= 1 ? 1 : clamp01((frame - spec.fromFrame) / (span - 1)),
      slashProgress: 0,
      impactPolarity: null,
      audioVacuumActive,
    };
  }
  if (frame < spec.impactFrame) {
    const slashStart = spec.toFrame + 1;
    return {
      phase: 'slash',
      inMa: false,
      maProgress: 1,
      slashProgress: slashFrames <= 1 ? 1 : clamp01((frame - slashStart) / (slashFrames - 1)),
      impactPolarity: null,
      audioVacuumActive,
    };
  }
  if (frame === spec.impactFrame) {
    return {
      phase: 'impact1',
      inMa: false,
      maProgress: 1,
      slashProgress: 1,
      impactPolarity: 'white',
      audioVacuumActive: false,
    };
  }
  if (frame === spec.impactFrame + 1) {
    return {
      phase: 'impact2',
      inMa: false,
      maProgress: 1,
      slashProgress: 1,
      impactPolarity: 'black',
      audioVacuumActive: false,
    };
  }
  return {
    phase: 'after',
    inMa: false,
    maProgress: 1,
    slashProgress: 1,
    impactPolarity: null,
    audioVacuumActive: false,
  };
}

/** Build a locked ECU StoryShot spanning a validated Ma window without triggering motion-coverage errors. */
export function buildMaLockedShot(
  spec: MaWindowSpec,
  cam: {readonly cx: number; readonly cy: number; readonly zoom: number; readonly rot?: number}
): StoryShot {
  validateMaWindow(spec);
  return {
    id: spec.id,
    fromFrame: spec.fromFrame,
    toFrame: spec.toFrame,
    scale: 'extreme-close',
    cx: cam.cx,
    cy: cam.cy,
    zoom: cam.zoom,
    ...(cam.rot !== undefined ? {rot: cam.rot} : {}),
  };
}

/** Compute exact BGM cut/resume timestamps in seconds around a Ma window. */
export function buildMaMusicVacuum(
  spec: MaWindowSpec,
  fps = 30,
  resumeOffsetFrames = 14
): MaMusicVacuum {
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new Error(`buildMaMusicVacuum() requires positive fps, got ${fps}`);
  }
  const {audioLeadFrames} = validateMaWindow(spec);
  const cutAtSec = Math.max(0, (spec.fromFrame - audioLeadFrames - 1) / fps);
  const resumeAfterSec = Math.max(cutAtSec, (spec.impactFrame + resumeOffsetFrames - 1) / fps);
  return {
    cutAtSec: Number(cutAtSec.toFixed(3)),
    resumeAfterSec: Number(resumeAfterSec.toFixed(3)),
    vacuumDurSec: Number((resumeAfterSec - cutAtSec).toFixed(3)),
  };
}
