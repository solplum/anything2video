import type {ManifestBuilder} from '../../../core';

const TUNABLES = {gain: 0.62, pan: 0};

export type SciFiSound = 'radar_ping' | 'warp_hum' | 'shield_impact' | 'blade_clash' | 'chain_snap';

export function emitSciFiEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: SciFiSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? TUNABLES.gain,
      pan: ev.pan ?? TUNABLES.pan,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}
