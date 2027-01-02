export {ExplodedAssembly, emitAssemblyEvents, type AssemblyPart, type AssemblyTravel} from './moves/assembly';
export {ContactAoDisc, HorologicalMainplate} from './moves/HorologicalMainplate';
export {RubyJewelChaton} from './moves/RubyJewelChaton';
export {BreguetHairspring} from './moves/BreguetHairspring';
export {CutawayHousing} from './moves/CutawayHousing';
export {XrayHighlightPart, emitXrayEvents, type XrayTiming} from './moves/XrayHighlightPart';
export {MachinedGear} from './moves/MachinedGear';

import {seg} from '../../core';
import {actionAt} from '../../core/narrative/action';

export interface EscapementContactState {
  readonly locked: boolean;
  readonly releaseProgress: number;
  readonly lockRecoil: number;
  readonly unlockRecoil: number;
  readonly unlockFollow: number;
  readonly windup: number;
}

/**
 * Shared contact clock for Swiss-lever demonstrations.
 * The wheel remains locked until the authored release window.
 */
export function evalEscapementContact(
  frame: number,
  lockFrame: number,
  unlockFrame?: number,
  relockFrame?: number,
): EscapementContactState {
  const lock = actionAt(frame, lockFrame, 'machine', {drive: 6, prep: 18, settle: 20, anticipation: 0.08});
  const start = unlockFrame ?? lockFrame;
  const end = relockFrame ?? start;
  const hasRelease = unlockFrame !== undefined && end > start;
  const unlock = actionAt(frame, start, 'machine', {drive: 6, prep: 14, settle: 22, anticipation: 0.06});
  const drive = Math.max(1, Math.min(9, Math.round((end - start) * 0.45)));
  const burst = actionAt(frame, start + drive, 'inertia', {drive, prep: 0, settle: 0});
  const travel = hasRelease ? seg(frame, start, end) : 0;
  const releaseProgress = hasRelease ? 0.48 * burst.progress + 0.52 * travel : 0;
  return {
    locked: frame >= lockFrame && (!hasRelease || frame < start || frame >= end),
    releaseProgress,
    lockRecoil: lock.recoil,
    unlockRecoil: hasRelease ? unlock.recoil : 0,
    unlockFollow: hasRelease ? unlock.follow : 0,
    windup: lock.windup,
  };
}
