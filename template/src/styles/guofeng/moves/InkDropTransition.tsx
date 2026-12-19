import React from 'react';
import {clamp01, EASE, seg, SPRING, springTo, useFilm} from '../../../core';
import {resolveInkColor, type InkToneKey} from '../palette';
import {WetInk} from '../WetInk';

export const InkDropTransition: React.FC<{
  cx: number;
  cy: number;
  maxRadius: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  seed?: number;
}> = ({cx, cy, maxRadius, startFrame, endFrame, tone = 'mid', seed = 613}) => {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  if (raw <= 0) return null;
  const span = Math.max(1, endFrame - startFrame);
  const spring = clamp01(springTo(Math.min(frame, endFrame), startFrame, 0.06, 1, SPRING.gentle));
  const spread = 0.7 * spring + 0.3 * (0.75 * raw + 0.25 * EASE.standard(raw));
  const settle = seg(frame, endFrame, endFrame + Math.min(24, span));
  return (
    <g transform={`translate(${cx} ${cy})`} opacity={0.85 - 0.18 * settle}>
      <WetInk seed={seed} pigment={resolveInkColor(tone)} progress={raw}
        spread={maxRadius * (spread + raw * (1 - spread))} squash={0.91} />
    </g>
  );
};
