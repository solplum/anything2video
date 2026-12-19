import React from 'react';
import {Lighting} from '../lighting';
import {hashSeed, mulberry32, useFilm} from '../../../core';
import {TUNABLES} from '../tunables';

export interface EmberFieldProps {
  readonly count?: number;
  readonly seed?: string;
  readonly color?: string;
}

export const EmberField: React.FC<EmberFieldProps> = ({
  count = 36,
  seed = 'silhouette-embers',
  color = '#FFD27A',
}) => {
  const {frame} = useFilm();
  const light = React.useContext(Lighting);
  const id = `bokeh-${React.useId().replace(/[^\w-]/g, '')}`;
  const {nearBokehRatio, trailFrames, nearMaxOpacity} = TUNABLES.embers;
  const travel = light?.emberFrame ?? frame - 1;
  const activity = light?.optics?.activity ?? 0.75;
  const particles = React.useMemo(() => {
    const rng = mulberry32(hashSeed('ember-field', seed, count));
    return Array.from({length: count}, (_, i) => ({
      base: rng() * 2350, offset: rng(), life: 210 + rng() * 265,
      r: 1.2 + rng() * 2.5, drift: 0.65 + rng() * 1.45, phase: rng() * 6.28,
      bokeh: i < Math.floor(count * nearBokehRatio),
    }));
  }, [count, seed, nearBokehRatio]);

  return (
    <g>
      <defs>
        <radialGradient id={id}>
          <stop stopColor={color} />
          <stop offset=".64" stopColor={color} stopOpacity=".55" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </radialGradient>
      </defs>
      {particles.map((p, i) => {
        const age = (travel / p.life + p.offset) % 1 * p.life;
        const at = (a: number) => ({
          x: p.base - p.drift * a + Math.sin(a * 0.05 + p.phase) * 13,
          y: 930 - 870 * a / p.life + Math.sin(a * 0.08 + p.phase) * 9,
        });
        const {x, y} = at(age);
        const pulse = 0.72 + 0.28 * Math.sin(age * 0.12 + p.phase);
        const alpha = Math.min(1, age / 44, (p.life - age) / 85) * pulse * Math.min(1, activity);
        if (p.bokeh) return <circle key={i} cx={x} cy={y} r={p.r * 9} fill={`url(#${id})`} opacity={nearMaxOpacity * alpha} />;
        if (i % 4 === 0) return <path key={i} transform={`translate(${x} ${y}) rotate(${age * 2})`}
          d="M-1 -5L3 0L0 4L-2 1Z" fill="#983a20" opacity={alpha} />;
        if (i % 2 === 1) {
          const tail = at(Math.max(0, age - trailFrames));
          return <line key={i} x1={tail.x} y1={tail.y} x2={x} y2={y} stroke={color}
            strokeWidth={p.r * 0.68} strokeLinecap="round" opacity={alpha} />;
        }
        return <circle key={i} cx={x} cy={y} r={p.r} fill={color} opacity={alpha} />;
      })}
    </g>
  );
};
