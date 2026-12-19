import React from 'react';
import {useFilm} from '../../../core';
import {sampleBlinds} from '../stageGeometry';
import {TUNABLES} from '../tunables';
import {NOIR_COLORS as C} from '../palette';

const {blinds} = TUNABLES;
export const VenetianBlindLight: React.FC<{
  startFrame: number;
  endFrame: number;
  angle?: number;
  strength?: number;
}> = ({startFrame, endFrame, angle = blinds.angleDeg, strength = blinds.surfaceStrength}) => {
  const {frame} = useFilm();
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const {nx, ny, offset} = sampleBlinds(frame, {startFrame, endFrame, angle});
  const half = blinds.pitch * blinds.opening / 2;
  return (
    <svg aria-hidden="true" viewBox="-500 -210 1000 420" preserveAspectRatio="xMidYMid slice"
      width="100%" height="100%" style={{position: 'absolute', inset: 0, pointerEvents: 'none',
        mixBlendMode: 'screen', opacity: strength}}>
      <defs>
        <linearGradient id={`beam${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={C.silver} stopOpacity={0} />
          <stop offset=".21" stopColor={C.ivory} stopOpacity={0.38} />
          <stop offset=".72" stopColor={C.silver} stopOpacity={0.24} />
          <stop offset="1" stopColor={C.silver} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`pool${id}`} cx="75%" cy="33%" r="66%">
          <stop stopColor="white" />
          <stop offset=".4" stopColor="white" stopOpacity={0.66} />
          <stop offset=".62" stopColor="white" stopOpacity={0.10} />
          <stop offset=".91" stopColor="white" stopOpacity={0.36} />
          <stop offset="1" stopColor="white" stopOpacity={0} />
        </radialGradient>
        <mask id={`mask${id}`}>
          <rect x={-500} y={-210} width={1000} height={420} fill={`url(#pool${id})`} />
        </mask>
      </defs>
      <g mask={`url(#mask${id})`}>
        <g transform={`matrix(${ny} ${-nx} ${nx} ${ny} 0 0)`}>
          {Array.from({length: 21}, (_, i) => (
            <rect key={i} x={-600} y={offset+(i-10)*blinds.pitch-half-4} width={1200}
              height={2*half+8} fill={`url(#beam${id})`} />
          ))}
        </g>
      </g>
    </svg>
  );
};
