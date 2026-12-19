import React from 'react';
import {useFilm} from '../../../core';
import {MATH_COLORS, type MathTone} from '../palette';
import {TUNABLES} from '../tunables';
import {Plot, pathFor, samples, usePlot, wedge, type MathPlotRect, type Point} from './plot';

const config = TUNABLES.vectors;

export type VectorField = (x: number, y: number, seconds: number) => Point;

const vortex: VectorField = (x, y, t) => [
  -y + 0.4 * Math.cos(2 * x + t), x + 0.4 * Math.sin(2 * y - t),
];

function streamHalf(x: number, y: number, dt: number, vector: (x: number, y: number) => Point): Point[] {
  const points: Point[] = [];
  for (let i = 0; i < config.steps; i++) {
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
  const arrows = samples(config.count, -1, 1);
  const seeds = samples(config.seeds, -0.85, 0.85);
  const color = MATH_COLORS[tone];

  function arrow(x: number, y: number) {
    const [vx, vy] = vector(x, y);
    const [px, py] = point([x, y]);
    const speed = Math.hypot(vx, vy);
    const magnitude = Math.tanh(speed);
    const length = scale * 0.147 * magnitude;
    const key = `${x}:${y}`;
    if (length < 2) return (
      <g key={key}>
        <circle cx={px} cy={py} r={5} stroke={color} fill="none" opacity={0.55} />
        <circle cx={px} cy={py} r={2} fill={color} />
      </g>
    );
    const ux = vx / speed;
    const uy = -vy / speed;
    const head = Math.min(9, length * 0.48);
    const at = (along: number, across: number): Point =>
      [px + along * ux - across * uy, py + along * uy + across * ux];
    const shaft = length - head + 0.6;
    const rod = pathFor([at(0, 0.65), at(shaft, 1.35), at(shaft, -1.35), at(0, -0.65)]);
    return (
      <g key={key} fill={color} opacity={0.54 + 0.46 * magnitude}>
        <path d={`${rod} A0.65 0.65 0 0 0 ${at(0, 0.65)}Z ${wedge(at(length, 0), [ux, uy], head)}`} />
        <path d={pathFor([[px, py], at(shaft, 0)])} stroke={MATH_COLORS.text} strokeWidth={0.8} opacity={0.7 * magnitude} />
      </g>
    );
  }

  return (
    <Plot {...plot}>
      <path d={pathFor([point([-1, 0]), point([1, 0])]) + pathFor([point([0, -1]), point([0, 1])])}
        fill="none" stroke={MATH_COLORS.axis} strokeWidth={1} strokeDasharray="4 5" />
      {show !== 'arrows' && seeds.flatMap((x, ix) => seeds.map((y, iy) => {
        const points = [...streamHalf(x, y, -config.dt, vector).reverse(), [x, y] as const, ...streamHalf(x, y, config.dt, vector)];
        if (points.length < 2) return null;
        const d = pathFor(points.map(point));
        const phase = ((frame - 1) / fps * config.phaseSpeed + ix * 0.19 + iy * 0.31) % 1;
        return (
          <g key={`${x}:${y}`} stroke={color} fill="none" strokeLinecap="round" opacity={show === 'both' ? 0.58 : 0.94}>
            <path d={d} strokeWidth={1.6} opacity={0.32} />
            {[0.28, 0.17, 0.075].map((span, i) => (
              <path key={span} d={d} pathLength={1} strokeDasharray={`${span} ${1 - span}`}
                strokeDashoffset={span - phase} strokeWidth={[6, 3.1, 1.5][i]}
                stroke={i === 2 ? MATH_COLORS.text : color} opacity={[0.15, 0.78, 0.85][i]} />
            ))}
          </g>
        );
      }))}
      {show !== 'streamlines' && arrows.flatMap((x) => arrows.map((y) => arrow(x, y)))}
    </Plot>
  );
};
