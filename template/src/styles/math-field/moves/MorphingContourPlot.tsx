import React from 'react';
import {SPRING, clamp01, followChain, morphRing, ringToSvgPath, seg, smooth, springStep, useFilm, type Vec2} from '../../../core';
import {MATH_COLORS, type MathTone} from '../palette';
import {TUNABLES} from '../tunables';
import {Fiber, Plot, pathFor, usePlot, type MathPlotRect} from './plot';

export const MorphingContourPlot: React.FC<MathPlotRect & {
  from: readonly Vec2[];
  to: readonly Vec2[];
  startFrame: number;
  endFrame: number;
  tone?: MathTone;
  trailTone?: MathTone;
  arcRad?: number;
  trails?: number;
}> = ({
  from,
  to,
  startFrame,
  endFrame,
  tone = 'cyan',
  trailTone = 'magenta',
  arcRad = 0.4,
  trails = 4,
  ...rect
}) => {
  const {frame, fps} = useFilm();
  const plot = usePlot(rect);
  const {w, h} = plot;
  const color = MATH_COLORS[tone];
  const ghostColor = MATH_COLORS[trailTone];
  const scale = Math.min(w, h) * 0.42;
  const toScreen = (ring: readonly Vec2[]): Vec2[] => ring.map(([rx, ry]) => [w / 2 + rx * scale, h / 2 - ry * scale] as const);
  const evalRing = (f: number) => {
    const raw = seg(f, startFrame, endFrame);
    const sp = f < startFrame ? 0 : clamp01(springStep(((f - startFrame) / fps) * 1.15, SPRING.snappy));
    const mix = clamp01(0.74 * smooth(raw) + 0.26 * sp);
    return toScreen(morphRing(from, to, mix, {count: TUNABLES.contour.points, arcRad}));
  };
  const {lag, trailGain} = TUNABLES.contour;
  const chain = followChain(frame, evalRing, Math.max(1, trails), lag);
  const ring = chain[0].value;
  const d = ringToSvgPath(ring, true);
  const id = `contour-${React.useId().replace(/:/g, '')}`;
  const bends = ring.map(([x, y], i) => {
    const a = ring[(i + ring.length - 1) % ring.length];
    const b = ring[(i + 1) % ring.length];
    const turn = Math.atan2(b[1] - y, b[0] - x) - Math.atan2(y - a[1], x - a[0]);
    const opacity = 0.7 * Math.abs(Math.sin(turn / 2));
    return <path key={i} d={pathFor([a, [x, y], b])} opacity={opacity} />;
  });
  return (
    <Plot {...plot}>
      <defs>
        <radialGradient id={id} cx="42%" cy="38%" r="64%">
          <stop offset="0" stopColor={color} stopOpacity={0.04} />
          <stop offset="1" stopColor={color} stopOpacity={0.2} />
        </radialGradient>
      </defs>
      {chain.slice(1).reverse().map(({value, index, alpha}) => {
        const distance = value.reduce((sum, [x, y], i) =>
          sum + Math.hypot(ring[i][0] - x, ring[i][1] - y), 0) / value.length;
        if (distance < 0.01) return null;
        return <path key={index} d={ringToSvgPath(value, true)} fill="none" stroke={ghostColor}
          strokeWidth={2} opacity={alpha * trailGain * clamp01(distance / 8)} />;
      })}
      <path d={d} fill={`url(#${id})`} />
      <Fiber d={d} color={color} />
      <g fill="none" stroke={MATH_COLORS.text} strokeWidth={3} strokeLinejoin="round">{bends}</g>
    </Plot>
  );
};
