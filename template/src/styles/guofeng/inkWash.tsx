import React from 'react';
import {breathe, drift, EASE, hashSeed, mulberry32, seg, useFilm} from '../../core';
import {resolveInkColor, type InkToneKey} from './palette';

function washContour(rng: () => number): string {
  const points = Array.from({length: 24}, (_, i) => {
    const a = i / 24 * Math.PI * 2;
    const r = 0.86 + rng() * 0.24;
    return {x: Math.cos(a) * r, y: Math.sin(a) * r};
  });
  const midpoint = (a: typeof points[number], b: typeof points[number]) =>
    `${((a.x + b.x) / 2).toFixed(4)} ${((a.y + b.y) / 2).toFixed(4)}`;
  return `M${midpoint(points[23], points[0])} ${points.map((point, i) =>
    `Q${point.x.toFixed(4)} ${point.y.toFixed(4)} ${midpoint(point, points[(i + 1) % points.length])}`).join(' ')} Z`;
}

export const InkWashCloud: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame?: number;
  radius?: number;
  tone?: InkToneKey | string;
  opacity?: number;
  seed?: number;
}> = ({x, y, startFrame, endFrame = startFrame + 48, radius = 180, tone = 'mid', opacity = 0.64, seed = 0}) => {
  const {frame} = useFilm();
  const gradient = `ink-wash-${React.useId()}`;
  const lobes = React.useMemo(() => {
    const rng = mulberry32(hashSeed('ink-wash', seed));
    return Array.from({length: 7}, (_, i) => {
      const angle = (i + rng() * 0.75) / 6 * Math.PI * 2;
      const distance = i === 0 ? 0 : 0.36 + rng() * 0.36;
      return {
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance * 0.67,
        size: i === 0 ? 0.82 : 0.42 + rng() * 0.34,
        shape: washContour(rng),
      };
    });
  }, [seed]);
  if (frame < startFrame) return null;

  const pigment = resolveInkColor(tone);
  const span = endFrame - startFrame;
  const float = drift(seed + 13, frame, {amp: 11, rotAmp: 1.1, freq: 0.48});
  const pulse = breathe(seed + 29, frame, 0.055, 0.55);
  return (
    <g aria-hidden="true"
      transform={`translate(${(x + float.dx).toFixed(1)} ${(y + float.dy).toFixed(1)}) rotate(${float.rot.toFixed(2)})`}
      opacity={opacity} pointerEvents="none">
      <defs>
        <radialGradient id={gradient} cx="48%" cy="46%" r="57%">
          <stop stopColor={pigment} stopOpacity={0.52} />
          <stop offset="55%" stopColor={pigment} stopOpacity={0.25} />
          <stop offset="84%" stopColor={pigment} stopOpacity={0.12} />
          <stop offset="97%" stopColor={pigment} stopOpacity={0.4} />
          <stop offset="100%" stopColor={pigment} stopOpacity={0.31} />
        </radialGradient>
      </defs>
      {lobes.map((lobe, i) => {
        const raw = seg(frame, startFrame + span * i / 20, endFrame);
        const p = 0.74 * raw + 0.26 * EASE.standard(raw);
        const r = radius * lobe.size * (0.07 + 0.93 * p) * pulse;
        return <path key={i} d={lobe.shape} fill={`url(#${gradient})`} stroke={pigment} strokeWidth={0.018}
          strokeOpacity={0.16 + 0.18 * (1 - p)} opacity={p}
          transform={`translate(${lobe.x * radius * p} ${lobe.y * radius * p}) scale(${r} ${r * 0.72})`} />;
      })}
    </g>
  );
};
