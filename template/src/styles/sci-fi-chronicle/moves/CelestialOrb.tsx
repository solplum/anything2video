import React from 'react';
import {OrbSurface} from '../webgl/OrbSurface';
import type {Material} from '../webgl/glsl/program';
import {SCIFI_COLORS} from '../palette';

const TUNABLES = {speed: 0.55};

export interface CelestialOrbProps {
  readonly kind: Material | 'devourer' | 'dyson-sun';
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly spinSpeed?: number;
}

export const CelestialOrb: React.FC<CelestialOrbProps> = ({kind, cx, cy, r, spinSpeed = TUNABLES.speed}) => {
  const material = kind === 'devourer' ? 'lava' : kind === 'dyson-sun' ? 'solar' : kind;
  const rim = material === 'solar' ? '#FFE480' : material === 'mars' ? '#FFAA66' : SCIFI_COLORS.fresnelCyan;
  const ringColor = material !== 'lava' && material !== 'void' ? rim : undefined;
  return <OrbSurface kind={material} cx={cx} cy={cy} r={r} spinSpeed={spinSpeed} ringColor={ringColor} />;
};
