import React from 'react';
import {clamp01, seg, smooth, useFilm, type ManifestBuilder} from '../../core';
import {MATH_COLORS, type MathTone} from './palette';

export function emitMathMoveEvent(
  manifest: ManifestBuilder,
  type: 'grid_morph' | 'harmonic_ping' | 'pulse_tone',
  frame: number,
  pan = 0,
): void {
  manifest.event({type, frame, pan, gain: type === 'harmonic_ping' ? 0.5 : 0.58});
}

export interface MathPlotRect {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

type Point = readonly [number, number];

function usePlot({x, y, width, height}: MathPlotRect) {
  const {width: screenWidth, safeBottom} = useFilm();
  const w = width ?? screenWidth * 0.84;
  const h = height ?? safeBottom * 0.66;
  return {x: x ?? (screenWidth - w) / 2, y: y ?? (safeBottom - h) / 2, w, h};
}

function Plot({x, y, w, h, children}: ReturnType<typeof usePlot> & {children: React.ReactNode}) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"
      style={{position: 'absolute', left: x, top: y, overflow: 'hidden'}}>
      {children}
    </svg>
  );
}

const samples = (count: number, lo: number, hi: number) =>
  Array.from({length: count}, (_, i) => lo + (hi - lo) * i / (count - 1));

const pathFor = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

export type GridTransform = 'rotation' | 'shear' | 'wave' | 'polar';

function deform(x: number, y: number, mode: GridTransform, amount: number): Point {
  switch (mode) {
    case 'rotation': {
      const angle = amount * Math.PI / 3;
      return [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
    }
    case 'shear':
      return [x + 0.6 * amount * y, y];
    case 'wave':
      return [x + 0.22 * amount * Math.sin(3 * y), y + 0.19 * amount * Math.sin(4 * x)];
    case 'polar': {
      const angle = Math.PI * x + Math.PI / 2;
      const radius = 0.66 + 0.34 * y;
      return [x + amount * (radius * Math.cos(angle) - x), y + amount * (radius * Math.sin(angle) - y)];
    }
  }
}

export const DeformingGrid: React.FC<MathPlotRect & {
  mode?: GridTransform;
  startFrame: number;
  endFrame: number;
  strength?: number;
  tone?: MathTone;
}> = ({mode = 'shear', startFrame, endFrame, strength = 1, tone = 'cyan', ...rect}) => {
  const {frame} = useFilm();
  const plot = usePlot(rect);
  const {w, h} = plot;
  const reach = Math.abs(strength);
  const xExtent = mode === 'shear' ? 1 + 0.6 * reach : mode === 'wave' ? 1 + 0.22 * reach : 1;
  const yExtent = mode === 'wave' ? 1 + 0.19 * reach : 1;
  const turn = Math.min(reach * Math.PI / 3, Math.PI / 4);
  const margin = mode === 'rotation' ? Math.cos(turn) + Math.sin(turn) : 1;
  const scale = Math.min(w / xExtent, h / yExtent) * 0.46 / margin;
  const point = (x: number, y: number): Point => [w / 2 + x * scale, h / 2 - y * scale];
  const amount = (mode === 'polar' ? clamp01(strength) : strength) * smooth(seg(frame, startFrame, endFrame));
  const lines = samples(13, -1, 1);
  const steps = samples(49, -1, 1);
  const color = MATH_COLORS[tone];
  const [originX, originY] = point(...deform(0, 0, mode, amount));
  return (
    <Plot {...plot}>
      <g fill="none">
        <path d={lines.map((k) => pathFor([point(-1, k), point(1, k)]) + pathFor([point(k, -1), point(k, 1)])).join(' ')}
          stroke={MATH_COLORS.grid} strokeWidth={1} strokeDasharray="3 6" />
        {lines.map((k, i) => (
          <path key={i} d={pathFor(steps.map((v) => point(...deform(v, k, mode, amount)))) + ' ' +
            pathFor(steps.map((v) => point(...deform(k, v, mode, amount))))}
            stroke={i === 6 ? color : MATH_COLORS.axis}
            strokeWidth={i === 6 ? 3.1 : 1.55} opacity={i === 6 ? 1 : 0.83} />
        ))}
        <circle cx={originX} cy={originY} r={4} fill={color} />
      </g>
    </Plot>
  );
};

export type VectorField = (x: number, y: number, seconds: number) => Point;

const vortex: VectorField = (x, y, t) => [
  -y + 0.4 * Math.cos(2 * x + t), x + 0.4 * Math.sin(2 * y - t),
];

function streamHalf(x: number, y: number, dt: number, vector: (x: number, y: number) => Point): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < 24; i++) {
    const [vx, vy] = vector(x, y);
    const midpointX = x + vx * dt / 2;
    const midpointY = y + vy * dt / 2;
    if (Math.abs(midpointX) > 1 || Math.abs(midpointY) > 1) break;
    const [mx, my] = vector(midpointX, midpointY);
    x += mx * dt;
    y += my * dt;
    if (Math.abs(x) > 1 || Math.abs(y) > 1 || Math.hypot(mx, my) < 0.001) break;
    points.push([x, y]);
  }
  return points;
}

