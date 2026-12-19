import React from 'react';
import {seg, useFilm} from '../../../core';
import {Ship} from './Ship';

const TUNABLES = {laneWidth: 27, drift: 0.22, trailSpan: 0.078, samples: 10};

function cubicPt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): {x: number; y: number; angleDeg: number} {
  const mt = 1 - t;
  const x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];
  const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
  const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
  return {x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI};
}

export interface FleetArcSwarmProps {
  readonly p0: [number, number];
  readonly p1: [number, number];
  readonly p2: [number, number];
  readonly p3: [number, number];
  readonly count?: number;
  readonly faction?: 'human' | 'enemy';
  readonly startFrame?: number;
  readonly endFrame?: number;
}

export const FleetArcSwarm: React.FC<FleetArcSwarmProps> = ({
  p0,
  p1,
  p2,
  p3,
  count = 14,
  faction = 'human',
  startFrame = 1,
  endFrame = 240,
}) => {
  const {frame} = useFilm();
  const drift = seg(frame, startFrame, endFrame) * TUNABLES.drift;
  return (
    <g>
      {Array.from({length: count}, (_, i) => {
        const lane = ((i % 3) - 1) * TUNABLES.laneWidth;
        const t = 0.1 + i / count * 0.65 + drift;
        const scale = i % 5 === 0 ? 1.16 : i % 3 === 1 ? 0.96 : 0.82;
        const sample = (u: number) => {
          const pt = cubicPt(p0, p1, p2, p3, u);
          const angle = pt.angleDeg * Math.PI / 180;
          return {
            x: pt.x - lane * Math.sin(angle),
            y: pt.y + lane * Math.cos(angle),
            angle,
          };
        };
        const pose = sample(t);
        const history = Array.from({length: TUNABLES.samples}, (_, j) =>
          sample(t - TUNABLES.trailSpan * (1 - j / (TUNABLES.samples - 1)))
        );
        return <Ship key={i} pose={pose} history={history} scale={scale} faction={faction} />;
      })}
    </g>
  );
};
