import React from 'react';
import {clamp01, seg, smooth, useFilm} from '../../../core';
import {MATH_COLORS, type MathTone} from '../palette';
import {TUNABLES} from '../tunables';
import {Focus, Plot, pathFor, samples, usePlot, wedge, type MathPlotRect, type Point} from './plot';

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
  const {divisions, delay, axis, major, minor} = TUNABLES.grid;
  const color = MATH_COLORS[tone];
  const amount = mode === 'polar' ? clamp01(strength) : strength;
  const lines = samples(divisions + 1, -1, 1);
  const steps = samples(divisions * 4 + 1, -1, 1);
  const deformAt = (x: number, y: number, f = frame) => {
    const lag = delay * Math.hypot(x, y) / Math.SQRT2;
    const progress = smooth(seg(f, startFrame + lag * (endFrame - startFrame), endFrame));
    return point(...deform(x, y, mode, progress * amount));
  };
  const reference = lines.filter((_, i) => i % 2 === 0).map((k) =>
    pathFor([point(-1, k), point(1, k)]) + pathFor([point(k, -1), point(k, 1)])).join(' ');

  function gridLine(k: number, index: number, vertical: boolean) {
    const sample = (v: number, f = frame) => vertical ? deformAt(k, v, f) : deformAt(v, k, f);
    const points = steps.map((v) => sample(v));
    const strong = index % 2 === 0;
    const stroke = vertical ? '#7995c0' : '#8ea6b7';
    const d = pathFor(points);
    const key = `${vertical}-${index}`;
    if (k !== 0) {
      const lit: React.ReactNode[] = [];
      if (strong && frame > startFrame && frame <= endFrame) {
        for (let start = 0; start < steps.length - 1; start += 8) {
          const i = start + 4;
          const [x, y] = sample(steps[i], frame - 1);
          const speed = Math.hypot(points[i][0] - x, points[i][1] - y);
          lit.push(<path key={start} d={pathFor(points.slice(start, start + 9))} opacity={0.32 * Math.tanh(speed / 4)} />);
        }
      }
      return (
        <g key={key}>
          <path d={d} stroke={stroke} strokeWidth={strong ? major : minor} opacity={strong ? 0.64 : 0.26} />
          {lit.length > 0 && <g stroke={color} strokeWidth={2.6}>{lit}</g>}
        </g>
      );
    }

    const tangent = (v: number): Point => {
      const [ax, ay] = sample(v - 0.002);
      const [bx, by] = sample(v);
      const length = Math.hypot(bx - ax, by - ay) || 1;
      return [(bx - ax) / length, (by - ay) / length];
    };
    const ticks = lines.map((v, i) => {
      const [x, y] = sample(v);
      const [ux, uy] = tangent(v);
      const len = i % 2 === 0 ? 5 : 2.5;
      return pathFor([[x - uy * len, y + ux * len], [x + uy * len, y - ux * len]]);
    }).join(' ');
    return (
      <g key={key}>
        <path d={d} stroke={color} strokeWidth={6} opacity={0.13} />
        <path d={d} stroke={color} strokeWidth={axis} />
        <path d={ticks} stroke={color} strokeWidth={1.4} />
        <path d={wedge(sample(1), tangent(1), 10)} fill={color} />
      </g>
    );
  }

  return (
    <Plot {...plot}>
      <g fill="none">
        <path d={reference} stroke={MATH_COLORS.axis} strokeDasharray="3 6" opacity={0.36} />
        {lines.map((k, i) => k !== 0 && <React.Fragment key={i}>
          {gridLine(k, i, false)}{gridLine(k, i, true)}
        </React.Fragment>)}
        {gridLine(0, divisions / 2, false)}
        {gridLine(0, divisions / 2, true)}
        <Focus at={deformAt(0, 0)} color={color} />
      </g>
    </Plot>
  );
};
