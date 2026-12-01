import React from 'react';
import {
  ManifestBuilder,
  hashSeed,
  layoutStrokeLine,
  seg,
  useFilm,
  worldToScreen,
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
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    registerText?: boolean;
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
    orientation = 'horizontal',
    align = 'left',
    pan = 0,
    pass = false,
    registerText = true,
    cam,
  } = opts;

  const chars = Array.from(text.replace(/\n/g, ''));
  const totalSpan = Math.max(2, endFrame - startFrame);
  const perChar = totalSpan / Math.max(1, chars.length);

  chars.forEach((ch, idx) => {
    if (/\s/.test(ch)) return;
    const f0 = Math.round(startFrame + idx * perChar);
    const durSec = Math.max(0.08, Math.min(0.36, (perChar / 30) * 0.92));
    manifest.event({
      frame: f0,
      type: 'brush_stroke',
      gain: size >= 110 ? 0.78 : 0.58,
      pan,
      duration: durSec,
      pitch: 0.9 + (hashSeed(id, idx) % 16) / 100,
    });
  });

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
      for (const ch of chars) {
        w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.36 : size * 0.62;
      }
      wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      wy0 = y;
      wx1 = wx0 + w;
      wy1 = wy0 + size;
    }

    const [sx0, sy0] = cam ? worldToScreen(wx0, wy0, cam) : [wx0, wy0];
    const [sx1, sy1] = cam ? worldToScreen(wx1, wy1, cam) : [wx1, wy1];
    const screenSize = cam ? size * cam.zoom : size;
    manifest.text({
      id,
      text: text.replace(/\n/g, ''),
      fromFrame: startFrame,
      toFrame,
      writeEndFrame: endFrame,
      fontSize: Math.round(screenSize),
      box: [Math.round(sx0), Math.round(sy0), Math.round(sx1), Math.round(sy1)],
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
  seed = 509,
}) => {
  const {frame, hanziData} = useFilm();
  if (frame < startFrame) return null;

  const inkColor = resolveInkColor(tone);
  const items: Array<{item: ReturnType<typeof layoutStrokeLine>['items'][number]; idx: number}> = [];

  if (orientation === 'vertical-rl') {
    const cols = text.split('\n');
    const colStep = size * 1.32;
    const rowStep = size * 1.15;
    let cursor = 0;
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
          items.push({item: res.items[0], idx: cursor});
        }
        cursor++;
      });
    });
  } else {
    const res = layoutStrokeLine(text, {x, y, size, hanziData, hersheyFont, align});
    res.items.forEach((it, idx) => items.push({item: it, idx}));
  }

  const weights = items.map(({item}) => {
    if (item.kind === 'hanzi' && item.hanzi) return Math.max(1, item.hanzi.strokes.length);
    if (item.hershey && item.hershey.paths.length > 0) return Math.max(0.8, item.hershey.paths.length * 0.7);
    return 0.25;
  });
  const totalWeight = Math.max(1, weights.reduce((a, b) => a + b, 0));
  const span = Math.max(1, endFrame - startFrame);

  let wCursor = 0;
  const nodes: React.ReactNode[] = [];

  items.forEach(({item, idx}) => {
    const w = weights[idx];
    const c0 = startFrame + (wCursor / totalWeight) * span;
    const c1 = startFrame + ((wCursor + w) / totalWeight) * span;
    wCursor += w;

    if (frame < c0) return;

    const scale = item.size / 1024;
    const clipPrefix = `gf-${hashSeed(text, idx, seed, Math.round(x), Math.round(y))}`;
    const dryFade = 0.14 + 0.14 * (1 - seg(frame, c1, c1 + 18));

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = Math.max(0.5, (c1 - c0) / Math.max(1, strokes.length));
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
              const pressWidth = baseMedianW * (0.96 + 0.22 * (1 - Math.abs(p - 0.5) * 1.4));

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
                      stroke={GUOFENG_COLORS.inkMid}
                      strokeWidth={baseMedianW * 1.52 * bleed}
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
      const pSpan = Math.max(0.5, (c1 - c0) / Math.max(1, paths.length));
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
                    stroke={GUOFENG_COLORS.inkMid}
                    strokeWidth={sw * 1.65 * bleed}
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
                  strokeWidth={sw}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - p)}
                />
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
  return (
    <g>
      {bleed > 0 ? (
        <path
          d={d}
          fill="none"
          stroke={GUOFENG_COLORS.inkMid}
          strokeWidth={strokeWidth * 2.2 * bleed}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashLen}
          strokeDashoffset={dashLen * (1 - p)}
          opacity={0.18}
        />
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashLen}
        strokeDashoffset={dashLen * (1 - p)}
      />
    </g>
  );
};
