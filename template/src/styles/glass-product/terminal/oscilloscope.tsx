import React from 'react';
import {useFilm} from '../../../core';
import {CRT_COLORS} from './palette';

const TAU = Math.PI * 2;
const graticule = [
  ...Array.from({length: 9}, (_, i) => `M${40 * (i + 1)} 0V240`),
  ...Array.from({length: 5}, (_, i) => `M0 ${40 * (i + 1)}H400`),
].join(' ');

export const OscilloscopeTrace: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame?: number;
  endFrame?: number;
  mode?: 'lissajous' | 'waveform';
  tone?: 'green' | 'amber';
  xHarmonic?: number;
  yHarmonic?: number;
}> = ({x, y, width, height, startFrame = 1, endFrame, mode = 'lissajous', tone = 'green', xHarmonic = 3, yHarmonic = 2}) => {
  const {frame, fps} = useFilm();
  if (frame < startFrame || (endFrame !== undefined && frame > endFrame)) return null;

  const sweep = (frame - startFrame) / fps * 1.25;
  const color = tone === 'amber' ? CRT_COLORS.amber : CRT_COLORS.phosphor;
  const hot = tone === 'amber' ? '#ffe7b4' : CRT_COLORS.phosphorBright;
  const point = (sample: number) => {
    const u = sample % 1;
    const a = u * TAU;
    const phase = sample * 0.56;
    const px = mode === 'waveform' ? 10 + 380 * u : 200 + 164 * Math.sin(xHarmonic * a + phase + 0.65);
    return [px, 120 + 82 * Math.sin(yHarmonic * a + phase)] as const;
  };
  const [headX, headY] = point(sweep);
  const phosphor = Array.from({length: 10}, (_, i) => {
    const end = sweep - (9 - i) / 10;
    if (end <= 0) return null;
    const start = Math.max(0, end - 0.1);
    let previousCycle = -1;
    const d = Array.from({length: 25}, (_, j) => {
      const sample = start + (end - start) * j / 24;
      const [px, py] = point(sample);
      const cycle = Math.floor(sample);
      const move = j === 0 || (mode === 'waveform' && cycle !== previousCycle);
      previousCycle = cycle;
      return `${move ? 'M' : 'L'}${px.toFixed(2)} ${py.toFixed(2)}`;
    }).join(' ');
    const light = Math.exp(-(9 - i) / 3.8);
    return (
      <g key={i}>
        <path d={d} stroke={color} strokeWidth={9} opacity={0.23 * light} />
        <path d={d} stroke={i >= 8 ? hot : color} strokeWidth={2.4} opacity={0.87 * light} />
      </g>
    );
  });

  return (
    <svg aria-hidden="true" width={width} height={height} viewBox="0 0 400 240" preserveAspectRatio="none"
      style={{position: 'absolute', left: x, top: y, pointerEvents: 'none'}}>
      <path d={graticule} fill="none" stroke={color} strokeWidth={0.65} opacity={0.17} />
      <path d="M200 0V240 M0 120H400" fill="none" stroke={color} strokeWidth={1} opacity={0.34} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">{phosphor}</g>
      <circle cx={headX} cy={headY} r={5.5} fill={color} opacity={0.32} />
      <circle cx={headX} cy={headY} r={2.5} fill={hot} />
    </svg>
  );
};
