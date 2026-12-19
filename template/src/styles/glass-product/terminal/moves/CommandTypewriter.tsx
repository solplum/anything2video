import React from 'react';
import {FONT_MONO, FONT_SANS, clamp01, easeInOutCubic, seg, springStep, SPRING, useFilm} from '../../../../core';
import {CRT_COLORS, resolveCrtColor, type CrtToneKey} from '../palette';

export const CommandTypewriter: React.FC<{
  prompt?: string;
  command: string;
  outputLines?: Array<{text: string; tone?: CrtToneKey}>;
  x: number;
  y: number;
  width?: number;
  size?: number;
  startFrame: number;
  typeEndFrame: number;
  outputStartFrame?: number;
  outputStepFrames?: number;
  hideAtFrame?: number;
  tone?: CrtToneKey | string;
}> = ({
  prompt = 'root@crt:~#',
  command,
  outputLines = [],
  x,
  y,
  width = 1600,
  size = 48,
  startFrame,
  typeEndFrame,
  outputStartFrame,
  outputStepFrames = 14,
  hideAtFrame,
  tone = 'bright',
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  if (hideAtFrame !== undefined && frame >= hideAtFrame + 5) return null;
  const exitFade = hideAtFrame !== undefined && frame >= hideAtFrame
    ? clamp01(1 - (frame - hideAtFrame) / 5)
    : 1;

  const chars = Array.from(command);
  const rawType = clamp01(seg(frame, startFrame, typeEndFrame));
  const p = 0.28 * rawType + 0.72 * easeInOutCubic(rawType);
  const visCount = Math.min(chars.length, Math.floor(p * (chars.length + 0.99)));
  const typed = chars.slice(0, visCount).join('');
  const cursorOn = Math.floor(frame / 14) % 2 === 0;
  const col = resolveCrtColor(tone);
  const outBase = outputStartFrame ?? typeEndFrame + 4;
  const lastOutFrame = outBase + Math.max(0, outputLines.length - 1) * outputStepFrames;
  const waitingIdle = frame >= lastOutFrame && outputLines.length > 0;

  return (
    <div style={{position: 'absolute', left: x, top: y, width, opacity: exitFade, pointerEvents: 'none'}}>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 14, flexWrap: 'wrap'}}>
        <span
          style={{
            fontFamily: FONT_MONO,
            fontWeight: 700,
            fontSize: Math.max(32, Math.round(size * 0.78)),
            color: CRT_COLORS.phosphorMid,
          }}
        >
          {prompt}
        </span>
        <span
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: size,
            color: col,
            textShadow: `0 0 12px ${col}55`,
          }}
        >
          {typed}
          {frame < outBase || outputLines.length === 0 ? (
            <span
              style={{
                display: 'inline-block',
                width: Math.round(size * 0.48),
                height: Math.round(size * 0.88),
                marginLeft: 6,
                verticalAlign: 'text-bottom',
                backgroundColor: cursorOn ? CRT_COLORS.phosphor : 'transparent',
                boxShadow: cursorOn ? `0 0 10px ${CRT_COLORS.phosphor}` : 'none',
              }}
            />
          ) : null}
        </span>
      </div>

      {outputLines.map((ln, idx) => {
        const showF = outBase + idx * outputStepFrames;
        if (frame < showF) return null;
        const lCol = resolveCrtColor(ln.tone ?? 'green');
        const lineP = clamp01(springStep((frame - showF) / 30, SPRING.snappy));
        return (
          <div
            key={idx}
            style={{
              marginTop: 14,
              paddingLeft: 18,
              borderLeft: `4px solid ${lCol}`,
              fontFamily: FONT_SANS,
              fontWeight: 700,
              fontSize: Math.max(40, Math.round(size * 0.92)),
              lineHeight: 1.32,
              color: lCol,
              textShadow: `0 0 10px ${lCol}44`,
              opacity: 0.2 + 0.8 * lineP,
              transform: `translateX(${((1 - lineP) * 14).toFixed(1)}px)`,
            }}
          >
            {ln.text}
          </div>
        );
      })}
      {waitingIdle ? (
        <div style={{marginTop: 16, display: 'flex', alignItems: 'center', gap: 12}}>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontWeight: 700,
              fontSize: Math.max(28, Math.round(size * 0.68)),
              color: CRT_COLORS.phosphorDim,
            }}
          >
            {prompt}
          </span>
          <span
            style={{
              display: 'inline-block',
              width: Math.round(size * 0.44),
              height: Math.round(size * 0.82),
              backgroundColor: cursorOn ? CRT_COLORS.phosphor : 'transparent',
              boxShadow: cursorOn ? `0 0 8px ${CRT_COLORS.phosphor}` : 'none',
            }}
          />
        </div>
      ) : null}
    </div>
  );
};
