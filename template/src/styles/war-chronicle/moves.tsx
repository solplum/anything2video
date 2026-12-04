import React from 'react';
import {
  breathe, clamp01, drift, EASE, easeOutCubic, seg, smooth, SPRING, springTo, useFilm,
  type ManifestBuilder, type SoundEvent,
} from '../../core';
import type {ChroniclePoint} from './geo';
import {CHRONICLE_COLORS as C} from './palette';
import {measureRoute, pathData, pointBetween, routeAt, routePrefix} from './paths';

export {ChronicleTimelineBar, type ChronicleTimelineBarProps, type ChronicleMilestone} from './ChronicleTimelineBar';
export {ChronicleInsetCard, type ChronicleInsetCardProps} from './ChronicleInsetCard';

export type ChronicleFaction = 'crimson' | 'indigo';
export type ChronicleFrameSpan = {startFrame: number; endFrame: number};
export type ChronicleMoveCue = Omit<SoundEvent, 'type'> & {
  type: 'war_drum' | 'horn_call' | 'hoof_beats' | 'map_unroll';
};

const cueGains = {war_drum: 0.63, horn_call: 0.55, hoof_beats: 0.47, map_unroll: 0.61};

export function emitChronicleMoveEvents(manifest: ManifestBuilder, cues: readonly ChronicleMoveCue[]): void {
  for (const cue of cues) manifest.event({...cue, gain: cue.gain ?? cueGains[cue.type]});
}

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
  const incoming = inLength ? {x: (p.x - a.x) / inLength, y: (p.y - a.y) / inLength}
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

// Blend smooth start acceleration with steady per-leg drive and non-stalling tail.
function multiLegProgress(route: ReturnType<typeof measureRoute>, rawT: number): number {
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
  const spacing = Math.max(21, widthAt(0) * 1.5, route.length / 85);
  const marchOffset = Math.max(0, frame - startFrame) * 0.42 % spacing;
  const count = Math.floor(shaftEnd / spacing);
  return <g aria-hidden="true" opacity={clamp01(distance / 12)} strokeLinejoin="round">
    <path d={outline} fill={C[faction]} fillOpacity={0.88} stroke={C.paper} strokeWidth={2.8}
      vectorEffect="non-scaling-stroke" />
    <path d={outline} fill="none" stroke={C.borderInk} strokeOpacity={0.68} strokeWidth={1.05}
      vectorEffect="non-scaling-stroke" />
    {chevrons && Array.from({length: count + 1}, (_, i) => {
      const at = i * spacing + marchOffset;
      if (at <= 6 || at >= shaftEnd - 3) return null;
      const {point, angle} = routeAt(route, at);
      const size = Math.min(8.5, widthAt(at) * 0.29);
      return size < 1.4 ? null : <path key={i} d={`M${-size},${-size}L0,0L${-size},${size}`}
        transform={`translate(${point.x} ${point.y}) rotate(${angle})`}
        stroke={C.paper} strokeWidth={Math.min(2.2, size / 2)} strokeLinecap="round"
        fill="none" opacity={0.82 * clamp01((shaftEnd - at) / 10)} />;
    })}
  </g>;
};

export type FrontlineSweepProps = ChronicleFrameSpan & {
  path: readonly ChroniclePoint[];
  targetPath?: readonly ChroniclePoint[];
  region?: readonly ChroniclePoint[];
  targetRegion?: readonly ChroniclePoint[];
  faction?: ChronicleFaction;
  barbSide?: 'left' | 'right';
  barbSpacing?: number;
};

function morphPoints(a: readonly ChroniclePoint[], b: readonly ChroniclePoint[], p: number, closed = false) {
  if (p === 0) return a;
  if (p === 1) return b;
  if (a.length === b.length) return a.map((point, i) => pointBetween(point, b[i], p));
  const ar = measureRoute(closed ? [...a, a[0]] : a);
  const br = measureRoute(closed ? [...b, b[0]] : b);
  const count = Math.max(a.length, b.length, 25);
  return Array.from({length: count}, (_, i) => {
    const fraction = i / (closed ? count : count - 1);
    return pointBetween(routeAt(ar, ar.length * fraction).point, routeAt(br, br.length * fraction).point, p);
  });
}

