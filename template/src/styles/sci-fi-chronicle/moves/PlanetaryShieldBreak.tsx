import React from 'react';
import {clamp01, seg, useFilm} from '../../../core';
import {directAction} from '../../../core/narrative/direction';
import type {ClashReactionPose} from '../../../core/narrative';

const TUNABLES = {cell: 0.174, shards: 32, tint: '#FF7449'};

export interface PlanetaryShieldBreakProps {
  readonly cx: number;
  readonly cy: number;
  readonly r?: number;
  readonly clashPose: ClashReactionPose;
  /** Optional directional fracture, measured from the beam contact on the left rim. */
  readonly contactFrame?: number;
}

export const PlanetaryShieldBreak: React.FC<PlanetaryShieldBreakProps> = ({
  cx,
  cy,
  r = 252,
  clashPose,
  contactFrame,
}) => {
  const {frame} = useFilm();
  const uid = 'sf-shield-' + React.useId();
  if (contactFrame !== undefined) {
    const front = directAction(frame, contactFrame, 'sci-fi-chronicle', {settle: 26});
    if (front.dt >= 44) return null;
    const unit = Math.PI / 24;
    return <g transform={`translate(${cx} ${cy})`}>
      {Array.from({length: 48}, (_, i) => {
        const angle = (i - 23.5) * unit;
        const face = front.responseAt(1 - Math.abs(angle) / Math.PI);
        const t = Math.max(0, face.age);
        const spread = 1 - Math.exp(-t / 10);
        const compression = 34 * Math.sin(Math.PI * Math.min(1, t / 5));
        const dist = r - compression + spread * (105 + (i * 31) % 145);
        const x = dist * Math.cos(angle) + spread * 36;
        const y = dist * Math.sin(angle);
        const arc = r * unit * .49;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${angle * 180 / Math.PI + t * ((i % 7) - 3) * 2.8})`}
          opacity={(1 - seg(t, 10, 28)) * (.65 + .35 * face.energy)}>
          <path d={`M-4 ${-arc}L${5 + face.energy * 20} ${-arc * .92}L3 ${arc}L-5 ${arc * .74}Z`}
            fill={face.age >= 0 && t < 4 ? '#FFF5C0' : '#FF7548'} />
          {face.age >= 0 && <path d={`M${t * .6} 0l${10 + t * 1.45} ${(i % 5 - 2) * t * .36}`}
            stroke="#FFE1A3" strokeWidth={1.2 + t * .03} opacity={face.energy} />}
        </g>;
      })}
    </g>;
  }
  const {active, flash, heelDust, offsetX} = clashPose;
  // Dust opacity decays linearly after hit stop, independently of knockback distance.
  const progress = !active ? 0 : heelDust.length === 1 ? 0.1 * (1 - flash)
    : 0.1 + 0.9 * clamp01(1 - (heelDust[0]?.opacity ?? 0) / 0.62);
  if (progress >= 1) return null;
  const wave = 2.7 * Math.sqrt(progress);
  const direction = offsetX < 0 ? -1 : 1;
  const fracture = clamp01(progress * 3.8);
  return (
    <g transform={`translate(${cx} ${cy}) scale(${direction*r} ${r})`}>
      <defs>
        <radialGradient id={uid}>
          <stop offset=".55" stopColor={TUNABLES.tint} stopOpacity="0" />
          <stop offset=".945" stopColor="#FF3A10" stopOpacity=".1" />
          <stop offset="1" stopColor="#FF9F56" stopOpacity=".6" />
        </radialGradient>
        <clipPath id={uid + '-clip'}><circle r="1" /></clipPath>
      </defs>
      <g opacity={1 - clamp01(progress * 2.25)}>
        <circle r="1" fill={`url(#${uid})`} stroke={TUNABLES.tint} strokeWidth=".009" />
        <g clipPath={`url(#${uid}-clip)`} fill="none">
          {GRID.map(({path, distance}, i) => {
            const pulse = active ? Math.exp(-Math.abs(distance - wave) * 7) : 0;
            return <path key={i} d={path} stroke={pulse > 0.3 ? '#FFFAD7' : '#FF997A'}
              strokeWidth={0.003 + 0.006 * pulse} opacity={0.16 + pulse * 0.84} />;
          })}
          {active && (
            <>
              <circle cx="-1" r={wave} stroke="#FFE8AD" strokeWidth=".015" opacity=".92" />
              {CRACKS.map((d, i) => (
                <path key={i} d={d} stroke="#FFF6CF" strokeWidth=".009" pathLength="1"
                  strokeDasharray={`${fracture} 1`} />
              ))}
            </>
          )}
        </g>
      </g>
      {active && SHARDS.map(({x, y, angle, speed, size}, i) => {
        const fly = clamp01((progress - 0.065 - (x + 1) * 0.093) * 1.45);
        if (!fly || fly === 1) return null;
        const sx = x + Math.cos(angle) * fly * speed;
        const sy = y + Math.sin(angle) * fly * speed;
        return (
          <path key={i} d="M-.54 -.9 L.92 -.33 .31 1 -.46 .55 Z"
            transform={`translate(${sx} ${sy}) rotate(${angle * 57 + 240 * fly}) scale(${size})`}
            fill={flash > 0.15 ? '#FFF6D2' : TUNABLES.tint} fillOpacity=".52"
            stroke="#FFDA95" strokeWidth=".09" opacity={1 - fly} />
        );
      })}
    </g>
  );
};

// Azimuthal equidistant coordinates on the shell, projected onto the visible hemisphere.
function project(x: number, y: number) {
  const d = Math.hypot(x, y);
  const k = d ? Math.sin(Math.min(d, Math.PI / 2)) / d : 1;
  return [x * k, y * k];
}

function hexGrid() {
  const cells = [];
  const size = TUNABLES.cell;
  const limit = Math.ceil(Math.PI / (3 * size));
  for (let row = -limit; row <= limit; row++) {
    for (let col = -limit; col <= limit; col++) {
      const x = size * Math.sqrt(3) * (col + (row % 2) / 2);
      const y = size * row * 1.5;
      if (Math.hypot(x, y) > Math.PI / 2) continue;
      const [u, v] = project(x, y);
      const path = Array.from({length: 6}, (_, i) => {
        const a = Math.PI * (i / 3 + 0.5);
        return project(x + size * Math.cos(a), y + size * Math.sin(a)).join(' ');
      });
      cells.push({path: 'M' + path.join('L') + 'Z', distance: Math.hypot(u + 1, v)});
    }
  }
  return cells;
}

const GRID = hexGrid();
const CRACKS = Array.from({length: 8}, (_, i) => {
  const a = (i - 3.5) * 0.31;
  return 'M-1 0' + Array.from({length: 13}, (_, j) => {
    const bend = a + 0.12 * Math.sin(13 * i + j * 1.78);
    const distance = (j + 1) * 0.13;
    return `L${-1 + distance * Math.cos(bend)} ${distance * Math.sin(bend)}`;
  }).join('');
});
const SHARDS = Array.from({length: TUNABLES.shards}, (_, i) => {
  const angle = i * 2.39996;
  const radius = Math.sqrt((i + 1) / TUNABLES.shards);
  return {
    x: radius * Math.cos(angle), y: radius * Math.sin(angle), angle,
    speed: 0.52 + 0.26 * (i % 4), size: 0.028 + 0.017 * (i % 5),
  };
});
