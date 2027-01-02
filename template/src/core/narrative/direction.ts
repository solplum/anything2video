import type {StyleId} from '../styleIds';
import {clamp01} from '../time';
import {ACTION_PROFILES, actionAt, type ActionKind, type ActionOptions} from './action';
import directions from './directions.json';

export const ACTION_DIRECTIONS = directions satisfies Record<StyleId, {
  kind: string; drive: number; lag: number; cameraLag: number; spread: number; note: string;
}>;

/** Camera is a normalized tracking target, never an automatic screen shake.
 * responseAt(0..1) follows propagation distance, with zero energy before arrival.
 */
export function directAction(frame: number, contact: number, style: StyleId,
  options: ActionOptions & {kind?: ActionKind; cameraLag?: number; spread?: number} = {}) {
  if (!Object.hasOwn(directions, style)) throw new RangeError('Unknown action style');
  const d = directions[style];
  const {cameraLag = d.cameraLag, spread = d.spread, kind = d.kind as ActionKind} = options;
  if (!Object.hasOwn(ACTION_PROFILES, kind) || ![cameraLag, spread].every(v => Number.isSafeInteger(v) && v >= 0))
    throw new RangeError('Invalid action direction');
  const timing = {drive:d.drive, lag:d.lag, ...options};
  const state = actionAt(frame, contact, kind, timing);
  const track = (t: number) => actionAt(t, contact, kind, timing).progress;
  const camera = cameraLag === 0 ? state.progress :
    .25*track(frame-cameraLag-1) + .5*track(frame-cameraLag) + .25*track(frame-cameraLag+1);
  function responseAt(distance: number) {
    if (!Number.isFinite(distance) || distance < 0 || distance > 1) throw new RangeError('Expected normalized distance');
    const age = frame - contact - Math.round(spread * distance);
    const tail = timing.settle ?? ACTION_PROFILES[kind].settle;
    const energy = age < 0 ? 0 : age === 0 ? 1 : (1-clamp01(age / Math.max(1, tail))) ** 2;
    return {age, energy};
  }
  return {...state, camera, responseAt};
}
