import React from 'react';
import {
  ManifestBuilder,
  hashSeed,
  layoutStrokeLine,
  mulberry32,
  seg,
  useFilm,
  worldToScreen,
  type CameraState,
  type HersheyFontName,
} from '../../core';
import {SAND_COLORS, resolveSandStrokeColor, type SandToneKey} from './palette';

export interface FingerTraceTextProps {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  tone?: SandToneKey | string;
  align?: 'left' | 'center' | 'right';
  hersheyFont?: HersheyFontName;
  trenchScale?: number;
  seed?: number;
}

export function emitSandLineEvents(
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
    const durSec = Math.max(0.08, Math.min(0.32, (perChar / 30) * 0.9));
    manifest.event({
      frame: f0,
      type: 'sand_trace',
      gain: size >= 110 ? 0.8 : 0.6,
      pan,
      duration: durSec,
      pitch: 0.92 + (hashSeed(id, idx) % 18) / 100,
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

const SandEdgeGrains: React.FC<{seed: number; x: number; y: number; radius: number; count: number}> = ({
  seed,
  x,
  y,
  radius,
  count,
}) => {
  const rng = mulberry32(seed);
  const items: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = (0.35 + rng() * 0.65) * radius;
    const gx = x + Math.cos(a) * d;
    const gy = y + Math.sin(a) * d;
    const r = 10 + rng() * 18;
    const bright = rng() > 0.55;
    items.push(
      <circle
        key={i}
        cx={gx.toFixed(1)}
        cy={gy.toFixed(1)}
        r={r.toFixed(1)}
        fill={bright ? SAND_COLORS.backlitWarm : SAND_COLORS.sandRidge}
        opacity={bright ? 0.55 : 0.72}
      />
    );
  }
  return <>{items}</>;
};

export const FingerTraceText: React.FC<FingerTraceTextProps> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  tone = 'bright',
  align = 'left',
  hersheyFont = 'futural',
  trenchScale = 1,
  seed = 307,
}) => {
  const {frame, hanziData} = useFilm();
  if (frame < startFrame) return null;

  const coreColor = resolveSandStrokeColor(tone);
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

  chars.forEach((item, idx) => {
    const w = weights[idx];
    const c0 = startFrame + (wCursor / totalWeight) * span;
    const c1 = startFrame + ((wCursor + w) / totalWeight) * span;
    wCursor += w;

    if (frame < c0) return;

    const scale = item.size / 1024;
    const clipPrefix = `sd-${hashSeed(text, idx, seed, Math.round(x), Math.round(y))}`;

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = Math.max(0.5, (c1 - c0) / Math.max(1, strokes.length));
      const baseW = Math.max(96, (4.2 / Math.max(0.04, scale)) * trenchScale);

      nodes.push(
        <g key={`hz-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          {/* Displaced dark sand ridge underneath luminous carved trench */}
          <g transform="scale(1, -1) translate(0, -900)">
            {strokes.map((st, sIdx) => {
              const sStart = c0 + sIdx * strokeSpan;
              const sEnd = sStart + strokeSpan * 0.88;
              const p = seg(frame, sStart, sEnd);
              if (p <= 0) return null;

              const clipId = `${clipPrefix}-s${sIdx}`;
              const dashLen = st.medianLength + 80;
              const offset = dashLen * (1 - p);
              const pressWidth = baseW * (0.94 + 0.16 * (1 - Math.abs(p - 0.5) * 1.4));

              return (
                <g key={sIdx}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={st.outlinePath} />
                    </clipPath>
                  </defs>
                  {/* Dark pushed sand ridge flanking the carved stroke */}
                  <path
                    d={st.medianPath}
                    fill="none"
                    stroke={SAND_COLORS.sandRidge}
                    strokeWidth={baseW * 1.75}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={dashLen}
                    strokeDashoffset={offset}
                    opacity={0.72}
                  />
                  {/* Transmissive backlit warm trench */}
                  {p >= 0.999 ? (
                    <path d={st.outlinePath} fill={coreColor} />
                  ) : (
                    <path
                      d={st.medianPath}
                      clipPath={`url(#${clipId})`}
                      fill="none"
                      stroke={coreColor}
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
          <SandEdgeGrains seed={hashSeed(seed, idx)} x={512} y={512} radius={440} count={4} />
        </g>
      );
    } else if (item.hershey && item.hershey.paths.length > 0) {
      const paths = item.hershey.paths;
      const lengths = item.hershey.lengths;
      const pSpan = Math.max(0.5, (c1 - c0) / Math.max(1, paths.length));
      const sw = Math.max(66, (4.0 / Math.max(0.04, scale)) * trenchScale);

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
                <path
                  d={pd}
                  fill="none"
                  stroke={SAND_COLORS.sandRidge}
                  strokeWidth={sw * 1.9}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={len}
                  strokeDashoffset={len * (1 - p)}
                  opacity={0.72}
                />
                <path
                  d={pd}
                  fill="none"
                  stroke={coreColor}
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

export const FingerTracePath: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: SandToneKey | string;
  strokeWidth?: number;
}> = ({d, length, startFrame, endFrame, tone = 'warm', strokeWidth = 8}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;
  const col = resolveSandStrokeColor(tone);
  const dashLen = length + 20;
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke={SAND_COLORS.sandRidge}
        strokeWidth={strokeWidth * 2.1}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashLen}
        strokeDashoffset={dashLen * (1 - p)}
        opacity={0.76}
      />
      <path
        d={d}
        fill="none"
        stroke={SAND_COLORS.backlitDeep}
        strokeWidth={strokeWidth * 1.45}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashLen}
        strokeDashoffset={dashLen * (1 - p)}
        opacity={0.48}
      />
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
