import React from 'react';
import {clamp01, easeInOutCubic, easeOutCubic, FONT_MONO, FONT_SANS, seg, springStep, SPRING, useFilm, type ManifestBuilder} from '../../core';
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
  /** Override normalized arc length to synchronize gantry, motor and ink. */
  travel?: number;
  eased?: boolean;
}> = ({points, startFrame, endFrame, stroke = colors.ink, strokeWidth = 1.6, carriage, travel, eased = false}) => {
  const {frame} = useFilm();
  const {ends, total} = React.useMemo(() => preparePath(points), [points]);
  if (frame < startFrame) return null;

  const raw = seg(frame, startFrame, endFrame);
  const progress = travel === undefined ? (eased ? .42*raw + .58*easeInOutCubic(raw) : raw)
    : Math.min(1, Math.max(0,travel));
  const target = progress * total;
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
          <path
            d={`M${carriage.railX ?? 0} ${y}H${x} M${x} ${carriage.railY ?? 0}V${y}`}
            strokeWidth={1.5}
            strokeDasharray="6 6"
            opacity={0.78}
          />
          <g transform={`translate(${x} ${y})`}>
            <circle r={26} stroke={colors.axis} strokeWidth={1.2} strokeDasharray="3 5" opacity={0.58} />
            <path d="M-30 -20H30 M-20 -30V30 M20 -30V30 M-30 20H30" strokeWidth={1.5} opacity={0.72} />
            <rect x={-16} y={-16} width={32} height={32} rx={4} fill={colors.gantry} stroke={colors.ink} strokeWidth={2.2} />
            <rect x={-11} y={-11} width={22} height={22} rx={2} fill={colors.paperLight} stroke={colors.axis} strokeWidth={1.4} />
            <circle r={6.5} fill={colors.brass} stroke={colors.ink} strokeWidth={1.6} />
            <circle r={2.4} fill={colors.ink} stroke="none" />
          </g>
        </g>
      )}
    </g>
  );
};

/** Raised-nib XY rapid gantry travel between strokes so the plotter carriage never teleports */
export const PlotterPenTravel: React.FC<PlotterFrames & {
  from: Point;
  to: Point;
  railX?: number;
  railY?: number;
}> = ({from, to, startFrame, endFrame, railX = 0, railY = 0}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;
  const raw = seg(frame, startFrame, endFrame);
  const p = easeInOutCubic(raw);
  const lift = Math.sin(p * Math.PI);
  const x = from[0] + (to[0] - from[0]) * p;
  const y = from[1] + (to[1] - from[1]) * p;
  const scale = 1 + lift * 0.22;

  return (
    <g fill="none" stroke={colors.axis} opacity={0.85}>
      <path d={`M${railX} ${y}H${x} M${x} ${railY}V${y}`} strokeWidth={1.2} strokeDasharray="3 7" opacity={0.55} />
      <line x1={from[0]} y1={from[1]} x2={x} y2={y} stroke={colors.graphite} strokeWidth={1.1} strokeDasharray="2 6" opacity={0.48} />
      <g transform={`translate(${x} ${y}) scale(${scale.toFixed(3)})`}>
        <rect x={-13} y={-13} width={26} height={26} rx={3} strokeWidth={1.8} fill={colors.gantry} fillOpacity={0.85} />
        <circle r={4.5} stroke={colors.ink} strokeWidth={1.5} fill={colors.brass} />
      </g>
    </g>
  );
};

export const PlotterSheetFrame: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  dwgNo: string;
  titleAscii: string;
  specText?: string;
}> = ({x, y, width, height, dwgNo, titleAscii, specText = 'SCALE 1:1'}) => (
  <g transform={`translate(${x} ${y})`} pointerEvents="none">
    <rect x={6} y={8} width={width} height={height} rx={6} fill={colors.ink} opacity={0.08} />
    <rect x={0} y={0} width={width} height={height} rx={4} fill="rgba(250, 246, 236, 0.34)" stroke={colors.ink} strokeWidth={2.4} />
    <rect x={10} y={10} width={width - 20} height={height - 20} fill="none" stroke={colors.graphite} strokeWidth={1.1} />
    {/* Corner brass drafting pins */}
    {[
      [22, 22],
      [width - 22, 22],
      [22, height - 22],
      [width - 22, height - 22],
    ].map(([px, py], i) => (
      <g key={i}>
        <circle cx={px} cy={py} r={7.5} fill={colors.brass} stroke={colors.ink} strokeWidth={1.6} />
        <circle cx={px - 2} cy={py - 2} r={2} fill="#fff7d6" />
      </g>
    ))}
    {/* Top millimeter ruler ticks */}
    {Array.from({length: Math.floor((width - 120) / 40)}, (_, i) => {
      const tx = 60 + i * 40;
      const major = i % 5 === 0;
      return <line key={i} x1={tx} y1={10} x2={tx} y2={major ? 22 : 17} stroke={colors.graphite} strokeWidth={major ? 1.5 : 1} opacity={0.65} />;
    })}
    {/* Compact ISO technical title block at top-right */}
    <g transform={`translate(${width - 420} 18)`}>
      <rect x={0} y={0} width={374} height={42} fill={colors.paperLight} stroke={colors.ink} strokeWidth={1.6} />
      <line x1={126} y1={0} x2={126} y2={42} stroke={colors.graphite} strokeWidth={1.2} />
      <line x1={296} y1={0} x2={296} y2={42} stroke={colors.graphite} strokeWidth={1.2} />
      <foreignObject x={4} y={0} width={118} height={42}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, color: colors.axis, whiteSpace: 'nowrap'}}>
          {dwgNo}
        </div>
      </foreignObject>
      <foreignObject x={130} y={0} width={162} height={42}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: colors.ink, whiteSpace: 'nowrap'}}>
          {titleAscii}
        </div>
      </foreignObject>
      <foreignObject x={298} y={0} width={72} height={42}>
        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, color: colors.graphite, whiteSpace: 'nowrap'}}>
          {specText}
        </div>
      </foreignObject>
    </g>
  </g>
);

