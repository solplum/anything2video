import React from 'react';
import {handwritingSchedule} from '../handwriting';
import {
  ManifestBuilder,
  hashSeed,
  layoutStrokeLine,
  seg,
  useFilm,
  projectRectToScreen,
  type CameraState,
  type HersheyFontName,
} from '../../core';
import {GUOFENG_COLORS, resolveInkColor, type InkToneKey} from './palette';

export interface InkBrushTextProps {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  orientation?: 'horizontal' | 'vertical-rl';
  align?: 'left' | 'center' | 'right';
  hersheyFont?: HersheyFontName;
  strokeWidthScale?: number;
  bleed?: number;
  seed?: number;
}

export function emitBrushLineEvents(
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
    orientation?: 'horizontal' | 'vertical-rl';
    hersheyFont?: HersheyFontName;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    registerText?: boolean;
    cam?: CameraState;
    screenWidth?: number;
    screenHeight?: number;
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
    orientation = 'horizontal',
    align = 'left',
    pan = 0,
    pass = false,
    registerText = true,
    cam,
    screenWidth = 1920,
    screenHeight = 1080,
  } = opts;

  manifest.handwriting(orientation === 'vertical-rl' ? {...opts, text: text.replace(/\n/g, '')} : opts, (idx, span) => ({
    type: 'brush_stroke',
    gain: size >= 110 ? 0.78 : 0.58,
    pan,
    duration: Math.max(0.08, Math.min(0.36, (span / 30) * 0.92)),
    pitch: 0.9 + (hashSeed(id, idx) % 16) / 100,
  }));

  if (registerText) {
    let wx0: number;
    let wy0: number;
    let wx1: number;
    let wy1: number;

    if (orientation === 'vertical-rl') {
      const cols = text.split('\n');
      const colStep = size * 1.32;
      const rowStep = size * 1.15;
      const maxRows = Math.max(1, ...cols.map((c) => Array.from(c).length));
      wx0 = x - (cols.length - 1) * colStep - size * 0.5;
      wx1 = x + size * 0.5;
      wy0 = y;
      wy1 = y + maxRows * rowStep;
    } else {
      let w = 0;
      for (const ch of text) {
        w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.36 : size * 0.62;
      }
      wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      wy0 = y;
      wx1 = wx0 + w;
      wy1 = wy0 + size;
    }

    const box = projectRectToScreen([wx0, wy0, wx1, wy1], cam, screenWidth, screenHeight);
    const screenSize = cam ? size * cam.zoom : size;
    manifest.text({
      id,
      text: text.replace(/\n/g, ''),
      fromFrame: startFrame,
      toFrame,
      writeEndFrame: endFrame,
      fontSize: Math.round(screenSize),
      box,
      pass,
    });
  }
}