export const FrontlineSweep: React.FC<FrontlineSweepProps> = ({
  path, targetPath, region, targetRegion, startFrame, endFrame,
  faction = 'indigo', barbSide = 'right', barbSpacing = 20,
}) => {
  const {frame} = useFilm();
  const hatch = React.useId();
  const regionClip = React.useId();
  if (frame < startFrame) return null;
  if (!Number.isFinite(barbSpacing) || barbSpacing <= 0) throw new Error('FrontlineSweep requires positive barbSpacing');
  if (targetRegion && !region) throw new Error('FrontlineSweep targetRegion requires a starting region');
  if ((region && region.length < 3) || (targetRegion && targetRegion.length < 3)) {
    throw new Error('FrontlineSweep regions require at least three vertices');
  }
  const rawP = seg(frame, startFrame, endFrame);
  const p = 0.64 * rawP + 0.36 * EASE.standard(rawP);
  const frontline = measureRoute(targetPath ? morphPoints(path, targetPath, p) : path);
  const distance = frontline.length * (targetPath ? 1 : p);
  const visible = routePrefix(frontline, distance).map(({point}) => point);
  const contour = region ? pathData(targetRegion ? morphPoints(region, targetRegion, p, true) : region, true) : '';
  const stroke = C[faction];
  const fill = faction === 'crimson' ? C.crimsonFill : C.indigoFill;
  const sign = barbSide === 'right' ? 1 : -1;
  const step = Math.max(barbSpacing, frontline.length / 110);
  const pulse = breathe(17, frame, 0.09, 1.1);
  const barbs = Array.from({length: Math.floor(distance / step)}, (_, i) => {
    const {point, angle} = routeAt(frontline, (i + 0.5) * step);
    return <path key={i} transform={`translate(${point.x} ${point.y}) rotate(${angle}) scale(${Math.min(1, step / 14) * pulse})`}
      d={`M-5 0L0 ${9 * sign}L5 0Z`} fill={stroke} />;
  });
  return <g aria-hidden="true">
    {contour && <>
      <defs>
        <pattern id={hatch} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <path d="M0 0V7" stroke={stroke} strokeWidth="3" opacity="0.68" />
        </pattern>
        <clipPath id={regionClip}><path d={contour} /></clipPath>
      </defs>
      <g opacity={targetRegion ? 1 : p}>
        <path d={contour} fill={fill} stroke={stroke} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={contour} fill="none" stroke={`url(#${hatch})`} strokeWidth={15} clipPath={`url(#${regionClip})`} />
      </g>
    </>}
    {distance > 0 && <g opacity={targetPath ? 1 : clamp01(distance / 10)}>
      <path d={pathData(visible)} fill="none" stroke={C.paper} strokeWidth={6} strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
      <path d={pathData(visible)} fill="none" stroke={stroke} strokeWidth={2.7} strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
      {barbs}
    </g>}
  </g>;
};

export type ChronicleUnitType = 'infantry' | 'cavalry' | 'artillery' | 'fleet' | 'hq';
export type ChronicleUnitStatus = 'advance' | 'hold' | 'clash' | 'rout';
export type WargameCounterProps = ChronicleFrameSpan & {
  waypoints: readonly ChroniclePoint[];
  unitType: ChronicleUnitType;
  faction?: ChronicleFaction;
  strength?: number;
  status?: ChronicleUnitStatus;
  actionFrame?: number;
  size?: number;
};

const insignia: Record<ChronicleUnitType, string> = {
  infantry: 'M-22-13 22 13M22-13-22 13',
  cavalry: 'M-22 13 22-13',
  artillery: 'M5.8 0A5.8 5.8 0 1 1-5.8 0 5.8 5.8 0 1 1 5.8 0Z',
  fleet: 'M0-9V9M-6-3H6M-12 2Q-11 10 0 10 11 10 12 2M-16 5-12 1-7 4M7 4 12 1 16 5',
  hq: 'M-11 10V-10h21l-5 5 5 5h-21',
};

function ClashBurst({age, angle}: {age: number; angle: number}) {
  const p = clamp01(age / 16);
  return <g transform={`rotate(${angle}) translate(38 0)`} opacity={1 - p}>
    <circle r={8 + p * 34} fill="none" stroke={C.bronze} strokeWidth={1.8} />
    {Array.from({length: 9}, (_, i) => <path key={i} d={`M${9 + p * 28} 0h${14 - p * 8}`}
      transform={`rotate(${i * 40 + 9})`} stroke={i % 2 ? C.crimson : C.paper} strokeWidth={2.3} />)}
  </g>;
}

