import type {ManifestBuilder} from '../../../core';

export type NoirBounds = {x: number; y: number; width: number; height: number};
export type NoirCut = 'shutter' | 'iris' | 'hard';

export function emitNoirMoveEvents(
  manifest: ManifestBuilder,
  cues: readonly {frame: number; type: 'rain_ambience' | 'shutter_snap' | 'noir_sting'; pan?: number}[],
): void {
  for (const cue of cues) manifest.event({...cue, gain: cue.type === 'rain_ambience' ? 0.26 : 0.62});
}
