import {clamp01, smooth} from '../time';
import {impactKick} from './dynamics';

// One contact, independent clocks. Frame numbers are in the film's 30 fps timebase.
// Pose is signed. Use progress for a hard stop or a bounded interpolation.
export const ACTION_PROFILES = {
  //                        approach       wind-up     tail   secondary offset
  strike:  {drive: 5,  prep: 10, settle: 12, lag: 2, anticipation: .14, power: 3.1, rebound: .11, frequency: 1.03},
  gravity: {drive: 14, prep: 0,  settle: 19, lag: 3, anticipation: 0,   power: 2,   rebound: .07, frequency: .73},
  inertia: {drive: 20, prep: 9,  settle: 25, lag: 4, anticipation: .03, power: 1.6, rebound: .09, frequency: .41},
  elastic: {drive: 7,  prep: 7,  settle: 18, lag: 2, anticipation: .17, power: 2.1, rebound: .29, frequency: .78},
  machine: {drive: 6,  prep: 4,  settle: 8,  lag: 1, anticipation: .04, power: 2.6, rebound: .045,frequency: 1.47},
  wave:    {drive: 10, prep: 0,  settle: 22, lag: 4, anticipation: 0,   power: 1,   rebound: .13, frequency: .54},
  gesture: {drive: 10, prep: 8,  settle: 14, lag: 3, anticipation: .07, power: 1.4, rebound: .067,frequency: .61},
} as const;
export type ActionKind = keyof typeof ACTION_PROFILES;
export interface ActionOptions {
  drive?: number;
  prep?: number;
  settle?: number;
  lag?: number;
  anticipation?: number;
}

export function actionAt(frame: number, contact: number, kind: ActionKind, options: ActionOptions = {}) {
  if (!Number.isFinite(frame) || !Number.isFinite(contact) || !Object.hasOwn(ACTION_PROFILES, kind))
    throw new RangeError('Action needs a finite time, contact and known material');
  const k = ACTION_PROFILES[kind];
  const {drive=k.drive, prep=k.prep, settle=k.settle, anticipation=k.anticipation, lag=k.lag} = options;
  if (![drive, prep, settle, lag].every(Number.isSafeInteger) ||
      drive < 1 || prep < 0 || settle < 0 || lag < 0 ||
      !Number.isFinite(anticipation) || anticipation < 0 || anticipation > 1)
    throw new RangeError('Invalid action duration, lag or anticipation');
  function sample(dt: number) {
    const t = clamp01(1 + dt / drive);
    const progress = kind === 'gesture' || kind === 'inertia' ? smooth(t ** k.power) : t ** k.power;
    const windup = prep === 0 ? 0 : smooth(clamp01(1 + (dt + drive) / prep)) * (1 - progress);
    const envelope = dt >= 0 && dt < settle ? (1 - dt / settle) ** 2 : 0;
    const recoil = envelope ? impactKick(dt, 0, {freqRad:k.frequency, halfLifeFrames:settle*.42,
      maxFrames:settle}) * envelope : 0;
    const pose = progress - anticipation * windup + k.rebound * recoil;
    return {progress, pose, windup, recoil, impulse: dt === 0 ? 1 : envelope, dt};
  }
  const dt = frame-contact;
  const primary = sample(dt);
  return {...primary, follow: lag === 0 ? primary.pose : sample(dt-lag).pose};
}
