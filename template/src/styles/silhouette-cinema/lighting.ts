import {createContext} from 'react';
import {EASE, seg, type ActPaletteKey} from '../../core';
import {TUNABLES, type Optics} from './tunables';

export const Lighting = createContext<{
  sunX: number;
  rim: string;
  optics: Optics;
  emberFrame: number;
} | null>(null);

export function resolveAtmosphere(frame: number, acts: readonly ActPaletteKey[]) {
  const keys = [...acts].sort((a, b) => a.frame - b.frame);
  const start = TUNABLES.moods[keys[0].mood];
  let from: Optics = start;
  let target: Optics = start;
  let transition = 0;
  let at = 1;
  let emberFrame = 0;

  // Like resolveActMood, interrupt a transition at its actual value, even for overlapping cuts.
  function sample(f: number): Optics {
    if (f >= at + transition) return target;
    const t = EASE.standard(seg(f, at, at + transition));
    const mix = (k: keyof Optics) => from[k] + (target[k] - from[k]) * t;
    return {
      elevation: mix('elevation'), mieG: mix('mieG'), fog: mix('fog'),
      beams: mix('beams'), activity: mix('activity'), exposure: mix('exposure'),
    };
  }

  // Accumulate travel over each act, so speed changes never rescale a particle's past.
  const travel = (f: number) => (f - at) * (0.65 + target.activity * 0.46);
  for (const key of keys.slice(1)) {
    if (frame <= keys[0].frame || key.frame > frame) break;
    emberFrame += travel(key.frame);
    from = sample(key.frame);
    at = key.frame;
    transition = Math.max(0, key.transitionFrames ?? 18);
    target = TUNABLES.moods[key.mood];
  }
  return {optics: sample(frame), emberFrame: emberFrame + travel(frame)};
}
