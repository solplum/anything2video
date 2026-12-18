import {clamp01, seg} from '../../core/time';
import type {ManifestBuilder} from '../../core/manifest';
import type {FoleyType} from '../../core/types';
import {
  evalActionShot,
  evalImpactImpulse,
  energyPulse,
  type ActionShotSpec,
  type ImpactImpulseState,
} from '../../core/narrative/dynamics';
import type {MineralThemeId} from './palette';

export type MineralPhase =
  | 'tempest'
  | 'skim'
  | 'clash'
  | 'plunge'
  | 'forge'
  | 'span'
  | 'dash'
  | 'harbor';

export interface MineralShot extends ActionShotSpec {
  readonly phase: MineralPhase;
  readonly theme: MineralThemeId;
  readonly impactFrames?: readonly number[];
  readonly zoomBurstFrames?: readonly number[];
  readonly sound?: FoleyType;
  readonly secondarySound?: {readonly frame: number; readonly type: FoleyType; readonly gain?: number};
}

export interface MineralMoment {
  readonly shot: MineralShot;
  readonly shotIndex: number;
  readonly frame: number;
  readonly localFrame: number;
  readonly durationFrames: number;
  readonly progress: number;
  readonly impact: ImpactImpulseState;
  readonly radialBlur: number;
  readonly flashIntensity: number;
}

/** Validate contiguous sub-beat shots for mineral-scroll direction. */
export function mineralCuts(shots: readonly MineralShot[], totalFrames: number): readonly MineralShot[] {
  if (!shots.length) throw new Error('mineralCuts requires at least one shot');
  evalActionShot(1, shots);
  const last = shots[shots.length - 1];
  if (last.toFrame !== totalFrames) {
    throw new Error(`mineralCuts must end at totalFrames=${totalFrames}, got ${last.toFrame}`);
  }
  return shots;
}

/** Evaluate deterministic frame state for a mineral-scroll shot choreography. */
export function mineralMoment(
  frame: number,
  shots: readonly MineralShot[],
  viewport: {readonly width?: number; readonly height?: number} = {}
): MineralMoment {
  const active = evalActionShot(frame, shots);
  const {shot, index, localFrame, durationFrames, progress} = active;

  // Pick strongest active impact impulse across shot's impact frames
  let bestImpact: ImpactImpulseState = {
    active: false,
    dx: 0,
    dy: 0,
    rotationDeg: 0,
    zoomFactor: 1,
    intensity: 0,
  };
  let flashIntensity = 0;
  for (const impFrame of shot.impactFrames ?? []) {
    const candidate = evalImpactImpulse(frame, {
      impactFrame: impFrame,
      viewportWidth: viewport.width ?? 1920,
      viewportHeight: viewport.height ?? 1080,
      zoomPeak: 0.055,
      halfLifeFrames: 3.1,
    });
    if (candidate.intensity > bestImpact.intensity) {
      bestImpact = candidate;
    }
    flashIntensity = Math.max(flashIntensity, energyPulse(frame, impFrame, 3.6));
  }

  let radialBlur = bestImpact.intensity * 0.72;
  for (const zf of shot.zoomBurstFrames ?? []) {
    radialBlur = Math.max(radialBlur, energyPulse(frame, zf, 6.2));
  }
  // Cut transition rush boost at the tail of high-energy shots
  if (shot.phase === 'skim' || shot.phase === 'dash' || shot.phase === 'plunge') {
    radialBlur = Math.max(radialBlur, 0.25 + 0.55 * Math.pow(clamp01(seg(localFrame, durationFrames - 18, durationFrames - 1)), 2));
  }

  return {
    shot,
    shotIndex: index,
    frame,
    localFrame,
    durationFrames,
    progress,
    impact: bestImpact,
    radialBlur: clamp01(radialBlur),
    flashIntensity: clamp01(flashIntensity),
  };
}

/** Emit synchronized Foley cues for every shot boundary, impact punch, and secondary accent. */
export function scoreMineralCuts(manifest: ManifestBuilder, shots: readonly MineralShot[]): void {
  for (const s of shots) {
    if (s.sound) {
      manifest.event({type: s.sound, frame: s.fromFrame, gain: 0.52});
    }
    if (s.secondarySound) {
      manifest.event({
        type: s.secondarySound.type,
        frame: s.secondarySound.frame,
        gain: s.secondarySound.gain ?? 0.45,
      });
    }
    for (const imp of s.impactFrames ?? []) {
      manifest.event({type: 'impact', frame: imp, gain: 0.62});
    }
  }
}
