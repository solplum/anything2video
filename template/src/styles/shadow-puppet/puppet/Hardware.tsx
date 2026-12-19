import React from 'react';
import {SHADOW_COLORS as colors} from '../palette';
import {TUNABLES} from '../tunables';
import type {Paint} from './materials';
import type {Point, ResolvedPose} from './pose';

const {hardware} = TUNABLES;

export function BrassRivet({paint, at = [0, 0], r = hardware.rivetRadius}: {paint: Paint; at?: Point; r?: number}) {
  if (!paint) return null;
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${r / 5})`} strokeWidth={1}>
      <circle r={5.9} fill="#6d3919" />
      <circle r={5} fill={paint.brass} stroke="#442417" />
      <path d="M-4 2 Q0 5 4 2 Q0 8 -4 2 Z" fill="#512b14" opacity={0.66} stroke="none" />
      <circle r={1.35} fill="#502711" stroke={colors.brass} strokeWidth={0.6} />
      <path d="M-3.5-1 Q-3-3.5 0-3.7" fill="none" stroke={colors.brassHighlight} />
    </g>
  );
}

type Rod = ResolvedPose['rods'][number];

// The control point is halfway down the rod, so y(t) is linear.
function joint({pin: [x, y], end, endY, bow}: Rod, t: number) {
  const u = 1 - t;
  const height = endY - y;
  const px = u * u * x + 2 * u * t * bow + t * t * end;
  const dx = 2 * (u * (bow - x) + t * (end - bow));
  return `translate(${px} ${y + t * height}) rotate(${-Math.atan2(dx, height) * 180 / Math.PI})`;
}

export function BambooRods({rods, softness}: {rods: Rod[]; softness: number}) {
  const {rodWidth, rodCoreWidth, rodNodeSpacing} = hardware;
  return (
    <g fill="none" strokeLinecap="round" opacity={0.93 - 0.23 * softness}>
      {rods.map((rod, i) => {
        const {pin: [x, y], end, endY, bow} = rod;
        const d = `M${x} ${y} Q${bow} ${(y + endY) / 2} ${end} ${endY}`;
        const width = i === 0 ? rodWidth * 1.32 : rodWidth;
        const length = Math.hypot(end - x, endY - y);
        const nodes = Math.min(9, Math.floor(length / rodNodeSpacing + 0.25));
        return (
          <g key={i} stroke={colors.wood} strokeWidth={width}>
            <path d={d} opacity={0.17} strokeWidth={width + 1 + 5 * softness} />
            <path d={d} />
            <path d={d} pathLength={1} strokeDasharray="0.76 1" strokeWidth={width + 0.6} />
            <path d={d} stroke={i ? colors.brass : colors.bamboo} strokeWidth={rodCoreWidth} />
            <path d="M-2 5 H2 M-2 7 H2 M-2 9 H2" transform={joint(rod, 0)} strokeWidth={1.3} />
            {Array.from({length: nodes}, (_, k) => (
              <g key={k} transform={joint(rod, (k + 0.75) * rodNodeSpacing / length)}>
                <path d="M-2 0 H2" strokeWidth={2.4} />
                <path d="M-2 -0.5 H1" strokeWidth={0.85} stroke={colors.brassHighlight} />
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
