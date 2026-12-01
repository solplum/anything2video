import React from 'react';
import {
  FONT_SERIF,
  ManifestBuilder,
  clamp01,
  easeOutCubic,
  seg,
  useFilm,
  worldToScreen,
  type CameraState,
} from '../../core';
import {PRINT_COLORS, resolvePrintColor, type PrintToneKey} from './palette';

export function emitPrintTextEvents(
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
    sound?: 'roll' | 'click' | 'stamp' | 'none';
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
    sound = 'click',
    cam,
  } = opts;

  if (sound !== 'none') {
    manifest.event({
      frame: Math.round(startFrame),
      type: sound,
      gain: sound === 'roll' ? 0.72 : 0.65,
      pan,
      duration: sound === 'roll' ? Math.max(0.25, Math.min(1.1, (endFrame - startFrame) / 30)) : 0.14,
    });
  }

  const chars = Array.from(text);
  let w = 0;
  for (const ch of chars) {
    w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.35 : size * 0.62;
  }
  const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
  const wy0 = y;
  const wx1 = wx0 + w;
  const wy1 = wy0 + size;
  const [sx0, sy0] = cam ? worldToScreen(wx0, wy0, cam) : [wx0, wy0];
  const [sx1, sy1] = cam ? worldToScreen(wx1, wy1, cam) : [wx1, wy1];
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

export const PressHeadline: React.FC<{
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame?: number;
  endFrame?: number;
  align?: 'left' | 'center' | 'right';
  tone?: PrintToneKey | string;
  letterSpacing?: string;
  ruleTop?: boolean;
  ruleBottom?: boolean;
  width?: number;
}> = ({
  text,
  x,
  y,
  size,
  startFrame = 1,
  endFrame = 12,
  align = 'left',
  tone = 'ink',
  letterSpacing = '-0.01em',
  ruleTop = false,
  ruleBottom = false,
  width,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const col = resolvePrintColor(tone);
  const p = clamp01(easeOutCubic(seg(frame, startFrame, endFrame)));
  const rw = width ?? Math.max(size * 3, text.length * size * 1.04);
  const rx0 = align === 'center' ? x - rw / 2 : align === 'right' ? x - rw : x;
  const foW = Math.max(rw + 120, text.length * size * 1.2 + 120);
  const foX = align === 'center' ? x - foW / 2 : align === 'right' ? x - foW : x;
  const foH = Math.ceil(size * 1.38);

  return (
    <g>
      {ruleTop ? (
        <line
          x1={rx0}
          y1={y - 12}
          x2={rx0 + rw * p}
          y2={y - 12}
          stroke={col}
          strokeWidth={4}
        />
      ) : null}
      <foreignObject x={foX} y={y} width={foW} height={foH} style={{overflow: 'visible'}}>
        <div
          style={{
            fontFamily: FONT_SERIF,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.15,
            letterSpacing,
            color: col,
            opacity: Math.min(1, 0.35 + 0.65 * p),
            textAlign: align,
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>
      </foreignObject>
      {ruleBottom ? (
        <line
          x1={rx0}
          y1={y + size * 1.12}
          x2={rx0 + rw * p}
          y2={y + size * 1.12}
          stroke={col}
          strokeWidth={2}
        />
      ) : null}
    </g>
  );
};

/** Editorial pullquote framed strictly by broadsheet double horizontal rules (never a floating card) */
export const PullQuoteBox: React.FC<{
  lines: string[];
  x: number;
  y: number;
  width: number;
  size?: number;
  startFrame: number;
  endFrame: number;
  tone?: PrintToneKey | string;
}> = ({lines, x, y, width, size = 48, startFrame, endFrame, tone = 'crimson'}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const col = resolvePrintColor(tone);
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  const lineH = size * 1.32;
  const totalH = lines.length * lineH + 34;

  return (
    <g>
      <line x1={x} y1={y} x2={x + width * p} y2={y} stroke={col} strokeWidth={5} />
      <line x1={x} y1={y + 8} x2={x + width * p} y2={y + 8} stroke={PRINT_COLORS.ink} strokeWidth={1.6} />
      <foreignObject x={x} y={y + 18} width={width} height={lines.length * lineH + 12} style={{overflow: 'visible'}}>
        <div style={{opacity: p, textAlign: 'center'}}>
          {lines.map((ln, idx) => (
            <div
              key={idx}
              style={{
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize: size,
                lineHeight: `${lineH}px`,
                color: idx === 0 ? col : PRINT_COLORS.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {ln}
            </div>
          ))}
        </div>
      </foreignObject>
      <line x1={x} y1={y + totalH} x2={x + width * p} y2={y + totalH} stroke={col} strokeWidth={5} />
    </g>
  );
};
