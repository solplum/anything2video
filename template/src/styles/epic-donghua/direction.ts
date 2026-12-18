import {clamp01, seg, smooth} from '../../core/time';
import type {ManifestBuilder} from '../../core/manifest';
import type {FoleyType, Timeline} from '../../core/types';

export type EpicPhase = 'witness' | 'veil' | 'reveal' | 'gaze' | 'vow' | 'answer' | 'tableau';

export interface EpicCut {
  phase: EpicPhase;
  from: number;
  to: number;
  sound?: FoleyType;
}

export interface EpicMoment extends EpicCut {
  frame: number;
  local: number;
  progress: number;
  heat: number;
  aperture: number;
  flare: number;
  rain: number;
}

/** Use authored beat boundaries for every edit. Additional beats can repeat a phase. */
export function epicCuts(timeline: Timeline, phases: readonly EpicPhase[]): EpicCut[] {
  if (!phases.length || phases.length !== timeline.beats.length) {
    throw new Error('Provide one epic phase per timeline beat');
  }
  const sounds: Partial<Record<EpicPhase, FoleyType>> = {
    veil: 'heartbeat_pulse',
    reveal: 'ember_whoosh',
    gaze: 'chime',
    vow: 'war_drum',
    answer: 'archival_swell',
    tableau: 'gong_hit',
  };
  let next = 1;
  const cuts = timeline.beats.map(({from, to}, i) => {
    if (from !== next || !Number.isInteger(to) || to < from)
      throw new Error('Epic shots require contiguous inclusive frames');
    next = to + 1;
    return {phase: phases[i], from, to, sound: phases[i] === phases[i - 1] ? undefined : sounds[phases[i]]};
  });
  if (next !== timeline.totalFrames + 1) throw new Error('Epic shots must cover the film');
  return cuts;
}

export function epicMoment(frame: number, cuts: readonly EpicCut[]): EpicMoment {
  const i = cuts.findIndex((c) => frame >= c.from && frame <= c.to);
  const c = cuts[i];
  if (!c || !Number.isInteger(frame)) throw new RangeError('Frame outside epic cuts');
  const local = frame - c.from;
  const progress = seg(frame, c.from, c.to);
  const p = progress;
  const warm = {
    witness: 0,
    veil: 0.04,
    reveal: 0.64,
    gaze: 0.45 + 0.55 * p,
    vow: 0.58 + 0.42 * smooth(p),
    answer: 0.12 + 0.88 * smooth(p),
    tableau: 1,
  };
  // The second, short blink comes after recognition. Never lose the last sliver of light.
  let open = 1;
  if (c.phase === 'veil') open = 1 - smooth(seg(p, 0.22, 0.86));
  if (c.phase === 'reveal' && cuts[i - 1]?.phase === 'veil') {
    open = smooth(seg(p, 0, 0.24)) - 0.85 * (1 - smooth(clamp01(Math.abs(p - 0.36) / 0.078)));
  }
  const heat = warm[c.phase];
  const flare = c.phase === 'vow' || c.phase === 'tableau' ? Math.exp(-local / 5) * 0.58 : 0;
  return {...c, frame, local, progress, heat, aperture: 0.055 + open * 0.945, flare, rain: (1 - heat) ** 1.3};
}

export function scoreEpicCuts(manifest: ManifestBuilder, cuts: readonly EpicCut[]): void {
  for (const c of cuts) {
    if (c.sound) manifest.event({type: c.sound, frame: c.from, gain: 0.47});
  }
}
