import React from 'react';
import {EASE, hashSeed, seg, useFilm} from '../../../core';
import {resolveInkColor, type InkToneKey} from '../palette';

export const InkBleedRing: React.FC<{
  id?: string;
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
}> = ({id = 'ring', cx, cy, rx, ry, startFrame, endFrame, tone = 'heavy'}) => {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.72 * raw + 0.28 * EASE.standard(raw);
  if (p <= 0) return null;

  const col = resolveInkColor(tone);
  const rY = ry ?? rx;
  const perim = Math.PI * 2 * Math.sqrt((rx * rx + rY * rY) * 0.5) + 30;
  const shift = hashSeed(id) % 180;
  return (
    <g stroke={col} fill="none" strokeLinecap="round">
      <ellipse cx={cx} cy={cy} rx={rx + 4} ry={rY + 4} strokeWidth={9 + p * 4}
        strokeDasharray={perim + 30} strokeDashoffset={(perim + 30) * (1 - p)} opacity={0.11 - p * 0.05} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={rY} strokeWidth="4.2"
        strokeDasharray={perim} strokeDashoffset={perim * (1 - p)} />
      <ellipse cx={cx} cy={cy} rx={rx + 5} ry={rY + 4} strokeWidth="1.3"
        strokeDasharray="48 17 2 6 109 85 9 3" strokeDashoffset={shift} opacity={0.48 * seg(raw, 0.78, 1)} />
      <ellipse cx={cx} cy={cy} rx={rx + 2} ry={rY + 1} strokeWidth="5.5"
        strokeDasharray={`27 ${perim * 0.46} 49 ${perim * 0.54}`} strokeDashoffset={shift}
        opacity={0.32 * seg(raw, 0.84, 1)} />
    </g>
  );
};
