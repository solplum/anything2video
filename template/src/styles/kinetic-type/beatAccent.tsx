import React from 'react';
import {clamp01, FONT_SANS, useFilm, type TimeHelper} from '../../core';
import {getScreenPolarity, type PolarityMode} from './palette';

type BeatKind = NonNullable<Parameters<TimeHelper['nearestBeat']>[1]>;

export function snapToBeat(
  frame: number,
  time: Pick<TimeHelper, 'nearestBeat'>,
  {kind = 'beat', toleranceFrames = 4}: {kind?: BeatKind; toleranceFrames?: number} = {},
): number {
  const beat = time.nearestBeat(frame, kind);
  return beat !== null && Math.abs(frame - beat) <= toleranceFrames ? beat : frame;
}

export const BeatAccentStamp: React.FC<{
  children: React.ReactNode;
  x?: number;
  y?: number;
  startFrame?: number;
  endFrame?: number;
  kind?: BeatKind;
  polarity?: PolarityMode;
  fontSize?: number;
  pulseFrames?: number;
}> = ({children, x, y, startFrame = 1, endFrame, kind = 'downbeat', polarity = 'cream', fontSize = 132, pulseFrames = 6}) => {
  const {frame, time, width, safeBottom} = useFilm();
  if (!Number.isInteger(pulseFrames) || pulseFrames < 1) throw new Error('BeatAccentStamp pulseFrames must be a positive integer');
  if (frame < startFrame || (endFrame !== undefined && frame > endFrame)) return null;

  const beat = time.isOnBeat(frame, 0, kind)
    ? frame
    : time.beatsIn(Math.max(startFrame, frame - pulseFrames + 1), frame - 1, kind).at(-1);
  const pulse = beat === undefined ? 0 : 1 - clamp01((frame - beat) / pulseFrames);
  const palette = getScreenPolarity(polarity);

  return (
    <div style={{
      position: 'absolute', left: x ?? width / 2, top: y ?? safeBottom / 2,
      transform: `translate(-50%, -50%) scale(${(1 + 0.2 * pulse ** 2).toFixed(4)})`,
      color: pulse > 0 ? palette.accent : palette.fg,
      fontFamily: FONT_SANS, fontSize, fontWeight: 900, lineHeight: 1.05, whiteSpace: 'nowrap',
      pointerEvents: 'none',
    }}>
      {children}
    </div>
  );
};
