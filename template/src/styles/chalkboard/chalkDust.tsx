import React from 'react';
import {easeOutCubic, hashSeed, mulberry32, seg, useFilm} from '../../core';
import {resolveChalkColor, type ChalkColorKey} from './slate';

export const ChalkDustBurst: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame?: number;
  mode?: 'impact' | 'erase';
  direction?: 1 | -1;
  radius?: number;
  color?: ChalkColorKey | string;
  seed?: number;
}> = ({x, y, startFrame, endFrame = startFrame + 22, mode = 'impact', direction = 1, radius = 76, color = 'white', seed = 0}) => {
  const {frame} = useFilm();
  const gradient = `chalk-dust-${React.useId()}`;
  if (frame < startFrame || frame >= endFrame) return null;

  const age = seg(frame, startFrame, endFrame);
  const spread = easeOutCubic(age);
  const fade = (1 - age) ** 2;
  const sweep = mode === 'erase' ? direction : 0;
  const pigment = resolveChalkColor(color);
  const rng = mulberry32(hashSeed('chalk-dust', seed));
  const grains = Array.from({length: 48}, (_, i) => {
    const angle = rng() * Math.PI * 2;
    const distance = radius * (0.18 + rng() * 0.82) * (0.08 + spread);
    const drift = sweep * radius * spread * (0.3 + 0.5 * rng());
    const size = 0.65 + rng() * 2.4;
    const opacity = 0.2 + rng() * 0.62;
    return <circle key={i} cx={Math.cos(angle) * distance + drift}
      cy={Math.sin(angle) * distance * 0.54 - radius * spread * 0.24 + radius * age ** 2 * 0.2}
      r={size} opacity={opacity} />;
  });

  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} opacity={fade} pointerEvents="none">
      <defs>
        <radialGradient id={gradient}>
          <stop stopColor={pigment} stopOpacity={0.32} />
          <stop offset="100%" stopColor={pigment} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={sweep * radius * spread * 0.48} cy={-radius * spread * 0.2}
        rx={radius * (0.14 + spread * 0.74)} ry={radius * (0.09 + spread * 0.34)} fill={`url(#${gradient})`} />
      <g fill={pigment}>{grains}</g>
    </g>
  );
};
