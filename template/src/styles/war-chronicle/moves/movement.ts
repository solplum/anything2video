import {clamp01, EASE} from '../../../core';
import type {MeasuredRoute} from '../paths';

export type ChronicleFaction = 'crimson' | 'indigo';
export type ChronicleFrameSpan = {startFrame: number; endFrame: number};

// Blend smooth start acceleration with steady per-leg drive and non-stalling tail.
export function multiLegProgress(route: MeasuredRoute, rawT: number): number {
  const t = clamp01(rawT);
  const eased = EASE.standard(t);
  if (t <= 0 || t >= 1 || route.vertices.length <= 2 || route.length <= 0) {
    return 0.82 * eased + 0.18 * t;
  }
  const total = route.length;
  const distTarget = total * (0.82 * eased + 0.18 * t);
  const idx = route.vertices.findIndex((v) => v.distance >= distTarget);
  const segIdx = Math.max(1, idx < 0 ? route.vertices.length - 1 : idx);
  const d0 = route.vertices[segIdx - 1].distance;
  const d1 = route.vertices[segIdx].distance;
  const span = Math.max(1e-6, d1 - d0);
  const localT = (distTarget - d0) / span;
  const shapedLocal = 0.7 * localT + 0.3 * EASE.standard(localT);
  return (d0 + span * shapedLocal) / total;
}