function RoutFragments({age, angle, color}: {age: number; angle: number; color: string}) {
  const p = clamp01(age / 28);
  return <g transform={`rotate(${angle})`} opacity={(1 - p) ** 1.8 * clamp01(age / 3)}>
    {Array.from({length: 9}, (_, i) => {
      const direction = (i - 4) * 21;
      const distance = 11 + (40 + (i % 3) * 23) * easeOutCubic(p);
      return <path key={i} d={i % 2 ? 'M-4-3 6-1 1 5Z' : 'M-5-3h10v6h-10Z'}
        transform={`rotate(${direction}) translate(${-distance} 0) rotate(${i * 29 + p * 100})`}
        fill={i % 3 ? color : C.bronze} stroke={C.paper} strokeWidth={1} />;
    })}
  </g>;
}

export const WargameCounter: React.FC<WargameCounterProps> = ({
  waypoints, unitType, faction = 'crimson', strength = 4, status = 'advance',
  startFrame, endFrame, actionFrame = endFrame, size = 82,
}) => {
  const {frame} = useFilm();
  const route = React.useMemo(() => measureRoute(waypoints), [waypoints]);
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(strength)) {
    throw new Error('WargameCounter requires a positive size and finite strength');
  }
  if (frame < startFrame) return null;
  const age = frame - actionFrame;
  const clashing = status === 'clash' && age >= 0 && age < 16;
  const routing = status === 'rout' && age >= 0;
  if (routing && age >= 28) return null;
  const travelFrame = routing ? actionFrame : frame;
  const travelT = multiLegProgress(route, seg(travelFrame, startFrame, endFrame));
  const {point, angle, dx, dy} = routeAt(route, route.length * travelT);
  const enterPop = springTo(frame, startFrame, 0.72, 1.0, SPRING.snappy);
  const idleDrift = drift(Math.round(size * 17 + strength * 31 + startFrame), frame, {amp: 0.9, rotAmp: 1.4, freq: 0.65});
  const scale = (size / 82) * enterPop;
  const recoilP = clashing ? springTo(frame, actionFrame, 1.0, 0, SPRING.bouncy) : 0;
  const recoil = clashing ? -12 * recoilP * (1 - clamp01(age / 16)) * scale : 0;
  const pips = Math.max(0, Math.min(6, Math.round(strength)));
  const color = C[faction];
  const routTilt = routing ? clamp01(age / 10) * 14 : 0;
  return <g aria-hidden="true" transform={`translate(${point.x + idleDrift.dx * scale} ${point.y + idleDrift.dy * scale}) rotate(${idleDrift.rot + routTilt}) scale(${scale})`}>
    {status === 'hold' && <path d="M-44 1v-28h24m40 0h24V1m0 0v28H20m-40 0h-24V1"
      fill="none" stroke={C.olive} strokeWidth={2.1} opacity={0.75 + 0.25 * Math.sin(frame * 0.14)} />}
    {clashing && <ClashBurst age={age} angle={angle} />}
    {routing && <RoutFragments age={age} angle={angle} color={color} />}
    <g transform={`translate(${dx * recoil / scale} ${dy * recoil / scale})`} opacity={routing ? 1 - clamp01(age / 10) : clamp01((frame - startFrame + 1) / 3)}>
      <rect x={-39} y={-20} width={82} height={50} rx={3} fill={C.ink} opacity={0.24} />
      <rect x={-41} y={-25} width={82} height={50} rx={3} fill={C.paper} stroke={C.ink} strokeWidth={1.7} />
      <rect x={-37} y={-21} width={74} height={9} fill={color} />
      <rect x={-22} y={-10} width={44} height={26} fill="none" stroke={color} strokeWidth={1.8} />
      <path d={insignia[unitType]} transform="translate(0 3)" fill={unitType === 'artillery' ? color : 'none'}
        stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {Array.from({length: 6}, (_, i) => <circle key={i} cx={i * 6.6 - 16.5} cy={20.5} r={1.8}
        stroke={color} strokeWidth={0.75} fill={i < pips ? color : C.paper} />)}
    </g>
  </g>;
};
