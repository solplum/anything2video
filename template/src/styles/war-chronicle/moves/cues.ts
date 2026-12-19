import type {ManifestBuilder, SoundEvent} from '../../../core';

export type ChronicleMoveCue = Omit<SoundEvent, 'type'> & {
  type: 'war_drum' | 'horn_call' | 'hoof_beats' | 'map_unroll';
};

const cueGains = {war_drum: 0.63, horn_call: 0.55, hoof_beats: 0.47, map_unroll: 0.61};

export function emitChronicleMoveEvents(manifest: ManifestBuilder, cues: readonly ChronicleMoveCue[]): void {
  for (const cue of cues) manifest.event({...cue, gain: cue.gain ?? cueGains[cue.type]});
}
