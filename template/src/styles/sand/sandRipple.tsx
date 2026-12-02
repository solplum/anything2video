import React from 'react';
import {easeOutCubic, hashSeed, mulberry32, seg, useFilm} from '../../core';
import {SAND_COLORS} from './palette';

export const SandRippleWave: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame?: number;
  radius?: number;
  seed?: number;
}> = ({x, y, startFrame, endFrame = startFrame + 36, radius = 250, seed = 0}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame >= endFrame) return null;

  const life = endFrame - startFrame;
  const phase = mulberry32(hashSeed('sand-ripple-edge', seed))() * Math.PI * 2;
  const edge = (angle: number) => 1 + 0.035 * Math.sin(5 * angle + phase) + 0.018 * Math.sin(13 * angle - phase);

  return (
    <g aria-hidden="true" transform={`translate(${x} ${y})`} pointerEvents="none">
      {[0, Math.round(life * 0.23)].map((delay, ring) => {
        const onset = startFrame + delay;
        if (frame < onset) return null;
        const p = seg(frame, onset, endFrame);
        const crest = radius * (0.06 + 0.9 * easeOutCubic(p)) * (ring === 0 ? 1 : 0.73);
        const opacity = Math.min(1, p * 8) * (1 - p) ** 1.5;
        const ridge = (offset: number) => Array.from({length: 96}, (_, i) => {
          const angle = i / 96 * Math.PI * 2;
          const r = Math.max(0, crest * edge(angle) + offset);
          return `${(r * Math.cos(angle)).toFixed(2)},${(r * Math.sin(angle)).toFixed(2)}`;
        }).join(' ');
        const rng = mulberry32(hashSeed('sand-ripple-grains', seed, ring));

        return (
          <g key={ring} opacity={opacity}>
            <polygon points={ridge(-5)} fill="none" stroke={SAND_COLORS.backlitDeep} strokeWidth={8} opacity={0.58} />
            <polygon points={ridge(2)} fill="none" stroke={SAND_COLORS.sandRidge} strokeWidth={4} opacity={0.72} />
            {Array.from({length: 120}, (_, i) => {
              const angle = rng() * Math.PI * 2;
              const offset = rng() * 30 - 15;
              const grain = Math.max(0, crest * edge(angle) + offset + 5 * Math.exp(-((offset / 8) ** 2)));
              return <circle key={i} cx={grain * Math.cos(angle)} cy={grain * Math.sin(angle)} r={0.65 + rng() * 1.75}
                opacity={0.4 + rng() * 0.55} fill={offset < 0 ? SAND_COLORS.backlitMid : SAND_COLORS.sandRidge} />;
            })}
          </g>
        );
      })}
    </g>
  );
};
