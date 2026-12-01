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
import {SKETCH_COLORS, resolveSketchColor, type SketchToneKey} from './palette';

export interface PenTextProps {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
  align?: 'left' | 'center' | 'right';
  hersheyFont?: HersheyFontName;
  strokeWidthScale?: number;
  showNib?: boolean;
  seed?: number;
}

export const PenNib: React.FC<{x: number; y: number; scale?: number}> = ({x, y, scale = 1}) => (
  <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) scale(${scale.toFixed(2)})`}>
    <polygon points="0,0 10,-28 24,-20" fill={SKETCH_COLORS.graphite} stroke={SKETCH_COLORS.ink} strokeWidth={1.8} />
    <line x1={16} y1={-24} x2={44} y2={-72} stroke={SKETCH_COLORS.cobalt} strokeWidth={9} strokeLinecap="round" />
    <circle cx={0} cy={0} r={3.5} fill={SKETCH_COLORS.red} />
  </g>
);

export function emitSketchLineEvents(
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
    align = 'left',
    pan = 0,
    pass = false,
    registerText = true,
    cam,
  } = opts;

  const chars = Array.from(text);
  const totalSpan = Math.max(2, endFrame - startFrame);
  const perChar = totalSpan / Math.max(1, chars.length);

  chars.forEach((ch, idx) => {
    if (/\s/.test(ch)) return;
    const f0 = Math.round(startFrame + idx * perChar);
    const durSec = Math.max(0.06, Math.min(0.28, (perChar / 30) * 0.85));
    manifest.event({
      frame: f0,
      type: 'pen_stroke',
      gain: size >= 110 ? 0.72 : 0.55,
      pan,
      duration: durSec,
      pitch: 0.94 + (hashSeed(id, idx) % 16) / 100,
    });
  });

  if (registerText) {
    let w = 0;
    for (const ch of chars) {
      w += /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.36 : size * 0.62;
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
}

export const PenText: React.FC<PenTextProps> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  tone = 'ink',
  align = 'left',
  hersheyFont = 'futural',
  strokeWidthScale = 1,
  showNib = false,
  seed = 401,
}) => {
  const {frame, hanziData} = useFilm();
  if (frame < startFrame) return null;

  const col = resolveSketchColor(tone);
  const layout = layoutStrokeLine(text, {x, y, size, hanziData, hersheyFont, align});
  const chars = layout.items;

  const weights = chars.map((item) => {
    if (item.kind === 'hanzi' && item.hanzi) return Math.max(1, item.hanzi.strokes.length);
    if (item.hershey && item.hershey.paths.length > 0) return Math.max(0.8, item.hershey.paths.length * 0.7);
    return 0.25;
  });
  const totalWeight = Math.max(1, weights.reduce((a, b) => a + b, 0));
  const span = Math.max(1, endFrame - startFrame);

  let wCursor = 0;
  const nodes: React.ReactNode[] = [];
  let activeNib: {x: number; y: number} | null = null;

  chars.forEach((item, idx) => {
    const w = weights[idx];
    const c0 = startFrame + (wCursor / totalWeight) * span;
    const c1 = startFrame + ((wCursor + w) / totalWeight) * span;
    wCursor += w;

    if (frame < c0) return;

    if (showNib && frame >= c0 && frame <= c1 + 2) {
      activeNib = {x: item.x + item.size * 0.55, y: item.y + item.size * 0.55};
    }

    const scale = item.size / 1024;
    const clipPrefix = `sk-${hashSeed(text, idx, seed, Math.round(x), Math.round(y))}`;

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = Math.max(0.5, (c1 - c0) / Math.max(1, strokes.length));
      const baseMedianW = Math.max(88, (3.5 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g key={`hz-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          <g transform="scale(1, -1) translate(0, -900)">
            {strokes.map((st, sIdx) => {
              const sStart = c0 + sIdx * strokeSpan;
              const sEnd = sStart + strokeSpan * 0.88;
              const p = seg(frame, sStart, sEnd);
              if (p <= 0) return null;

              const clipId = `${clipPrefix}-s${sIdx}`;
              const dashLen = st.medianLength + 60;
              const offset = dashLen * (1 - p);

              return (
                <g key={sIdx}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={st.outlinePath} />
                    </clipPath>
                  </defs>
                  {p >= 0.999 ? (
                    <path d={st.outlinePath} fill={col} />
                  ) : (
                    <path
                      d={st.medianPath}
                      clipPath={`url(#${clipId})`}
                      fill="none"
                      stroke={col}
                      strokeWidth={baseMedianW}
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
      const sw = Math.max(58, (3.4 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g key={`hs-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          {paths.map((pd, pIdx) => {
            const p0 = c0 + pIdx * pSpan;
            const p1 = p0 + pSpan * 0.9;
            const p = seg(frame, p0, p1);
            if (p <= 0) return null;
            const len = lengths[pIdx] + 24;
            return (
              <path
                key={pIdx}
                d={pd}
                fill="none"
                stroke={col}
                strokeWidth={sw}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={len}
                strokeDashoffset={len * (1 - p)}
              />
            );
          })}
        </g>
      );
    }
  });

  return (
    <g>
      {nodes}
      {activeNib ? <PenNib x={(activeNib as {x: number; y: number}).x} y={(activeNib as {x: number; y: number}).y} /> : null}
    </g>
  );
};

export const PenPath: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: SketchToneKey | string;
  strokeWidth?: number;
  dashed?: boolean;
  nibLine?: [number, number, number, number];
}> = ({d, length, startFrame, endFrame, tone = 'ink', strokeWidth = 4.5, dashed = false, nibLine}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;
  const col = resolveSketchColor(tone);
  const dashLen = length + 20;
  const maskId = dashed ? `pen-dash-${hashSeed(d, startFrame, endFrame)}` : undefined;

  return (
    <g>
      {dashed ? (
        <>
          <defs>
            <mask id={maskId}>
              <path
                d={d}
                fill="none"
                stroke="#ffffff"
                strokeWidth={strokeWidth * 2.5}
                strokeDasharray={dashLen}
                strokeDashoffset={dashLen * (1 - p)}
              />
            </mask>
          </defs>
          <path
            d={d}
            fill="none"
            stroke={col}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray="12 10"
            mask={`url(#${maskId})`}
          />
        </>
      ) : (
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
      )}
      {nibLine && frame >= startFrame && frame <= endFrame ? (
        <PenNib
          x={nibLine[0] + (nibLine[2] - nibLine[0]) * p}
          y={nibLine[1] + (nibLine[3] - nibLine[1]) * p}
        />
      ) : null}
    </g>
  );
};
