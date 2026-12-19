import React from 'react';
import {fbm1, useFilm} from '../../../core';
import {TUNABLES} from '../tunables';

export interface ShutterWindowLightProps {
  readonly cx?: number;
  readonly cy?: number;
  readonly radius?: number;
  readonly beamAngle?: number;
}

export const ShutterWindowLight: React.FC<ShutterWindowLightProps> = ({
  cx = 960,
  cy = 340,
  radius = 220,
  beamAngle = 0,
}) => {
  const {frame} = useFilm();
  const id = `sc-win-${React.useId().replace(/[^\w-]/g, '')}`;
  const {beamOpacity, beamSpread, mullionWidth, dustCount} = TUNABLES.window;
  const t = (frame - 1) / 30;
  const r = radius;
  const bars = 7;
  const half = r / bars - mullionWidth / 2;
  const slope = Math.tan((beamAngle - 9) * Math.PI / 180);
  const floor = 848 - cy;
  const drift = slope * floor;
  const columns = Array.from({length: bars}, (_, i) => (i - 3) * 2 * r / bars);
  return (
    <g transform={`translate(${cx} ${cy})`}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor="#46628a" />
          <stop offset=".52" stopColor="#172942" />
          <stop offset="1" stopColor="#060c18" />
        </radialGradient>
        <linearGradient id={`${id}-light`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ebf7ff" />
          <stop offset="1" stopColor="#6f97bc" />
        </linearGradient>
        <linearGradient id={`${id}-shaft`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#d9f3ff" />
          <stop offset="1" stopColor="#87c4ff" stopOpacity=".17" />
        </linearGradient>
        <clipPath id={`${id}-arch`}><circle r={r} /></clipPath>
      </defs>
      <path d={`M-4000 -4000H4000V${floor}H-4000Z`} fill="#060c18" />
      <ellipse rx={r * 3.8} ry={r * 3.1} fill={`url(#${id})`} />
      <path d={`M-4000 ${floor}H4000V4000H-4000Z`} fill="#0a1423" />
      <circle r={r + 16} fill="#0b1422" stroke="#6384a0" strokeWidth={2} />
      <circle r={r} fill={`url(#${id}-light)`} stroke="#c5e6ff" strokeWidth={4} />
      <g clipPath={`url(#${id}-arch)`} fill="#142339">
        {columns.slice(1).map(x => <rect key={x} x={x - half - mullionWidth} y={-r}
          width={mullionWidth} height={r * 2} stroke="#304459" strokeWidth={2} />)}
        {[-0.52, 0.46].map(v => <rect key={v} x={-r} y={r * v} width={2 * r} height={mullionWidth * 1.4} />)}
        <circle r={r} fill="none" stroke="#20334b" strokeWidth={19} cx={slope * r * 0.28} cy={-6} />
      </g>
      {columns.map(x => {
        const rim = (u: number) => Math.sqrt(Math.max(0, r * r - u * u));
        const left = x - half;
        const right = x + half;
        const a = (x - half) * beamSpread + drift;
        const b = (x + half) * beamSpread + drift;
        const pt = (u: number, f: number) => {
          const depth = 1.7 * r * f;
          return `${u * beamSpread * (1 + 0.42 * f) + drift + depth * (slope - 0.68)} ${floor + depth}`;
        };
        return (
          <g key={x}>
            <path d={`M${left} ${rim(left)}A${r} ${r} 0 0 0 ${right} ${rim(right)}L${b} ${floor}H${a}Z`}
              fill={`url(#${id}-shaft)`} opacity={beamOpacity} />
            {[[0, 0.22], [0.26, 0.69], [0.73, 1]].map(([u, v]) => {
              return <path key={u} d={`M${pt(left, u)}L${pt(right, u)}L${pt(right, v)}L${pt(left, v)}Z`}
                fill="#a7d7ff" opacity={0.18 - u * 0.14} />;
            })}
          </g>
        );
      })}
      {Array.from({length: dustCount}, (_, i) => {
        const u = (i * 0.61 + t * 0.072) % 1;
        const x = columns[i % bars] * (1 + (beamSpread - 1) * u) + drift * u;
        return <circle key={i} cx={x + fbm1(i, t * 0.42) * 17} cy={r + (floor - r) * u}
          r={1 + i % 3 * 0.6} fill="#d3ecff" opacity={Math.sin(u * Math.PI) * 0.49} />;
      })}
    </g>
  );
};