export const VectorFieldPlot: React.FC<MathPlotRect & {
  field?: VectorField;
  show?: 'arrows' | 'streamlines' | 'both';
  tone?: MathTone;
}> = ({field = vortex, show = 'both', tone = 'emerald', ...rect}) => {
  const {frame, fps} = useFilm();
  const plot = usePlot(rect);
  const {w, h} = plot;
  const scale = Math.min(w, h) * 0.45;
  const point = ([x, y]: Point): Point => [w / 2 + x * scale, h / 2 - y * scale];
  const vector = (x: number, y: number): Point => {
    const [vx, vy] = field(x, y, (frame - 1) / fps);
    if (!Number.isFinite(vx) || !Number.isFinite(vy)) throw new Error(`Nonfinite vector at (${x}, ${y})`);
    return [vx, vy];
  };
  const arrows = samples(11, -1, 1);
  const seeds = samples(5, -0.85, 0.85);
  const color = MATH_COLORS[tone];
  return (
    <Plot {...plot}>
      <path d={pathFor([point([-1, 0]), point([1, 0])]) + ' ' + pathFor([point([0, -1]), point([0, 1])])}
        fill="none" stroke={MATH_COLORS.axis} strokeWidth={1} strokeDasharray="4 5" />
      {show !== 'arrows' && seeds.flatMap((x) => seeds.map((y) => {
        const points = [...streamHalf(x, y, -0.067, vector).reverse(), [x, y] as const, ...streamHalf(x, y, 0.067, vector)];
        return <path key={`${x}:${y}`} d={pathFor(points.map(point))} fill="none"
          stroke={color} strokeWidth={2.1} opacity={show === 'both' ? 0.31 : 0.8} />;
      }))}
      {show !== 'streamlines' && arrows.flatMap((x) => arrows.map((y) => {
        const [vx, vy] = vector(x, y);
        const [px, py] = point([x, y]);
        const speed = Math.hypot(vx, vy);
        if (speed < 0.001) return <circle key={`${x}:${y}`} cx={px} cy={py} r={2} fill={color} />;
        const length = scale * 0.147 * Math.tanh(speed);
        const head = Math.min(6, length * 0.44);
        return (
          <path key={`${x}:${y}`} d={`M0 0H${length}m${-head} ${-head / 2}l${head} ${head / 2}l${-head} ${head / 2}`}
            transform={`translate(${px} ${py}) rotate(${Math.atan2(-vy, vx) * 180 / Math.PI})`}
            fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
            opacity={0.55 + 0.43 * Math.tanh(speed)} />
        );
      }))}
    </Plot>
  );
};

export interface Harmonic {
  amplitude: number;
  frequency: number;
  phase?: number;
}

const harmonics: readonly Harmonic[] = [
  {amplitude: 1, frequency: 1},
  {amplitude: 0.48, frequency: 2, phase: 0.8},
  {amplitude: 0.28, frequency: -4, phase: -0.7},
];

type WaveMode =
  | {mode?: 'epicycles'; harmonics?: readonly Harmonic[]}
  | {mode: 'standing'; nodes?: number}
  | {mode: 'gaussian'; mean?: number; sigma?: number; densityMax?: number};

export type WaveDistributionProps = MathPlotRect & WaveMode & {
  startFrame?: number;
  area?: readonly [number, number];
  tone?: MathTone;
};

