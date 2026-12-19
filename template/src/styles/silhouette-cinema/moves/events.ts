import type {ManifestBuilder} from '../../../core';

export type SilhouetteSound =
  | 'ember_whoosh'
  | 'blade_unsheathe'
  | 'heartbeat_pulse'
  | 'footstep_gravel'
  | 'chain_snap'
  | 'blade_clash'
  | 'blade_ink_slash'
  | 'thud';

export function emitSilhouetteEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: SilhouetteSound; frame: number; gain?: number; pan?: number; duration?: number}>,
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.65,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}