export const HighlighterSweep: React.FC<PlotterFrames & {
  x: number;
  y: number;
  width: number;
  height: number;
  tone?: MarkerTone;
}> = ({x, y, width, height, tone = 'yellow', startFrame, endFrame}) => {
  const {frame} = useFilm();
  const id = `marker-${React.useId()}`;
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.35 * raw + 0.65 * easeOutCubic(raw);
  if (p <= 0) return null;
  const tipX = width * p;

  return (
    <g transform={`translate(${x} ${y})`}>
      <defs><clipPath id={id}><rect width={tipX} height={height} /></clipPath></defs>
      <g clipPath={`url(#${id})`}>
        <path d={`M0 ${height * 0.14} L${width * 0.12} ${height * 0.04}
          L${width * 0.71} ${height * 0.10} L${width * 0.985} 0 L${width} ${height * 0.84}
          L${width * 0.97} ${height * 0.98} L${width * 0.25} ${height * 0.94}
          L${width * 0.01} ${height}Z`} fill={colors[tone]} opacity={0.74} />
        <path d={`M0 ${height * 0.22} L${width * 0.12} ${height * 0.12} H${width}`}
          fill="none" stroke={colors[tone]} strokeWidth={2.2} opacity={0.9} />
      </g>
      {raw > 0.02 && raw < 0.98 && (
        <rect x={tipX - 4} y={0} width={8} height={height} rx={2} fill={colors.ink} opacity={0.22} />
      )}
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
      <path d={`M0 ${side * 4}V${offset + side * 12} M${length} ${side * 4}V${offset + side * 12}`} strokeWidth={1.1} />
      <path d={`M-12 ${offset}H${length + 12}`} strokeWidth={1.4} />
      <path d={`M-6 ${offset + 7}l12 -14 M${length - 6} ${offset + 7}l12 -14`} strokeWidth={2.2} />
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
  startFrame?: number;
}> = ({target: [tx, ty], text, x, y, width, height, size, tone, startFrame}) => {
  const {frame} = useFilm();
  const sp = startFrame !== undefined ? clamp01(springStep((frame - startFrame) / 30, SPRING.snappy)) : 1;
  if (startFrame !== undefined && frame < startFrame) return null;

  const leftSide = tx < x + width / 2;
  const edge = leftSide ? x : x + width;
  const yMid = y + height / 2;
  const elbow = edge + (leftSide ? -22 : 22);

  return (
    <g opacity={sp} transform={`translate(0 ${((1 - sp) * 14).toFixed(1)})`}>
      <path d={`M${tx} ${ty} L${elbow} ${yMid} H${edge}`} fill="none" stroke={colors.axis} strokeWidth={2} />
      <circle cx={tx} cy={ty} r={9} fill={colors.paperLight} stroke={colors.axis} strokeWidth={2} />
      <circle cx={tx} cy={ty} r={3.5} fill={colors.axis} />
      <foreignObject x={x} y={y} width={width} height={height}>
        <div style={{
          boxSizing: 'border-box', height: '100%', display: 'grid', placeItems: 'center', textAlign: 'center',
          padding: '0 10px', border: `2px solid ${colors.ink}`, background: tone ? colors[tone] : colors.paperLight,
          boxShadow: '4px 5px 0 rgba(14, 29, 48, 0.16)',
          color: colors.ink, font: `800 ${size}px/1.16 ${FONT_SANS}`,
        }}>{text}</div>
      </foreignObject>
    </g>
  );
};
