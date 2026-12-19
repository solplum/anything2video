import {type ManifestBuilder} from '../../../core';

export type PopUpSound =
  | 'paper_pop'
  | 'page_flip'
  | 'paper_tear'
  | 'sword_chime'
  | 'camera_shutter'
  | 'footstep_gravel'
  | 'blade_clash'
  | 'chain_snap';

export function emitPopUpBookEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: PopUpSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.62,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}
