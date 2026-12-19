import React from 'react';
import {hashSeed, mulberry32, seg} from '../../core';
import {TUNABLES} from './tunables';

const {samples, grains, edgeOpacity, poolOpacity} = TUNABLES.wash;

function inkGeometry(seed: number) {
  const rng = mulberry32(hashSeed('xuan-wet', seed));
  const phase = rng() * Math.PI * 2;
  const points = Array.from({length: samples}, (_, i) => {
    const a = i * Math.PI * 2 / samples;
    const r = 91 + 9 * Math.sin(a * 3 + phase) + 6 * Math.sin(a * 5 - phase)
      + 3.8 * Math.cos(a * 9) + 2.2 * Math.sin(a * 17 + phase) + rng() * 5;
    return {x: Math.cos(a), y: Math.sin(a), r};
  });
  const contour = (offset: number, wobble: number) => {
    const pts = points.map(({x, y, r}) => {
      const radius = r + offset + (rng() - 0.5) * wobble;
      return [x * radius, y * radius];
    });
    const mid = (i: number) => {
      const a = pts[i], b = pts[(i + 1) % samples];
      return `${((a[0] + b[0]) / 2).toFixed(2)} ${((a[1] + b[1]) / 2).toFixed(2)}`;
    };
    return `M${mid(samples - 1)}` + pts.map(([x, y], i) =>
      `Q${x.toFixed(2)} ${y.toFixed(2)} ${mid(i)}`).join('') + 'Z';
  };
  const flecks = Array.from({length: grains}, () => {
    const {x, y, r} = points[Math.floor(rng() * samples)];
    const d = r + rng() * 14 - 9;
    const l = 0.25 + rng() ** 3 * 2.4;
    return `M${(x*d).toFixed(1)} ${(y*d).toFixed(1)}l${(x*l).toFixed(2)} ${(y*l).toFixed(2)}`;
  }).join('');
  return {edge: contour(0, 3), fringe: contour(3, 6), retreat: contour(-6, 8), flecks};
}

export const WetInk: React.FC<{
  seed: number;
  pigment: string;
  progress: number;
  spread: number;
  squash: number;
}> = ({seed, pigment, progress, spread, squash}) => {
  const uid = React.useId().replace(/:/g, '');
  const gradient = `wash-${uid}`;
  const shape = React.useMemo(() => inkGeometry(seed), [seed]);
  const backrun = seg(progress, 0.43, 0.92);
  const wet = 1 - seg(progress, 0.14, 1);
  return (
    <g transform={`scale(${spread / 100} ${spread * squash / 100})`} fill={pigment}>
      <defs>
        <radialGradient id={gradient} cx="44%" cy="46%" r="57%">
          <stop stopColor={pigment} stopOpacity={0.67 + wet * 0.24} />
          <stop offset=".55" stopColor={pigment} stopOpacity=".34" />
          <stop offset=".86" stopColor={pigment} stopOpacity=".09" />
          <stop offset="1" stopColor={pigment} stopOpacity=".23" />
        </radialGradient>
      </defs>
      <path d={shape.fringe} opacity={0.05 + 0.04 * wet} />
      <path d={shape.edge} fill={`url(#${gradient})`} />
      <path d={shape.retreat} fill={`url(#${gradient})`} opacity={poolOpacity}
        transform={`translate(-25 10) scale(${0.56 + 0.09 * progress} 0.67)`} />
      <path d={shape.edge} fill={`url(#${gradient})`} opacity={poolOpacity * 0.84}
        transform={`translate(43 -23) scale(0.41 ${0.48 + 0.06 * progress})`} />
      <g stroke={pigment} fill="none" strokeLinecap="round">
        <path d={shape.edge} strokeWidth={0.55 + wet} opacity={edgeOpacity} strokeDasharray="27 7 2 9 46 15" />
        <path d={shape.retreat} strokeWidth="0.85" opacity={backrun * 0.19} strokeDasharray="6 18 41 36"
          transform={`scale(${1.05 - backrun * 0.05})`} />
        <path d={shape.flecks} strokeWidth="0.54" opacity={progress * 0.41} />
      </g>
    </g>
  );
};
