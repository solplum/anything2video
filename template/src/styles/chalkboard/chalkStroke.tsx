import React from 'react';
import {
  ManifestBuilder,
  clamp01,
  hashSeed,
  jitter,
  layoutStrokeLine,
  mulberry32,
  seg,
  useFilm,
  worldToScreen,
  type CameraState,
  type HersheyFontName,
} from '../../core';
import {resolveChalkColor, type ChalkColorKey} from './slate';

export interface ChalkTextProps {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
  align?: 'left' | 'center' | 'right';
  hersheyFont?: HersheyFontName;
  strokeWidthScale?: number;
  showDust?: boolean;
  seed?: number;
}

export function measureChalkLineBox(
  text: string,
  opts: {
    x: number;
    y: number;
    size: number;
    hanziData?: Record<string, {strokes: string[]; medians: [number, number][][]}>;
    align?: 'left' | 'center' | 'right';
    hersheyFont?: HersheyFontName;
  }
): {box: [number, number, number, number]; width: number; height: number} {
  const res = layoutStrokeLine(text, opts);
  return {box: res.box, width: res.width, height: res.height};
}

export function emitChalkLineEvents(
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
      type: 'chalk_stroke',
      gain: size >= 150 ? 0.85 : 0.65,
      pan,
      duration: durSec,
      pitch: 0.92 + ((hashSeed(id, idx) % 18) / 100),
    });
  });

  manifest.event({
    frame: Math.round(endFrame),
    type: 'chalk_tap',
    gain: 0.55,
    pan,
    duration: 0.06,
  });

  if (registerText) {
    // Estimate layout box using average CJK/Latin advances and map through camera if provided
    let w = 0;
    for (const ch of chars) {
      w += /[\u4e00-\u9fff]/.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.36 : size * 0.62;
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

export const ChalkText: React.FC<ChalkTextProps> = ({
  text,
  x,
  y,
  size,
  startFrame,
  endFrame,
  color = 'white',
  align = 'left',
  hersheyFont = 'futural',
  strokeWidthScale = 1,
  showDust = true,
  seed = 101,
}) => {
  const {frame, hanziData} = useFilm();
  if (frame < startFrame) return null;

  const strokeColor = resolveChalkColor(color);
  const layout = layoutStrokeLine(text, {x, y, size, hanziData, hersheyFont, align});
  const chars = layout.items;

  // Allocate frame budget proportional to stroke count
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
    const clipPrefix = `ck-${hashSeed(text, idx, seed, Math.round(x), Math.round(y))}`;

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = Math.max(0.5, (c1 - c0) / Math.max(1, strokes.length));
      const baseMedianW = Math.max(92, (3.6 / Math.max(0.04, scale)) * strokeWidthScale);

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
              const pressWidth = baseMedianW * (0.94 + 0.16 * (1 - Math.abs(p - 0.5) * 1.4));

              return (
                <g key={sIdx}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={st.outlinePath} />
                    </clipPath>
                  </defs>
                  {p >= 0.999 ? (
                    <path d={st.outlinePath} fill={strokeColor} />
                  ) : (
                    <path
                      d={st.medianPath}
                      clipPath={`url(#${clipId})`}
                      fill="none"
                      stroke={strokeColor}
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
          {showDust && frame >= c0 && frame <= c1 + 4 ? (
            <ChalkLiftDust
              seed={hashSeed(seed, idx, Math.floor(frame / 2))}
              cx={512}
              cy={512}
              color={strokeColor}
              radius={360}
              count={3}
            />
          ) : null}
        </g>
      );
    } else if (item.hershey && item.hershey.paths.length > 0) {
      const paths = item.hershey.paths;
      const lengths = item.hershey.lengths;
      const pSpan = Math.max(0.5, (c1 - c0) / Math.max(1, paths.length));
      // Ensure >= 3.2px stroke at 1080p even for 44px labels
      const sw = Math.max(58, (3.5 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g
          key={`hs-${idx}`}
          transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}
        >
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
                stroke={strokeColor}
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

  return <g>{nodes}</g>;
};

const ChalkLiftDust: React.FC<{
  seed: number;
  cx: number;
  cy: number;
  radius: number;
  color: string;
  count: number;
}> = ({seed, cx, cy, radius, color, count}) => {
  const rng = mulberry32(seed);
  return (
    <g opacity={0.65}>
      {Array.from({length: count}).map((_, i) => {
        const angle = rng() * Math.PI * 2;
        const dist = (0.3 + rng() * 0.7) * radius;
        const px = cx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist;
        const r = 7 + rng() * 11;
        return <circle key={i} cx={px} cy={py} r={r} fill={color} />;
      })}
    </g>
  );
};

export const ChalkPath: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  color?: ChalkColorKey | string;
  strokeWidth?: number;
  dashed?: string;
}> = ({d, length, startFrame, endFrame, color = 'white', strokeWidth = 5, dashed}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const p = clamp01(seg(frame, startFrame, endFrame));
  const strokeColor = resolveChalkColor(color);
  const fullLen = Math.max(10, length + 20);

  return (
    <path
      d={d}
      fill="none"
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed && p >= 0.999 ? dashed : fullLen}
      strokeDashoffset={dashed && p >= 0.999 ? 0 : fullLen * (1 - p)}
    />
  );
};

export function makeHandRectPath(x: number, y: number, w: number, h: number, seed: number): {d: string; length: number} {
  const j = (s: number) => jitter(seed + s, 4);
  const d = [
    `M ${(x + j(1)).toFixed(1)} ${(y + j(2)).toFixed(1)}`,
    `L ${(x + w + j(3)).toFixed(1)} ${(y + j(4)).toFixed(1)}`,
    `L ${(x + w + j(5)).toFixed(1)} ${(y + h + j(6)).toFixed(1)}`,
    `L ${(x + j(7)).toFixed(1)} ${(y + h + j(8)).toFixed(1)}`,
    `L ${(x + j(9)).toFixed(1)} ${(y + 3 + j(10)).toFixed(1)}`,
  ].join(' ');
  return {d, length: 2 * (w + h) + 20};
}

export function makeHandCirclePath(cx: number, cy: number, rx: number, ry: number, seed: number): {d: string; length: number} {
  const steps = 36;
  let d = '';
  let length = 0;
  let prevX = 0;
  let prevY = 0;
  const a0 = -Math.PI * 0.55 + jitter(seed, 0.25);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (i / steps) * Math.PI * 2.12;
    const rMod = 1 + jitter(seed + i * 3, 0.035);
    const px = cx + Math.cos(a) * rx * rMod;
    const py = cy + Math.sin(a) * ry * rMod;
    d += `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)} `;
    if (i > 0) length += Math.hypot(px - prevX, py - prevY);
    prevX = px;
    prevY = py;
  }
  return {d: d.trim(), length};
}
