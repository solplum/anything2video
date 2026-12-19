import type {ManifestBuilder} from '../../../core';

export function emitMathMoveEvent(
  manifest: ManifestBuilder,
  type: 'grid_morph' | 'harmonic_ping' | 'pulse_tone',
  frame: number,
  pan = 0,
): void {
  manifest.event({type, frame, pan, gain: type === 'harmonic_ping' ? 0.5 : 0.58});
}
