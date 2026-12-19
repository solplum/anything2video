import type {ManifestBuilder} from '../../../core';
import type {CursorTarget} from './types';

export function emitGlassMoveEvents(
  manifest: ManifestBuilder,
  {windows = [], cursor = []}: {
    windows?: readonly {frame: number; type: 'ui_whoosh' | 'glass_tap'; pan?: number}[];
    cursor?: readonly CursorTarget[];
  },
): void {
  for (const cue of windows) manifest.event({...cue, gain: cue.type === 'glass_tap' ? 0.46 : 0.56});
  for (const target of cursor) {
    if (target.click) manifest.event({frame: target.frame, type: 'cursor_click', gain: 0.54});
  }
}
