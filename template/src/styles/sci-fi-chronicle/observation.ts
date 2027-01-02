import {seg, smooth, type SoundEvent} from '../../core';
import {energyPulse, impactKick, rushCurve, snapOutCurve} from '../../core/narrative/dynamics';

/** Inclusive, 1-based film frames. The lock is a musical cue, not a fraction of the shot. */
export interface ObservationSpec {
  from: number;
  lock: number;
  to: number;
  /** Optional second body. Angle is measured clockwise from screen right. */
  transit?: {enter: number; exit: number; angleDeg?: number};
}

export function planObservation(spec: ObservationSpec) {
  const {from, lock, to} = spec;
  const transit = spec.transit && {...spec.transit};
  if (![from, lock, to].every(Number.isInteger) || from < 1 || lock - from < 12 || to <= lock) {
    throw new RangeError('Observation needs 12 frames of lead-in and time after lock');
  }
  if (transit) {
    const {enter, exit, angleDeg = -65} = transit;
    if (!Number.isInteger(enter) || !Number.isInteger(exit) || enter <= lock ||
        exit - enter < 6 || exit >= to || !Number.isFinite(angleDeg)) {
      throw new RangeError('Transit must fit strictly between lock and out, with a finite direction');
    }
  }
  const theta = ((transit?.angleDeg ?? -65) % 360) * Math.PI / 180;
  const ux = Math.cos(theta), uy = Math.sin(theta);
  const events: SoundEvent[] = [
    {frame: from, type: 'camera_focus', gain: .25},
    {frame: lock - 8, type: 'metal_click', gain: .35},
    {frame: lock, type: 'camera_shutter', gain: .46},
  ];
  if (transit) events.push({frame: transit.enter, type: 'warp_hum', gain: .18, pan: ux * .48,
    duration: (transit.exit - transit.enter + 1) / 30});

  function at(frame: number, width: number, safeBottom: number) {
    if (![frame, width, safeBottom].every(Number.isFinite) || width <= 0 || safeBottom <= 0) {
      throw new RangeError('Observation requires finite frame and positive stage dimensions');
    }
    if (frame < from || frame > to) return null;
    const span = Math.min(width, safeBottom);
    const age = frame - from;
    const approach = seg(frame, from, lock - 9);
    const release = rushCurve(frame, lock - 8, lock, 2.65);
    const kick = impactKick(frame, lock, {halfLifeFrames: 2.6, freqRad: 1.15, maxFrames: 15});
    const travel = snapOutCurve(frame, lock, lock + 11, 2.8);
    const r = span * (.092 + .042 * approach + .042 * travel + .021 * smooth(seg(frame, lock, to)) + .002 * kick);
    const cx = width / 2, cy = safeBottom / 2;
    const discX = cx + r * (1.58 - .46 * approach + .09 * energyPulse(frame, lock - 8, 1.65)) * (1 - release);
    const glare = (1 - release) * (.86 - .33 * approach) + .83 * energyPulse(frame, lock - 1, 1.07);
    const aperture = span * (.202 + .106 * approach - .141 * release + 1.52 * travel + .012 * kick);
    let moon = null;
    if (transit && frame >= transit.enter && frame <= transit.exit) {
      const fraction = seg(frame, transit.enter, transit.exit);
      // Keep both endpoints beyond the nearest edge, even on portrait layouts.
      const pad = span * .21 + 2;
      const extent = Math.min((cx + pad) / Math.abs(ux), (cy + pad) / Math.abs(uy));
      const d = (1 - 2 * fraction) * extent;
      moon = {x: cx + ux * d, y: cy + uy * d, r: r * 1.018};
    }
    return {age, cx, cy, r, discX, glare, aperture, moon, kick, release, travel,
      roll: .24 * approach - .49 * release + .018 * kick, time: age / 30};
  }
  return {at, events};
}

export type ObservationPlan = ReturnType<typeof planObservation>;
export type ObservationState = NonNullable<ReturnType<ObservationPlan['at']>>;
