import React from 'react';
import {clamp01, seg, smooth, useFilm} from '../../../core';
import type {ChroniclePoint} from '../geo';
import {CHRONICLE_COLORS as C} from '../palette';
import {measureRoute, pathData, pointBetween, routeAt, routePrefix} from '../paths';
import {TUNABLES} from '../tunables';
import type {ChronicleFaction, ChronicleFrameSpan} from './movement';
import {multiLegProgress} from './movement';

const T = TUNABLES.ribbon;

export type TroopFlowRibbonProps = ChronicleFrameSpan & {
  waypoints: readonly ChroniclePoint[];
  startStrength: number;
  endStrength: number;
  faction?: ChronicleFaction;
  widthPerStrength?: number;
  chevrons?: boolean;
};

function ribbonEdge(points: readonly ChroniclePoint[], i: number, halfWidth: number): ChroniclePoint {
  const p = points[i];
  const a = points[Math.max(0, i - 1)];
  const b = points[Math.min(points.length - 1, i + 1)];
  const inLength = Math.hypot(p.x - a.x, p.y - a.y);
  const outLength = Math.hypot(b.x - p.x, b.y - p.y);
  const incoming = inLength
    ? {x: (p.x - a.x) / inLength, y: (p.y - a.y) / inLength}
    : {x: (b.x - p.x) / outLength, y: (b.y - p.y) / outLength};
  if (!outLength) return {x: p.x - incoming.y * halfWidth, y: p.y + incoming.x * halfWidth};
  const outgoing = {x: (b.x - p.x) / outLength, y: (b.y - p.y) / outLength};
  const mx = incoming.x + outgoing.x;
  const my = incoming.y + outgoing.y;
  const magnitude = Math.hypot(mx, my);
  if (magnitude < 1e-5) return {x: p.x - outgoing.y * halfWidth, y: p.y + outgoing.x * halfWidth};
  const miter = Math.min(1.65, 2 / magnitude) * halfWidth / magnitude;
  return {x: p.x - my * miter, y: p.y + mx * miter};
}

export const TroopFlowRibbon: React.FC<TroopFlowRibbonProps> = ({
  waypoints, startStrength, endStrength, startFrame, endFrame,
  faction = 'crimson', widthPerStrength = 0.55, chevrons = true,
}) => {
  const {frame} = useFilm();
  const route = React.useMemo(() => measureRoute(waypoints), [waypoints]);
  if (![startStrength, endStrength, widthPerStrength].every(Number.isFinite)
      || startStrength < 0 || endStrength < 0 || widthPerStrength <= 0) {
    throw new Error('TroopFlowRibbon requires non-negative strengths and a positive widthPerStrength');
  }
  const distance = route.length * multiLegProgress(route, seg(frame, startFrame, endFrame));
  if (distance <= 1e-6 || Math.max(startStrength, endStrength) === 0) return null;

  const widthAt = (at: number) =>
    (startStrength + (endStrength - startStrength) * smooth(at / route.length)) * widthPerStrength;
  const head = routeAt(route, distance);
  const headLength = Math.min(distance * 0.63, Math.max(9, widthAt(distance) * 1.36));
  const shaftEnd = distance - headLength;
  const shaft = routePrefix(route, shaftEnd);
  // Sample each straight segment too, so its envelope has a continuous strength ramp.
  const sampled = shaft.flatMap((vertex, i) => {
    if (!i) return [vertex];
    const a = shaft[i - 1];
    const steps = Math.ceil((vertex.distance - a.distance) / Math.max(8, route.length / 112));
    return Array.from({length: steps}, (_, j) => {
      const t = (j + 1) / steps;
      return {distance: a.distance + (vertex.distance - a.distance) * t, point: pointBetween(a.point, vertex.point, t)};
    });
  });
  const centerline = sampled.map(({point}) => point);
  const shaftW = widthAt(shaftEnd);
  const shoulders = Math.min(shaftW * 0.64, shaftW * 0.5 + 8);
  const left = sampled.map(({distance: at}, i) => ribbonEdge(centerline, i, widthAt(at) / 2));
  const right = sampled.map(({distance: at}, i) => ribbonEdge(centerline, i, -widthAt(at) / 2));
  const veins = [-0.78, -0.54, 0.54, 0.78].map((side) =>
    sampled.map(({distance: at}, i) => ribbonEdge(centerline, i, side * widthAt(at) / 2)),
  );
  const tailPt = centerline[centerline.length - 1];
  const hdx = head.point.x - tailPt.x;
  const hdy = head.point.y - tailPt.y;
  const hLen = Math.hypot(hdx, hdy);
  const headLeft = hLen > 1e-4
    ? {x: tailPt.x - (hdy / hLen) * shoulders, y: tailPt.y + (hdx / hLen) * shoulders}
    : ribbonEdge(centerline, centerline.length - 1, shoulders);
  const headRight = hLen > 1e-4
    ? {x: tailPt.x + (hdy / hLen) * shoulders, y: tailPt.y - (hdx / hLen) * shoulders}
    : ribbonEdge(centerline, centerline.length - 1, -shoulders);
  const outline = pathData([
    ...left, headLeft, head.point, headRight, ...right.reverse(),
  ], true);
  const spacing = Math.max(T.chevronSpacing, widthAt(0) * 1.15, route.length / 85);
  return (
    <g aria-hidden="true" opacity={clamp01(distance / 12)} strokeLinejoin="round">
      <path d={outline} fill="none" stroke={C.paper} strokeWidth={T.paperEdgeWidth} vectorEffect="non-scaling-stroke" />
      <path d={outline} fill={C[faction]} stroke={C.borderInk} strokeWidth={T.outlineWidth}
        paintOrder="stroke fill" vectorEffect="non-scaling-stroke" />
      <path d={veins.map((points) => pathData(points)).join('')} fill="none" stroke={C.paper}
        opacity={T.inkTextureOpacity} strokeDasharray={faction === 'indigo' ? '3 2' : undefined}
        strokeWidth=".9" vectorEffect="non-scaling-stroke" />
      {chevrons && Array.from({length: Math.ceil(shaftEnd / spacing)}, (_, i) => {
        const at = (i + 0.5) * spacing;
        const size = Math.min(8.5, widthAt(at) * 0.26);
        if (at >= shaftEnd || size < 0.4) return null;
        const {point, angle} = routeAt(route, at);
        return (
          <path key={i} d={faction === 'indigo' ? 'M-1-1L0 0-1 1M-1.8-1L-.8 0-1.8 1' : 'M-1-1L0 0-1 1'}
            transform={`translate(${point.x} ${point.y}) rotate(${angle}) scale(${size})`}
            stroke={C.paper} strokeWidth=".29" strokeLinecap="round"
            fill="none" opacity={0.76 * clamp01((shaftEnd - at) / 6)} />
        );
      })}
    </g>
  );
};
