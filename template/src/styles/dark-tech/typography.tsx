import React from 'react';
import {
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  ManifestBuilder,
  clamp01,
  easeOutCubic,
  easeOutExpo,
  seg,
  useFilm,
  worldToScreen,
  type CameraState,
} from '../../core';
import {DARK_TECH_COLORS, resolveDarkTechColor, type DarkTechToneKey} from './palette';

export function emitDarkTechTextEvents(
  manifest: ManifestBuilder,
  opts: {
    id: string;
    text: string;
    x: number;
    y: number;
    size: number;
    startFrame: number;
    endFrame: number;
    toFrame: number;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    sound?: 'data_pulse' | 'hit' | 'whoosh' | 'click' | 'none';
    cam?: CameraState;
  }
): void {
  const {
    id,
    text,
    x,
    y,
    size,
    startFrame,
    endFrame,
    toFrame,
    align = 'left',
    pan = 0,
    pass = false,
    sound = 'data_pulse',
    cam,
  } = opts;

  if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: sound === 'hit' ? 0.72 : 0.62,
      pan,
      duration: sound === 'whoosh' ? 0.35 : 0.16,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.02 : ch === ' ' ? size * 0.34 : size * 0.6;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const [sx0, sy0] = cam ? worldToScreen(wx0, wy0, cam) : [wx0, wy0];
  const [sx1, sy1] = cam ? worldToScreen(wx0 + w, wy0 + size * 1.15, cam) : [wx0 + w, wy0 + size * 1.15];
  const screenSize = cam ? size * cam.zoom : size;

  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame,
    writeEndFrame: endFrame,
    fontSize: Math.round(screenSize),
    box: [Math.round(sx0), Math.round(sy0), Math.round(sx1), Math.round(sy1)],
    pass,
  });
}

export const TechHeadline: React.FC<{
  text: string;
  subLabel?: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  align?: 'left' | 'center' | 'right';
  tone?: DarkTechToneKey | string;
  width?: number;
}> = ({
  text,
  subLabel,
  x,
  y,
  size,
  startFrame,
  endFrame,
  align = 'left',
  tone = 'silver',
  width,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutExpo(seg(frame, startFrame, endFrame)));
  const col = resolveDarkTechColor(tone);
  const w = width ?? Math.max(size * 4, Array.from(text).length * size * 1.15);
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const slideY = (1 - p) * 18;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y,
        width: w,
        textAlign: align,
        transform: `translateY(${slideY.toFixed(1)}px)`,
        opacity: Math.min(1, p * 1.25),
        pointerEvents: 'none',
      }}
    >
      {subLabel ? (
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: Math.max(20, Math.round(size * 0.34)),
            letterSpacing: '0.16em',
            color: DARK_TECH_COLORS.cyan,
            marginBottom: 8,
            opacity: 0.86,
          }}
        >
          {subLabel}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: FONT_SANS,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.15,
          color: col,
          whiteSpace: 'nowrap',
          textShadow: tone === 'cyan' || tone === 'amber' ? `0 0 22px ${col}55` : '0 4px 20px rgba(0, 0, 0, 0.7)',
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const TelemetryCounter: React.FC<{
  from: number;
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  caption?: string;
  x: number;
  y: number;
  size?: number;
  startFrame: number;
  lockFrame: number;
  align?: 'left' | 'center' | 'right';
  tone?: DarkTechToneKey | string;
  width?: number;
}> = ({
  from,
  to,
  decimals = 0,
  prefix = '',
  suffix = '',
  caption,
  x,
  y,
  size = 104,
  startFrame,
  lockFrame,
  align = 'left',
  tone = 'cyan',
  width = 620,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutCubic(seg(frame, startFrame, lockFrame)));
  const cur = from + (to - from) * p;
  const formatted = `${prefix}${cur.toFixed(decimals)}${suffix}`;
  const col = resolveDarkTechColor(tone);
  const left = align === 'center' ? x - width / 2 : align === 'right' ? x - width : x;
  const locked = frame >= lockFrame;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y,
        width,
        textAlign: align,
        opacity: Math.min(1, 0.25 + p * 0.75),
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_NUM,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.05,
          letterSpacing: '0.02em',
          color: col,
          textShadow: locked ? `0 0 28px ${col}77` : `0 0 12px ${col}33`,
          whiteSpace: 'nowrap',
        }}
      >
        {formatted}
      </div>
      {caption ? (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 600,
            fontSize: Math.max(40, Math.round(size * 0.42)),
            color: DARK_TECH_COLORS.textPrimary,
            marginTop: 8,
            whiteSpace: 'nowrap',
          }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
};

export const CalloutTag: React.FC<{
  ax: number;
  ay: number;
  ex: number;
  ey: number;
  label: string;
  size?: number;
  startFrame: number;
  endFrame: number;
  tone?: DarkTechToneKey | string;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  ax,
  ay,
  ex,
  ey,
  label,
  size = 44,
  startFrame,
  endFrame,
  tone = 'cyan',
  worldWidth = 3400,
  worldHeight = 1900,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutExpo(seg(frame, startFrame, endFrame)));
  const col = resolveDarkTechColor(tone);
  const rightSide = ex >= ax;
  const shelfW = Math.max(220, Array.from(label).length * size * 1.02 + 24);
  const lx = rightSide ? ex + 10 : ex - shelfW - 10;

  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: worldWidth, height: worldHeight, pointerEvents: 'none'}}>
      <svg width={worldWidth} height={worldHeight} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <circle cx={ax} cy={ay} r={5 * p} fill={col} />
        <circle cx={ax} cy={ay} r={11 * p} fill="none" stroke={col} strokeWidth={1.6} opacity={0.5} />
        <polyline
          points={`${ax},${ay} ${(ax + (ex - ax) * p).toFixed(1)},${(ay + (ey - ay) * p).toFixed(1)} ${(ex + (rightSide ? shelfW * p : -shelfW * p)).toFixed(1)},${ey}`}
          fill="none"
          stroke={col}
          strokeWidth={2}
          opacity={0.9}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: lx,
          top: ey - size * 1.24,
          width: shelfW,
          textAlign: rightSide ? 'left' : 'right',
          fontFamily: FONT_SANS,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.15,
          color: DARK_TECH_COLORS.textPrimary,
          opacity: Math.max(0, Math.min(1, (p - 0.35) / 0.65)),
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </div>
    </div>
  );
};
