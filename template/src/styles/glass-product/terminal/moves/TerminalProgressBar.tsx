import React from 'react';
import {FONT_MONO, FONT_SANS, clamp01, easeOutCubic, seg, useFilm} from '../../../../core';
import {CRT_COLORS, resolveCrtColor, type CrtToneKey} from '../palette';

export const TerminalProgressBar: React.FC<{
  label: string;
  percent: number;
  x: number;
  y: number;
  width?: number;
  segments?: number;
  size?: number;
  startFrame: number;
  endFrame: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
  warnAbove?: number;
}> = ({
  label,
  percent,
  x,
  y,
  width = 1400,
  segments = 16,
  size = 44,
  startFrame,
  endFrame,
  hideAtFrame,
  tone = 'green',
  warnAbove = 101,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame + 5) return null;
  const exitFade = hideAtFrame !== undefined && frame >= hideAtFrame
    ? clamp01(1 - (frame - hideAtFrame) / 5)
    : 1;

  const raw = clamp01(seg(frame, startFrame, endFrame));
  const p = 0.25 * raw + 0.75 * easeOutCubic(raw);
  const curPct = Math.round(percent * p);
  const filled = Math.round((curPct / 100) * segments);
  const isWarn = curPct >= warnAbove;
  const col = isWarn ? CRT_COLORS.amber : resolveCrtColor(tone);
  const bar = `${'#'.repeat(filled)}${'-'.repeat(Math.max(0, segments - filled))}`;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        opacity: exitFade,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        pointerEvents: 'none',
      }}
    >
      <span style={{fontFamily: FONT_SANS, fontWeight: 700, fontSize: size, color: CRT_COLORS.phosphorBright, whiteSpace: 'nowrap'}}>
        {label}
      </span>
      <span style={{fontFamily: FONT_MONO, fontWeight: 700, fontSize: size, color: col, textShadow: `0 0 10px ${col}55`, whiteSpace: 'nowrap'}}>
        {`[${bar}] ${String(curPct).padStart(3, ' ')}%`}
      </span>
    </div>
  );
};
