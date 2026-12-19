import React from 'react';
import {clamp01, EASE, seg, useFilm} from '../../../core';
import type {ChroniclePoint} from '../geo';
import {CHRONICLE_COLORS as C} from '../palette';
import {measureRoute, pathData, pointBetween, routeAt, routePrefix} from '../paths';
import {TUNABLES} from '../tunables';
import type {ChronicleFaction, ChronicleFrameSpan} from './movement';

const T = TUNABLES.frontline;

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
  faction = 'indigo', barbSide = 'right', barbSpacing = T.barbSpacing,
}) => {
  const {frame} = useFilm();
  const hatch = React.useId().replace(/:/g, '');
  const regionClip = React.useId().replace(/:/g, '');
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
  const size = Math.min(1, step / 16);
  const barbs = Array.from({length: Math.floor(distance / step)}, (_, i) => {
    const at = (i + 0.5) * step;
    const {point, angle} = routeAt(frontline, at);
    const a = routeAt(frontline, at - 6 * size);
    const b = routeAt(frontline, at + 6 * size);
    if (a.dx * b.dx + a.dy * b.dy < 0.72) return null;
    return <g key={i} transform={`translate(${point.x} ${point.y}) rotate(${angle}) scale(${size} ${sign * size})`}>
      <path d={`M-5 0L0 ${T.barbHeight} 5 0Z`} fill={stroke} />
      <path d="M-3 1L0 6V1Z" fill={C.paper} opacity=".38" />
    </g>;
  });
  return <g aria-hidden="true">
    {contour && <>
      <defs>
        <pattern id={hatch} width={T.hatchSpacing} height={T.hatchSpacing} patternUnits="userSpaceOnUse" patternTransform={`rotate(${sign * 34})`}>
          <path d={`M1 0V${T.hatchSpacing}`} stroke={stroke} strokeWidth="1.6" opacity="0.54" />
        </pattern>
        <clipPath id={regionClip}><path d={contour} /></clipPath>
      </defs>
      <g opacity={targetRegion ? 1 : p}>
        <path d={contour} fill={fill} stroke={stroke} strokeWidth={1.5} vectorEffect="non-scaling-stroke" />
        <path d={contour} fill="none" stroke={`url(#${hatch})`} strokeWidth={15} clipPath={`url(#${regionClip})`} />
      </g>
    </>}
    {distance > 0 && <g opacity={targetPath ? 1 : clamp01(distance / 10)}>
      <path d={pathData(visible)} fill="none" stroke={C.paper} strokeWidth={T.paperWidth} strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
      <path d={pathData(visible)} fill="none" stroke={stroke} strokeWidth={T.strokeWidth} strokeLinejoin="round"
        vectorEffect="non-scaling-stroke" />
      {barbs}
    </g>}
  </g>;
};
