import React from 'react';
import {
  FONT_NUM,
  FONT_SANS,
  ManifestBuilder,
  clamp01,
  easeOutBack,
  seg,
  useFilm,
  worldToScreen,
  type CameraState,
} from '../../core';
import {FLAT_COLORS, resolveFlatColor, type FlatToneKey} from './palette';

export function emitFlatTextEvents(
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
    sound?: 'pop' | 'click' | 'swipe' | 'tick' | 'none';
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
    sound = 'pop',
    cam,
  } = opts;

  if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: sound === 'pop' ? 0.68 : 0.62,
      pan,
      duration: sound === 'swipe' ? 0.25 : 0.14,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.02 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const [sx0, sy0] = cam ? worldToScreen(wx0, wy0, cam) : [wx0, wy0];
  const [sx1, sy1] = cam ? worldToScreen(wx0 + w, wy0 + size * 1.18, cam) : [wx0 + w, wy0 + size * 1.18];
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

export const FlatHeadline: React.FC<{
  text: string;
  kicker?: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  align?: 'left' | 'center' | 'right';
  tone?: FlatToneKey | string;
  kickerTone?: FlatToneKey | string;
  width?: number;
}> = ({
  text,
  kicker,
  x,
  y,
  size,
  startFrame,
  endFrame,
  align = 'left',
  tone = 'ink',
  kickerTone = 'cobalt',
  width,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutBack(seg(frame, startFrame, endFrame), 1.35));
  const col = resolveFlatColor(tone);
  const kCol = resolveFlatColor(kickerTone);
  const w = width ?? Math.max(size * 3.5, Array.from(text).length * size * 1.15);
  const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const dy = (1 - p) * 24;

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: y,
        width: w,
        textAlign: align,
        transform: `translateY(${dy.toFixed(1)}px)`,
        opacity: clamp01(p * 1.5),
        pointerEvents: 'none',
      }}
    >
      {kicker ? (
        <div
          style={{
            display: 'inline-block',
            backgroundColor: kCol,
            color: kCol === FLAT_COLORS.mustard ? FLAT_COLORS.ink : '#ffffff',
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: Math.max(42, Math.round(size * 0.62)),
            padding: '4px 16px',
            borderRadius: 6,
            marginBottom: 10,
          }}
        >
          {kicker}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: FONT_SANS,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.16,
          color: col,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </div>
  );
};

export const FlatNumberBadge: React.FC<{
  value: string;
  caption?: string;
  x: number;
  y: number;
  size?: number;
  startFrame: number;
  endFrame: number;
  tone?: FlatToneKey | string;
  width?: number;
}> = ({value, caption, x, y, size = 84, startFrame, endFrame, tone = 'coral', width = 460}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutBack(seg(frame, startFrame, endFrame), 1.45));
  const col = resolveFlatColor(tone);

  return (
    <div
      style={{
        position: 'absolute',
        left: x - width / 2,
        top: y,
        width,
        textAlign: 'center',
        transform: `scale(${Math.max(0.2, p).toFixed(3)})`,
        transformOrigin: '50% 60%',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          fontFamily: FONT_NUM,
          fontWeight: 700,
          fontSize: size,
          lineHeight: 1.05,
          color: col,
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </div>
      {caption ? (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: Math.max(44, Math.round(size * 0.54)),
            color: FLAT_COLORS.ink,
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
