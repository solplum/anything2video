import {clamp01, easeInOutCubic, seg} from '../../../core';
import type {GlassPoint} from './types';

export function beamGeometry(from: GlassPoint, to: GlassPoint, viaX: number, travelFrames: number) {
  const points = [from, {x: viaX, y: from.y}, {x: viaX, y: to.y}, to];
  const d = `M ${from.x} ${from.y} H ${viaX} V ${to.y} H ${to.x}`;
  const segments = points.slice(1).map((point, i) => ({
    a: points[i], b: point, length: Math.hypot(point.x - points[i].x, point.y - points[i].y),
  })).filter(({length}) => length > 0);
  const length = Math.max(1, segments.reduce((total, segment) => total + segment.length, 0));
  const pointAt = (p: number) => {
    let distance = clamp01(p) * length;
    for (const {a, b, length: span} of segments) {
      if (distance <= span) {
        return {x: a.x + (b.x - a.x) * (distance / span), y: a.y + (b.y - a.y) * (distance / span)};
      }
      distance -= span;
    }
    return to;
  };
  const evalProgress = (f: number, start: number) => {
    const raw = seg(f, start, start + travelFrames);
    return 0.2 * raw + 0.8 * easeInOutCubic(raw);
  };
  return {d, pointAt, length, evalProgress};
}
