import React from 'react';
import {FONT_SANS, seg, useFilm, type ManifestBuilder} from '../../core';
import {PLOTTER_COLORS as colors, type MarkerTone} from './palette';

interface PlotterFrames {
  startFrame: number;
  endFrame: number;
}

type Point = readonly [number, number];

export function emitPlotterMove(
  manifest: ManifestBuilder,
  {type, startFrame, endFrame, pan = 0}: PlotterFrames & {
    type: 'plotter_servo' | 'highlighter_sweep';
    pan?: number;
  },
): void {
  manifest.event({type, frame: startFrame, gain: 0.62, pan, duration: Math.max(0.08, (endFrame - startFrame) / 30)});
}

function preparePath(points: readonly Point[]) {
  if (points.length < 2 || points.some(([x, y]) => !Number.isFinite(x) || !Number.isFinite(y)))
    throw new Error('PlotterPathDraw requires at least two finite XY points');
  let total = 0;
  const ends = points.slice(1).map(([x, y], i) => {
    total += Math.hypot(x - points[i][0], y - points[i][1]);
    return total;
  });
  if (total === 0) throw new Error('PlotterPathDraw requires a nonzero path');
  return {ends, total};
}

export const PlotterPathDraw: React.FC<PlotterFrames & {
  points: readonly Point[];
  stroke?: string;
  strokeWidth?: number;
  carriage?: {railX?: number; railY?: number};
}> = ({points, startFrame, endFrame, stroke = colors.ink, strokeWidth = 1.6, carriage}) => {
  const {frame} = useFilm();
  const {ends, total} = React.useMemo(() => preparePath(points), [points]);
  if (frame < startFrame) return null;

  const target = seg(frame, startFrame, endFrame) * total;
  const segment = ends.findIndex(end => end >= target);
  const segmentStart = ends[segment - 1] ?? 0;
  const p = seg(target, segmentStart, ends[segment]);
  const a = points[segment];
  const b = points[segment + 1];
  const x = a[0] + (b[0] - a[0]) * p;
  const y = a[1] + (b[1] - a[1]) * p;
  const d = points.slice(0, segment + 1).map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${px} ${py}`).join(' ')
    + ` L${x} ${y}`;

  return (
    <g fill="none">
      {target > 0 && <path d={d} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />}
      {carriage && frame <= endFrame && (
        <g stroke={colors.axis}>
          <path d={`M${carriage.railX ?? 0} ${y}H${x} M${x} ${carriage.railY ?? 0}V${y}`}
            strokeWidth={0.9} strokeDasharray="3 7" opacity={0.65} />
          <g transform={`translate(${x} ${y})`}>
            <path d="M-24 -17H24 M-17 -24V24 M17 -24V24 M-24 17H24" opacity={0.6} />
            <rect x={-11} y={-11} width={22} height={22} rx={2} strokeWidth={1.5} fill={colors.paper} fillOpacity={0.55} />
            <path d="M-7 -8H7L0 0Z" fill={colors.axis} />
            <circle r={2} fill={colors.ink} stroke="none" />
          </g>
        </g>
      )}
    </g>
  );
};

export const HighlighterSweep: React.FC<PlotterFrames & {
  x: number;
  y: number;
  width: number;
  height: number;
  tone?: MarkerTone;
}> = ({x, y, width, height, tone = 'yellow', startFrame, endFrame}) => {
  const {frame} = useFilm();
  const id = `marker-${React.useId()}`;
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;

  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><clipPath id={id}><rect width={width * p} height={height} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <path d={`M0 ${height * 0.14} L${width * 0.12} ${height * 0.04}
          L${width * 0.71} ${height * 0.10} L${width * 0.985} 0 L${width} ${height * 0.84}
          L${width * 0.97} ${height * 0.98} L${width * 0.25} ${height * 0.94}
          L${width * 0.01} ${height}Z`} fill={colors[tone]} opacity={0.76} />
        <path d={`M0 ${height * 0.22} L${width * 0.12} ${height * 0.12} H${width}`}
          fill="none" stroke={colors[tone]} strokeWidth={2} opacity={0.87} />
      </g>
    </g>
  );
};

export const HairlineDimension: React.FC<{
  from: Point;
  to: Point;
  offset?: number;
  stroke?: string;
}> = ({from: [x0, y0], to: [x1, y1], offset = 32, stroke = colors.graphite}) => {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const length = Math.hypot(dx, dy);
  if (length === 0) throw new Error('HairlineDimension requires distinct endpoints');

  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const side = Math.sign(offset) || 1;
  return (
    <g transform={`translate(${x0} ${y0}) rotate(${angle})`} fill="none" stroke={stroke}>
      <path d={`M0 ${side * 4}V${offset + side * 11} M${length} ${side * 4}V${offset + side * 11}`} strokeWidth={0.75} />
      <path d={`M-10 ${offset}H${length + 10}`} strokeWidth={1} />
      <path d={`M-5 ${offset + 6}l10 -12 M${length - 5} ${offset + 6}l10 -12`} strokeWidth={1.8} />
    </g>
  );
};

export const PlotterCalloutPin: React.FC<{
  target: Point;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
  tone?: MarkerTone;
}> = ({target: [tx, ty], text, x, y, width, height, size, tone}) => {
  const leftSide = tx < x + width / 2;
  const edge = leftSide ? x : x + width;
  const yMid = y + height / 2;
  const elbow = edge + (leftSide ? -22 : 22);

  return (
    <g>
      <path d={`M${tx} ${ty} L${elbow} ${yMid} H${edge}`} fill="none" stroke={colors.axis} strokeWidth={1.25} />
      <circle cx={tx} cy={ty} r={7.5} fill={colors.paper} stroke={colors.axis} strokeWidth={1.4} />
      <circle cx={tx} cy={ty} r={2.4} fill={colors.axis} />
      <foreignObject x={x} y={y} width={width} height={height}>
        <div style={{
          boxSizing: 'border-box', height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center',
          padding: '0 10px', border: `1px solid ${colors.axis}`, background: tone ? colors[tone] : colors.paper,
          color: colors.ink, font: `650 ${size}px/1.16 ${FONT_SANS}`,
        }}>{text}</div>
      </foreignObject>
    </g>
  );
};
