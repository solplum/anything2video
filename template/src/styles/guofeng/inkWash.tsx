import React from 'react';
import {seg, useFilm} from '../../core';
import {resolveInkColor, type InkToneKey} from './palette';
import {WetInk} from './WetInk';

export const InkWashCloud: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame?: number;
  radius?: number;
  tone?: InkToneKey | string;
  opacity?: number;
  seed?: number;
}> = ({x, y, startFrame, endFrame = startFrame + 48, radius = 180, tone = 'mid', opacity = 0.64, seed = 0}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;
  return (
    <g aria-hidden="true" pointerEvents="none" transform={`translate(${x} ${y})`}
      opacity={opacity * seg(p, 0, 0.22)}>
      <WetInk seed={seed} pigment={resolveInkColor(tone)} progress={p}
        spread={radius * 1.17 * Math.sqrt(p)} squash={0.63} />
    </g>
  );
};
