import type {FoleyType} from './foleyTypes';
import type {SoundEvent} from './types';
import {clamp01} from './time';

export interface ProximityTriggerSpec {
  readonly id: string;
  readonly triggerX: number;
  readonly durationFrames: number;
  readonly foley?: FoleyType;
  readonly gain?: number;
  readonly pan?: number;
  readonly pitch?: number;
  readonly durationSec?: number;
}

export interface ProximityTriggerState {
  readonly id: string;
  readonly hitFrame: number | null;
  readonly triggered: boolean;
  readonly active: boolean;
  readonly elapsedFrames: number;
  readonly progress: number;
}

/**
 * Pure deterministic 1-based frame solver: returns the first frame where
 * trajectoryX(frame) crosses triggerX (left-to-right or right-to-left).
 */
export function findCrossingFrame(
  trajectoryX: (frame: number) => number,
  triggerX: number,
  totalFrames: number,
  fromFrame = 1
): number | null {
  if (!Number.isInteger(totalFrames) || totalFrames < 1) return null;
  const start = Math.max(1, fromFrame);
  let prev = trajectoryX(start);
  if (prev === triggerX) return start;
  for (let f = start + 1; f <= totalFrames; f++) {
    const cur = trajectoryX(f);
    if ((prev < triggerX && cur >= triggerX) || (prev > triggerX && cur <= triggerX)) {
      return f;
    }
    prev = cur;
  }
  return null;
}

export function evalProximityTrigger(
  frame: number,
  hitFrame: number | null,
  durationFrames: number
): Omit<ProximityTriggerState, 'id'> {
  if (hitFrame === null || frame < hitFrame) {
    return {hitFrame, triggered: false, active: false, elapsedFrames: 0, progress: 0};
  }
  const elapsedFrames = frame - hitFrame;
  const dur = Math.max(1, durationFrames);
  const progress = clamp01(elapsedFrames / dur);
  return {
    hitFrame,
    triggered: true,
    active: elapsedFrames <= dur,
    elapsedFrames,
    progress,
  };
}

export function resolveProximityTriggers(
  specs: readonly ProximityTriggerSpec[],
  trajectoryX: (frame: number) => number,
  totalFrames: number,
  frame: number
): Record<string, ProximityTriggerState> {
  const result: Record<string, ProximityTriggerState> = {};
  for (const spec of specs) {
    const hitFrame = findCrossingFrame(trajectoryX, spec.triggerX, totalFrames);
    result[spec.id] = {id: spec.id, ...evalProximityTrigger(frame, hitFrame, spec.durationFrames)};
  }
  return result;
}

export function collectProximityEvents(
  specs: readonly ProximityTriggerSpec[],
  trajectoryX: (frame: number) => number,
  totalFrames: number
): SoundEvent[] {
  const events: SoundEvent[] = [];
  for (const spec of specs) {
    if (!spec.foley) continue;
    const hitFrame = findCrossingFrame(trajectoryX, spec.triggerX, totalFrames);
    if (hitFrame === null || hitFrame < 1 || hitFrame > totalFrames) continue;
    events.push({
      frame: hitFrame,
      type: spec.foley,
      ...(spec.gain !== undefined && {gain: spec.gain}),
      ...(spec.pan !== undefined && {pan: spec.pan}),
      ...(spec.pitch !== undefined && {pitch: spec.pitch}),
      ...(spec.durationSec !== undefined && {duration: spec.durationSec}),
    });
  }
  return events.sort((a, b) => a.frame - b.frame);
}
