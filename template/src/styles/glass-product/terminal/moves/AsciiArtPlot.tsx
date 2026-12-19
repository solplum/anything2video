import React from 'react';
import {FONT_MONO, useFilm} from '../../../../core';
import {CRT_COLORS, resolveCrtColor, type CrtToneKey} from '../palette';

export const AsciiArtPlot: React.FC<{
  rows: string[];
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  rowStepFrames?: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
  rowTones?: Record<number, CrtToneKey>;
}> = ({
  rows,
  x,
  y,
  width = 1600,
  size = 42,
  startFrame,
  rowStepFrames = 4,
  hideAtFrame,
  tone = 'green',
  rowTones = {},
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const revealed = Math.min(rows.length, Math.floor((frame - startFrame) / Math.max(1, rowStepFrames)) + 1);
  const baseCol = resolveCrtColor(tone);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, pointerEvents: 'none'}}>
      {rows.slice(0, revealed).map((row, idx) => {
        const activeRow = idx === revealed - 1 && revealed < rows.length;
        const rCol = activeRow ? CRT_COLORS.phosphorBright : resolveCrtColor(rowTones[idx] ?? baseCol);
        return (
          <div
            key={idx}
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: size,
              lineHeight: 1.24,
              letterSpacing: '0.02em',
              color: rCol,
              whiteSpace: 'pre',
              textShadow: activeRow ? `0 0 14px ${CRT_COLORS.phosphor}` : `0 0 6px ${rCol}40`,
            }}
          >
            {row}
          </div>
        );
      })}
    </div>
  );
};
