import React from 'react';
import {clamp01, FONT_SANS, shockwaveRing, springImpulse, useFilm, type TimeHelper} from '../../core';
import {useKineticStageSize} from './actors';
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
  const {frame, fps = 30, time} = useFilm();
  const {width, safeBottom} = useKineticStageSize();
  if (!Number.isInteger(pulseFrames) || pulseFrames < 1) throw new Error('BeatAccentStamp pulseFrames must be a positive integer');
  if (frame < startFrame || (endFrame !== undefined && frame > endFrame)) return null;

  const waveDur = Math.max(10, pulseFrames + 4);
  const beat = time.isOnBeat(frame, 0, kind)
    ? frame
    : time.beatsIn(Math.max(startFrame, frame - waveDur + 1), frame - 1, kind).at(-1);
  const pulse = beat === undefined || frame - beat >= pulseFrames ? 0 : 1 - clamp01((frame - beat) / pulseFrames);
  const recoil = beat === undefined ? 0 : springImpulse(frame, beat, {amp: 0.14, f: 4.4, zeta: 0.42, fps});
  const baseRadius = Math.min(24, Math.round(fontSize * 0.3));
  const maxRadius = Math.max(baseRadius, Math.round(fontSize * 1.4));
  const wave = beat === undefined ? null : shockwaveRing(frame, beat, {durationFrames: waveDur, baseRadius, maxRadius, maxStroke: 5});
  const palette = getScreenPolarity(polarity);

  return (
    <div
      style={{
        position: 'absolute',
        left: x ?? width / 2,
        top: y ?? safeBottom / 2,
        transform: `translate(-50%, -50%) scale(${(1 + 0.2 * pulse ** 2 + recoil).toFixed(4)})`,
        color: pulse > 0 ? palette.accent : palette.fg,
        fontFamily: FONT_SANS,
        fontSize,
        fontWeight: 900,
        lineHeight: 1.05,
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      {wave?.active && (
        <svg
          width={Math.max(80, maxRadius * 2 + 20)}
          height={Math.max(80, maxRadius * 2 + 20)}
          viewBox={`${-(maxRadius + 10)} ${-(maxRadius + 10)} ${(maxRadius + 10) * 2} ${(maxRadius + 10) * 2}`}
          aria-hidden="true"
          style={{position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', pointerEvents: 'none'}}
        >
          <circle cx={0} cy={0} r={wave.radius} fill="none" stroke={palette.accent} strokeWidth={wave.strokeWidth} opacity={wave.opacity * 0.65} />
        </svg>
      )}
      {children}
    </div>
  );
};