export const WaveDistribution: React.FC<WaveDistributionProps> = (props) => {
  const {frame, fps} = useFilm();
  const plot = usePlot(props);
  const {w, h} = plot;
  const {startFrame = 1, area = [-1, 1], tone = 'cyan'} = props;
  if (frame < startFrame) return null;

  const mode = props.mode ?? 'epicycles';
  const components = ('harmonics' in props ? props.harmonics : undefined) ?? harmonics;
  const time = (frame - startFrame) / fps;
  const totalAmplitude = components.reduce((sum, {amplitude}) => sum + Math.abs(amplitude), 0) || 1;
  const circleX = w * 0.215;
  const plotLeft = w * (mode === 'epicycles' ? 0.445 : 0.07);
  const plotRight = w * 0.96;
  const radius = Math.min(h * 0.47, (plotLeft - circleX) * 0.92);
  const baseline = h * (mode === 'gaussian' ? 0.86 : 0.5);
  const waveHeight = mode === 'epicycles' ? radius : h * (mode === 'gaussian' ? 0.74 : 0.45);
  const theta = (term: Harmonic, t: number) => 2 * Math.PI * term.frequency * t + (term.phase ?? 0);
  const sigma = props.mode === 'gaussian' ? props.sigma ?? 0.29 + 0.05 * Math.sin(time * 1.4) : 1;
  if (!Number.isFinite(sigma) || sigma <= 0) throw new Error('WaveDistribution sigma must be finite and positive');
  const mean = props.mode === 'gaussian' ? props.mean ?? 0 : 0;
  const nodes = props.mode === 'standing' ? props.nodes ?? 2 : 0;
  const densityMax = props.mode === 'gaussian'
    ? props.densityMax ?? 1 / (Math.sqrt(2 * Math.PI) * (props.sigma ?? 0.24))
    : 1;
  if (!Number.isFinite(densityMax) || densityMax <= 0) throw new Error('WaveDistribution densityMax must be finite and positive');
  const gaussianScale = 1 / (Math.sqrt(2 * Math.PI) * sigma * densityMax);
  const value = (x: number): number => {
    if (mode === 'gaussian') return gaussianScale * Math.exp(-0.5 * ((x - mean) / sigma) ** 2);
    if (mode === 'standing') return Math.sin((x + 1) * Math.PI * (nodes + 1) / 2) * Math.cos(2.6 * time);
    return components.reduce((sum, term) => sum + term.amplitude * Math.sin(theta(term, time - (x + 1) / 2)), 0) / totalAmplitude;
  };
  const point = (x: number): Point =>
    [plotLeft + (x + 1) / 2 * (plotRight - plotLeft), baseline - value(x) * waveHeight];
  const lo = 2 * clamp01((Math.min(...area) + 1) / 2) - 1;
  const hi = 2 * clamp01((Math.max(...area) + 1) / 2) - 1;
  const areaPath = pathFor(samples(113, lo, hi).map(point));
  const color = MATH_COLORS[tone];
  let tip: Point = [circleX, baseline];
  const circles = mode === 'epicycles' ? components.map((term, i) => {
    const [cx, cy] = tip;
    const signed = radius * term.amplitude / totalAmplitude;
    tip = [cx + signed * Math.cos(theta(term, time)), cy - signed * Math.sin(theta(term, time))];
    const accent = [MATH_COLORS.gold, MATH_COLORS.magenta, MATH_COLORS.emerald][i % 3];
    return (
      <g key={i} fill="none" stroke={accent}>
        <circle cx={cx} cy={cy} r={Math.abs(signed)} fill={accent} fillOpacity={i === 0 ? 0.07 : 0.04} opacity={0.72} strokeWidth={i === 0 ? 2.1 : 1.7} />
        <path d={pathFor([[cx, cy], tip])} strokeWidth={3.1} strokeLinecap="round" />
        <circle cx={tip[0]} cy={tip[1]} r={i === components.length - 1 ? 5.2 : 3.8} fill={accent} />
      </g>
    );
  }) : null;
  const baselineTicks = samples(13, plotLeft, plotRight).map((x) => `M${x} ${baseline - 4}v8`).join(' ');

  return (
    <Plot {...plot}>
      <path d={`M${plotLeft} ${baseline}H${plotRight} ${baselineTicks}`} stroke={MATH_COLORS.axis}
        strokeWidth={1.4} fill="none" />
      {hi > lo && <path d={`${areaPath} L${point(hi)[0]} ${baseline} L${point(lo)[0]} ${baseline} Z`}
        fill={color} fillOpacity={0.23} />}
      {circles}
      {circles && <path d={pathFor([tip, point(-1)])} fill="none" stroke={MATH_COLORS.muted}
        strokeWidth={1.5} strokeDasharray="6 7" />}
      <path d={pathFor(samples(161, -1, 1).map(point))} fill="none" stroke={color} strokeWidth={4}
        strokeLinejoin="round" />
    </Plot>
  );
};
