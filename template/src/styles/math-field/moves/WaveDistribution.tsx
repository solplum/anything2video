import React from 'react';
import {clamp01, useFilm} from '../../../core';
import {MATH_COLORS, type MathTone} from '../palette';
import {TUNABLES} from '../tunables';
import {Epicycles, harmonicSystem} from './Epicycles';
import {Fiber, Focus, Plot, pathFor, samples, usePlot, type MathPlotRect, type Point} from './plot';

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
  const gaussian = props.mode === 'gaussian' ? props : undefined;
  const fixedSigma = gaussian?.sigma;
  if (fixedSigma !== undefined && (!Number.isFinite(fixedSigma) || fixedSigma <= 0)) {
    throw new Error('WaveDistribution sigma must be finite and positive');
  }
  // Keep the vertical scale fixed while the default sigma oscillates.
  const densityMax = gaussian?.densityMax ?? 1 / (Math.sqrt(2 * Math.PI) * (fixedSigma ?? 0.24));
  if (!Number.isFinite(densityMax) || densityMax <= 0) {
    throw new Error('WaveDistribution densityMax must be finite and positive');
  }
  const {frame, fps} = useFilm();
  const plot = usePlot(props);
  const {w, h} = plot;
  const {startFrame = 1, area = [-1, 1], tone = 'cyan'} = props;
  if (frame < startFrame) return null;

  const mode = props.mode ?? 'epicycles';
  const components = ('harmonics' in props ? props.harmonics : undefined) ?? harmonics;
  const time = (frame - startFrame) / fps;
  const circleX = w * 0.215;
  const plotLeft = w * (mode === 'epicycles' ? 0.445 : 0.07);
  const plotRight = w * 0.96;
  const radius = Math.min(h * 0.47, (plotLeft - circleX) * 0.92);
  const baseline = h * (mode === 'gaussian' ? 0.86 : 0.5);
  const waveHeight = mode === 'epicycles' ? radius : h * (mode === 'gaussian' ? 0.74 : 0.45);
  const sigma = fixedSigma ?? 0.29 + 0.05 * Math.sin(time * 1.4);
  const mean = gaussian?.mean ?? 0;
  const nodes = props.mode === 'standing' ? props.nodes ?? 2 : 0;
  if (!Number.isInteger(nodes) || nodes < 0) throw new Error('WaveDistribution nodes must be a nonnegative integer');

  const system = mode === 'epicycles' ? harmonicSystem(components, [circleX, baseline], radius, time, fps) : null;
  const color = MATH_COLORS[tone];
  const xAt = (x: number) => plotLeft + (x + 1) * (plotRight - plotLeft) / 2;
  const gaussianScale = 1 / (Math.sqrt(2 * Math.PI) * sigma * densityMax);
  const point = (x: number): Point => {
    if (system) return [xAt(x), system.heightAt((x + 1) / 2)];
    const value = mode === 'gaussian'
      ? gaussianScale * Math.exp(-0.5 * ((x - mean) / sigma) ** 2)
      : Math.sin((x + 1) * Math.PI * (nodes + 1) / 2) * Math.cos(2.6 * time);
    return [xAt(x), baseline - value * waveHeight];
  };
  const ticks = samples(13, plotLeft, plotRight).map((x, i) => {
    const length = i % 3 ? 4 : 7;
    return `M${x} ${baseline - length}v${length * 2}`;
  }).join(' ');
  const lo = Math.max(-1, Math.min(...area));
  const hi = Math.min(1, Math.max(...area));
  const curve = (a: number, b: number) => pathFor(samples(TUNABLES.wave.samples, a, b).map(point));
  const d = curve(-1, 1);
  const fill = lo === -1 && hi === 1 ? d : hi > lo ? curve(lo, hi) : '';
  return (
    <Plot {...plot}>
      {fill && <Energy d={`${fill} L${xAt(hi)} ${baseline} H${xAt(lo)} Z`} color={color}
        baseline={baseline} height={waveHeight} positiveOnly={mode === 'gaussian'} />}
      <path d={`M${plotLeft} ${baseline}H${plotRight} ${ticks}`} stroke={MATH_COLORS.axis} strokeWidth={1.4} fill="none" />
      {mode === 'gaussian' && [-1, 0, 1].map((i) => {
        const x = mean + i * sigma;
        if (x < -1 || x > 1) return null;
        const [px, py] = point(x);
        return <path key={i} d={`M${px} ${baseline + 7}V${py}`} stroke={i ? MATH_COLORS.muted : MATH_COLORS.gold}
          strokeDasharray={i ? '4 5' : undefined} strokeWidth={i ? 1.2 : 1.8} opacity={i ? 0.62 : 0.9} />;
      })}
      {system && <Epicycles system={system} left={plotLeft} color={color} />}
      <Fiber d={d} color={color} />
      {system && <Focus at={point(-1)} color={color} />}
      {mode === 'standing' && samples(nodes + 2, -1, 1).map((x) => (
        <circle key={x} cx={xAt(x)} cy={baseline} r={4.5} fill={MATH_COLORS.void} stroke={color} strokeWidth={2} />
      ))}
    </Plot>
  );
};

function Energy({d, baseline, height, color, positiveOnly}: {
  d: string; baseline: number; height: number; color: string; positiveOnly: boolean;
}) {
  const id = React.useId().replace(/:/g, '');
  return (positiveOnly ? [-1] : [-1, 1]).map((direction) => {
    const name = `wave-${id}-${direction < 0 ? 'up' : 'down'}`;
    return (
      <g key={direction}>
        <defs>
          <linearGradient id={name} gradientUnits="userSpaceOnUse" x1={0} x2={0} y1={baseline} y2={baseline + height * direction}>
            <stop offset="0" stopColor={color} stopOpacity={0} />
            <stop offset="0.45" stopColor={color} stopOpacity={0.15} />
            <stop offset="1" stopColor={color} stopOpacity={TUNABLES.wave.energy} />
          </linearGradient>
        </defs>
        <path d={d} fill={`url(#${name})`} />
      </g>
    );
  });
}
