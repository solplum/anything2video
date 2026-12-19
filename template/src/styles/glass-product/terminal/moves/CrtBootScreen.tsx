import React from 'react';
import {FONT_MONO, FONT_SANS, clamp01, easeOutExpo, seg, useFilm} from '../../../../core';
import {CRT_COLORS} from '../palette';

export const CrtBootScreen: React.FC<{
  x: number;
  y: number;
  width?: number;
  biosTitle?: string;
  rows: string[];
  startFrame: number;
  endFrame: number;
  hideAtFrame?: number;
  size?: number;
}> = ({
  x,
  y,
  width = 1480,
  biosTitle = 'A2V-CRT BIOS v3.04 // PHOSPHOR MONITOR SELF-TEST',
  rows,
  startFrame,
  endFrame,
  hideAtFrame,
  size = 42,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame) return null;

  const warm = clamp01(easeOutExpo(seg(frame, startFrame, Math.min(endFrame, startFrame + 14))));
  const lineCount = rows.length;
  const pRows = clamp01(seg(frame, startFrame + 6, endFrame));
  const shown = Math.max(0, Math.min(lineCount, Math.floor(pRows * (lineCount + 0.99))));
  const memKb = Math.round(clamp01(seg(frame, startFrame + 4, endFrame - 4)) * 640);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        transformOrigin: '50% 50%',
        transform: warm < 0.99 ? `scaleY(${Math.max(0.04, warm).toFixed(3)})` : undefined,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_MONO,
          fontWeight: 700,
          fontSize: Math.round(size * 0.72),
          color: CRT_COLORS.amber,
          marginBottom: 14,
          textShadow: '0 0 10px rgba(255, 179, 71, 0.45)',
        }}
      >
        {biosTitle}
      </div>
      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: size,
          color: CRT_COLORS.phosphor,
          marginBottom: 18,
          textShadow: '0 0 10px rgba(125, 255, 138, 0.4)',
        }}
      >
        {`MEM_CHECK: ${String(memKb).padStart(3, ' ')} KB ${memKb >= 640 ? '[OK]' : '...'}`}
      </div>
      {rows.slice(0, shown).map((line, i) => (
        <div
          key={i}
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.4,
            color: i === rows.length - 1 ? CRT_COLORS.phosphorBright : CRT_COLORS.phosphor,
            textShadow: '0 0 8px rgba(125, 255, 138, 0.35)',
          }}
        >
          {line}
        </div>
      ))}
    </div>
  );
};
