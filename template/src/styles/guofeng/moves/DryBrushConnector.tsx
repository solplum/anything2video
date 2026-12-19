import React from 'react';
import {brushNormal, pathMaskBounds} from '../../pathGeometry';
import {EASE, hashSeed, mulberry32, seg, useFilm} from '../../../core';
import {resolveInkColor, type InkToneKey} from '../palette';

/** Native move 4: Multi-filament dry-brush connector ("枯笔飞白") across scroll negative space */
export const DryBrushConnector: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  strokeWidth?: number;
}> = ({d, length, startFrame, endFrame, tone = 'heavy', strokeWidth = 10}) => {
  const {frame} = useFilm();
  const instanceId = React.useId().replace(/:/g, '');
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.75 * raw + 0.25 * EASE.standard(raw);
  if (p <= 0) return null;

  const col = resolveInkColor(tone);
  const dash = length + 30;
  const maskId = `drybrush-mask-${instanceId}`;
  const [nx, ny] = brushNormal(d);
  const rng = mulberry32(hashSeed('dry', d));
  const gaps = (density: number) => Array.from({length: 4}, () =>
    `${(length * density * (0.5 + rng())).toFixed(1)} ${(6 + rng() * 18).toFixed(1)}`
  ).join(' ');
  const filaments = [
    {offset: -strokeWidth * 0.42, w: strokeWidth * 0.28, op: 0.78, gap: gaps(0.19)},
    {offset: -strokeWidth * 0.08, w: strokeWidth * 0.42, op: 0.92, gap: undefined},
    {offset: strokeWidth * 0.26, w: strokeWidth * 0.24, op: 0.65, gap: gaps(0.22)},
    {offset: strokeWidth * 0.5, w: strokeWidth * 0.11, op: 0.5, gap: gaps(0.1)},
  ];

  return (
    <g>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" {...pathMaskBounds(d, strokeWidth * 1.6)}>
          <path
            d={d}
            fill="none"
            stroke="#ffffff"
            strokeWidth={strokeWidth * 3.2}
            strokeLinecap="round"
            strokeDasharray={dash}
            strokeDashoffset={dash * (1 - p)}
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        {filaments.map((f, idx) => (
          <g key={idx} transform={`translate(${(nx * f.offset).toFixed(2)}, ${(ny * f.offset).toFixed(2)})`}>
            <path
              d={d}
              fill="none"
              stroke={col}
              strokeWidth={f.w}
              strokeLinecap="round"
              opacity={f.op}
              strokeDasharray={f.gap}
            />
          </g>
        ))}
      </g>
    </g>
  );
};