export const InkBrushText: React.FC<InkBrushTextProps> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  tone = 'dense',
  orientation = 'horizontal',
  align = 'left',
  hersheyFont = 'futural',
  strokeWidthScale = 1,
  bleed = 1,
}) => {
  const {frame, hanziData} = useFilm();
  const instanceId = React.useId().replace(/:/g, '');
  if (frame < startFrame) return null;

  const inkColor = resolveInkColor(tone);
  const items: ReturnType<typeof layoutStrokeLine>['items'] = [];

  if (orientation === 'vertical-rl') {
    const cols = text.split('\n');
    const colStep = size * 1.32;
    const rowStep = size * 1.15;
    cols.forEach((colStr, cIdx) => {
      const colCenterX = x - cIdx * colStep;
      Array.from(colStr).forEach((ch, rIdx) => {
        const res = layoutStrokeLine(ch, {
          x: colCenterX,
          y: y + rIdx * rowStep,
          size,
          hanziData,
          hersheyFont,
          align: 'center',
        });
        if (res.items[0]) {
          items.push(res.items[0]);
        }
      });
    });
  } else {
    const res = layoutStrokeLine(text, {x, y, size, hanziData, hersheyFont, align});
    items.push(...res.items);
  }

  const nodes: React.ReactNode[] = [];

  handwritingSchedule(items, startFrame, endFrame).forEach(({item, start: c0, end: c1, onset}, idx) => {
    if (frame < onset) return;

    const scale = item.size / 1024;
    const clipPrefix = `gf-${instanceId}-${idx}`;
    // Soft ink bleed matches pigment color (prevents muddy gray halo around vermilion glyphs)
    const dryFade = 0.08 + 0.1 * (1 - seg(frame, c1, c1 + 24));

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = (c1 - c0) / strokes.length;
      const baseMedianW = Math.max(108, (4.3 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g key={`hz-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          <g transform="scale(1, -1) translate(0, -900)">
            {strokes.map((st, sIdx) => {
              const sStart = c0 + sIdx * strokeSpan;
              const sEnd = sStart + strokeSpan * 0.88;
              const p = seg(frame, sStart, sEnd);
              if (p <= 0) return null;

              const clipId = `${clipPrefix}-s${sIdx}`;
              const dashLen = st.medianLength + 70;
              const offset = dashLen * (1 - p);
              const pressWidth = baseMedianW * (1.28 - 0.36 * Math.sin(p * Math.PI * 0.88) + 0.18 * p * p);

              return (
                <g key={sIdx}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={st.outlinePath} />
                    </clipPath>
                  </defs>
                  {bleed > 0 ? (
                    <path
                      d={st.medianPath}
                      fill="none"
                      stroke={inkColor}
                      strokeWidth={baseMedianW * 1.24 * bleed}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dashLen}
                      strokeDashoffset={offset}
                      opacity={dryFade}
                    />
                  ) : null}
                  {p >= 0.999 ? (
                    <path d={st.outlinePath} fill={inkColor} />
                  ) : (
                    <path
                      d={st.medianPath}
                      clipPath={`url(#${clipId})`}
                      fill="none"
                      stroke={inkColor}
                      strokeWidth={pressWidth}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={dashLen}
                      strokeDashoffset={offset}
                    />
                  )}
                </g>
              );
            })}
          </g>
        </g>
      );
    } else if (item.hershey && item.hershey.paths.length > 0) {
      const paths = item.hershey.paths;
      const lengths = item.hershey.lengths;
      const pSpan = (c1 - c0) / paths.length;
      const sw = Math.max(66, (3.8 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g key={`hs-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          {paths.map((pd, pIdx) => {
            const p0 = c0 + pIdx * pSpan;
            const p1 = p0 + pSpan * 0.9;
            const p = seg(frame, p0, p1);
            if (p <= 0) return null;
            const len = lengths[pIdx] + 24;
            return (
              <g key={pIdx}>
                {bleed > 0 ? (
                  <path
                    d={pd}
                    fill="none"
                    stroke={inkColor}
                    strokeWidth={sw * 1.28 * bleed}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={len}
                    strokeDashoffset={len * (1 - p)}
                    opacity={dryFade}
                  />
                ) : null}
                <path
                  d={pd}
                  fill="none"
                  stroke={inkColor}
                  strokeWidth={sw * (1.16 - 0.22 * Math.sin(p * Math.PI))}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - p)}
                />
                {p > 0.15 && (
                  <path
                    d={pd}
                    fill="none"
                    stroke={inkColor}
                    strokeWidth={sw * 0.34}
                    strokeDasharray={`${Math.round(len * 0.18)} 14 ${Math.round(len * 0.12)} 10`}
                    strokeDashoffset={len * (1 - p)}
                    opacity={0.34}
                    transform="translate(1.8, 1.4)"
                  />
                )}
              </g>
            );
          })}
        </g>
      );
    }
  });

  return <g>{nodes}</g>;
};

export const InkBrushPath: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  strokeWidth?: number;
  bleed?: number;
}> = ({d, length, startFrame, endFrame, tone = 'heavy', strokeWidth = 6, bleed = 1}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;
  const col = resolveInkColor(tone);
  const dashLen = length + 20;
  const w = strokeWidth * (1.1 - 0.22 * Math.sin(p * Math.PI));
  return (
    <g>
      {bleed > 0 ? (
        <path
          d={d}
          fill="none"
          stroke={col}
          strokeWidth={strokeWidth * 1.55 * bleed}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashLen}
          strokeDashoffset={dashLen * (1 - p)}
          opacity={0.11 + 0.06 * (1 - seg(frame, endFrame, endFrame + 24))}
        />
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={w}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashLen}
        strokeDashoffset={dashLen * (1 - p)}
      />
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={Math.max(1.6, strokeWidth * 0.34)}
        strokeDasharray="18 10 9 7"
        strokeDashoffset={dashLen * (1 - p)}
        opacity={0.42}
        transform="translate(2.2, 2.6)"
      />
    </g>
  );
};
