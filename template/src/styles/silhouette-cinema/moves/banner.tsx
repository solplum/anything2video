import React from 'react';
import {fbm1, hashSeed, mulberry32, useFilm} from '../../../core';
import {SILHOUETTE_COLORS} from '../palette';
import {TUNABLES} from '../tunables';

export interface TatteredWarBannerProps {
  readonly x?: number;
  readonly y?: number;
  readonly height?: number;
  readonly tiltDeg?: number;
  readonly bannerColor?: string;
  readonly rimColor?: string;
}

export const TatteredWarBanner: React.FC<TatteredWarBannerProps> = ({
  x = 1248,
  y = 824,
  height = 370,
  tiltDeg = 6,
  bannerColor = '#561917',
  rimColor = SILHOUETTE_COLORS.rimGold,
}) => {
  const {frame} = useFilm();
  const id = `flag-${React.useId().replace(/[^\w-]/g, '')}`;
  const {sections, mainWave, secondaryWave, fringeWave, tearCount, foldOpacity} = TUNABLES.banner;
  const t = (frame - 1) / 30;
  const gust = fbm1('sc-banner', t * 1.2, 2);
  const wave = (u: number) => Math.sin(8 * u - 4.2 * t + gust);
  const point = (u: number, v: number) => {
    const drag = Math.min(1, u) ** 1.6;
    const main = wave(u);
    const curl = Math.sin(16 * u - 6 * t + v * 1.6);
    const flutter = drag ** 2.5 * Math.sin(19 * t + v * 13) * fringeWave;
    const px = -4 - u * 200 + drag * (main * 9 + v * 6 + gust * 12);
    const py = 34 + 144 * v + drag * (main * mainWave + curl * secondaryWave + v * 20) + flutter;
    return `${px.toFixed(2)},${py.toFixed(2)}`;
  };
  const us = Array.from({length: sections + 1}, (_, i) => i / sections);
  const top = us.map(u => point(u, 0)).join('L');
  const bottom = us.slice().reverse().map(u => point(u, 1)).join('L');
  const edge = [[0.91, 0.1], [0.72, 0.18], [0.88, 0.21], [0.78, 0.32], [1.04, 0.42],
  [0.85, 0.46], [0.97, 0.55], [0.61, 0.63], [0.88, 0.66], [0.82, 0.8], [0.97, 0.82], [0.88, 0.88]];
  const rng = mulberry32(hashSeed('sc-burns'));
  const holes = Array.from({length: tearCount}, (_, i) => {
    const u = 0.12 + rng() * 0.47;
    const v = 0.085 + (i + 0.48 * rng()) * 0.84 / tearCount;
    const size = 0.012 + rng() * 0.104;
    return `M${point(u, v)}L${point(u + size, v - 0.025)}L${point(u + size * 0.68, v + 0.008)}L${point(u + 0.012, v + 0.04)}Z`;
  });
  const cloth = `M${top}L${edge.map(([u, v]) => point(u, v)).join('L')}L${bottom}Z${holes.join('')}`;

  return (
    <g transform={`translate(${x} ${y}) rotate(${tiltDeg}) translate(0 ${-height})`}>
      <defs><clipPath id={id}><path d={cloth} clipRule="evenodd" /></clipPath></defs>
      <path d={`M0 ${height}V0M-46 28H24`} stroke="#0B1018" strokeWidth={8} />
      <path d={`M-3 ${height}V8`} stroke={rimColor} strokeWidth={1.5} opacity=".72" />
      <path d="M-10 2L0 -34L10 2Z" fill="#0B1018" />
      <path d="M-10 2L0 -34L-4 -1Z" fill={rimColor} />
      <path d={cloth} fill={bannerColor} fillRule="evenodd" />
      <g clipPath={`url(#${id})`}>
        {us.slice(1).map((u, i) => {
          const a = us[i];
          const fold = wave(u);
          return (
            <path key={i} d={`M${point(a, 0)}L${point(u, 0)}L${point(u, 1)}L${point(a, 1)}Z`}
              fill={fold > 0 ? '#c14727' : '#020610'} opacity={Math.abs(fold) * foldOpacity} />
          );
        })}
        <path d={holes.join('')} stroke="#100a0d" fill="none" strokeWidth={3} />
      </g>
      <path d={`M${top}M${bottom}`} stroke={rimColor} fill="none" strokeWidth={1.6} strokeDasharray="52 14 42 4 18 64" opacity=".79" />
      {edge.filter((_, i) => i % 2 === 0).map(([u, v], i) => (
        <path key={i} d={`M${point(u - 0.08, v - 0.025)}Q${point(u + 0.06, v)} ${point(u + 0.12 + rng() * 0.12, v + 0.025)}Q${point(u + 0.06, v + 0.013)} ${point(u - 0.08, v + 0.024)}Z`}
          fill={i % 2 ? '#170e10' : bannerColor} />
      ))}
    </g>
  );
};
