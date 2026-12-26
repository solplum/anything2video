import React from 'react';
import {handwritingSchedule} from '../handwriting';
import {
  EASE,
  ManifestBuilder,
  clamp01,
  hashSeed,
  jitter,
  layoutStrokeLine,
  mulberry32,
  seg,
  useFilm,
  projectRectToScreen,
  type CameraState,
  type HersheyFontName,
} from '../../core';
import {ChalkCameraContext, resolveChalkColor, type ChalkColorKey} from './slate';

function lastPathPoint(d: string): [number, number] | null {
  const nums = d.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return null;
  const x = Number(nums[nums.length - 2]);
  const y = Number(nums[nums.length - 1]);
  return Number.isFinite(x) && Number.isFinite(y) ? [x, y] : null;
}

function pathBounds(d: string, fallbackSpan: number): [number, number, number, number] {
  const nums = d.match(/-?\d+(?:\.\d+)?/g);
  if (!nums || nums.length < 2) return [-fallbackSpan, -fallbackSpan, fallbackSpan * 2, fallbackSpan * 2];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const px = Number(nums[i]);
    const py = Number(nums[i + 1]);
    if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  if (!Number.isFinite(minX)) return [-fallbackSpan, -fallbackSpan, fallbackSpan * 2, fallbackSpan * 2];
  return [minX, minY, maxX, maxY];
}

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
    hersheyFont?: HersheyFontName;
    align?: 'left' | 'center' | 'right';
    pan?: number;
    pass?: boolean;
    registerText?: boolean;
    cam?: CameraState | ((frame: number) => CameraState);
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
    align = 'left',
    pan = 0,
    pass = false,
    registerText = true,
    cam,
    screenWidth = 1920,
    screenHeight = 1080,
  } = opts;

  manifest.handwriting(opts, (idx, span) => ({
    type: 'chalk_stroke',
    gain: size >= 150 ? 0.85 : 0.65,
    pan,
    duration: Math.max(0.08, Math.min(0.32, (span / 30) * 0.9)),
    pitch: 0.92 + (hashSeed(id, idx) % 18) / 100,
  }));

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
    for (const ch of text) {
      w += /[\u4e00-\u9fff]/.test(ch) ? size * 1.04 : ch === ' ' ? size * 0.36 : size * 0.62;
    }
    const wx0 = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
    const wy0 = y;
    const wx1 = wx0 + w;
    const wy1 = wy0 + size;
    const resolvedCam = typeof cam === 'function' ? cam(Math.round(endFrame)) : cam;
    const box = projectRectToScreen([wx0, wy0, wx1, wy1], resolvedCam, screenWidth, screenHeight);
    const screenSize = resolvedCam ? size * resolvedCam.zoom : size;
    manifest.text({
      id,
      text,
      fromFrame: startFrame,
      toFrame,
      writeEndFrame: endFrame,
      fontSize: Math.round(screenSize),
      box,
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
  const view = React.useContext(ChalkCameraContext);
  const safeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (frame < startFrame) return null;

  const grainFilterId = `ck-grain-${safeId}`;
  const strokeColor = resolveChalkColor(color);
  const layout = layoutStrokeLine(text, {x, y, size, hanziData, hersheyFont, align});
  const [bx0, by0, bx1, by1] = layout.box;
  const pad = Math.max(40, Math.round(size * 0.45));
  if (view) {
    const [sx0, sy0, sx1, sy1] = projectRectToScreen([bx0 - pad, by0 - pad, bx1 + pad, by1 + pad], view.cam, view.width, view.height);
    if (sx1 < -64 || sy1 < -64 || sx0 > view.width + 64 || sy0 > view.height + 64) return null;
  }
  const chars = layout.items;

  const nodes: React.ReactNode[] = [];

  handwritingSchedule(chars, startFrame, endFrame).forEach(({item, start: c0, end: c1, onset}, idx) => {
    if (frame < onset) return;

    const scale = item.size / 1024;
    const clipPrefix = `ck-${safeId}-${idx}`;

    if (item.kind === 'hanzi' && item.hanzi) {
      const strokes = item.hanzi.strokes;
      const strokeSpan = (c1 - c0) / strokes.length;
      const baseMedianW = Math.max(92, (3.6 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g key={`hz-${idx}`} transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}>
          <g transform="scale(1, -1) translate(0, -900)">
            {strokes.map((st, sIdx) => {
              const isLast = sIdx === strokes.length - 1;
              const strokeDraw =
                strokeSpan > 2.5
                  ? Math.max(0.9, strokeSpan - (isLast ? Math.min(1.0, strokeSpan * 0.14) : 0))
                  : strokeSpan * 0.94;
              const sStart = c0 + sIdx * strokeSpan;
              const sEnd = sStart + strokeDraw;
              const rawP = seg(frame, sStart, sEnd);
              if (rawP <= 0) return null;
              const p = rawP >= 1 ? 1 : 0.75 * rawP + 0.25 * EASE.standard(rawP);

              const clipId = `${clipPrefix}-s${sIdx}`;
              const dashLen = st.medianLength + 60;
              const offset = dashLen * (1 - p);
              const pressWidth = baseMedianW * (0.92 + 0.2 * Math.sin(p * Math.PI));

              return (
                <g key={sIdx}>
                  <defs>
                    <clipPath id={clipId}>
                      <path d={st.outlinePath} />
                    </clipPath>
                  </defs>
                  {p >= 0.999 ? (
                    <>
                      <path d={st.outlinePath} fill={strokeColor} fillOpacity={0.94} />
                      <path
                        d={st.medianPath}
                        clipPath={`url(#${clipId})`}
                        fill="none"
                        stroke={strokeColor}
                        strokeOpacity={0.28 * seg(frame, sEnd, sEnd + 3)}
                        strokeWidth={baseMedianW * 0.52}
                        strokeDasharray="34 18 14 22"
                        strokeLinecap="round"
                      />
                    </>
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
            {showDust
              ? strokes.map((st, sIdx) => {
                  const isLast = sIdx === strokes.length - 1;
                  const strokeDraw =
                    strokeSpan > 2.5
                      ? Math.max(0.9, strokeSpan - (isLast ? Math.min(1.0, strokeSpan * 0.14) : 0))
                      : strokeSpan * 0.94;
                  const sEnd = c0 + sIdx * strokeSpan + strokeDraw;
                  if (frame < sEnd || frame > sEnd + 10) return null;
                  const tip = lastPathPoint(st.medianPath) ?? [512, 450];
                  return (
                    <ChalkStrokePuff
                      key={`puff-${sIdx}`}
                      seed={hashSeed(seed, idx, sIdx)}
                      progress={seg(frame, sEnd, sEnd + 10)}
                      cx={tip[0]}
                      cy={tip[1]}
                      color={strokeColor}
                      radius={150}
                      count={4}
                      gravity={-48}
                    />
                  );
                })
              : null}
          </g>
        </g>
      );
    } else if (item.hershey && item.hershey.paths.length > 0) {
      const paths = item.hershey.paths;
      const lengths = item.hershey.lengths;
      const pSpan = (c1 - c0) / paths.length;
      // Ensure >= 5.2px chalk stroke at 1080p so numbers & operators match Hanzi weight
      const sw = Math.max(86, (5.2 / Math.max(0.04, scale)) * strokeWidthScale);

      nodes.push(
        <g
          key={`hs-${idx}`}
          transform={`translate(${item.x.toFixed(1)}, ${item.y.toFixed(1)}) scale(${scale.toFixed(5)})`}
        >
          <g>
            {paths.map((pd, pIdx) => {
              const isLast = pIdx === paths.length - 1;
              const pDraw =
                pSpan > 2.5
                  ? Math.max(0.9, pSpan - (isLast ? Math.min(1.0, pSpan * 0.14) : 0))
                  : pSpan * 0.94;
              const p0 = c0 + pIdx * pSpan;
              const p1 = p0 + pDraw;
              const rawP = seg(frame, p0, p1);
              if (rawP <= 0) return null;
              const p = rawP >= 1 ? 1 : 0.75 * rawP + 0.25 * EASE.standard(rawP);
              const len = lengths[pIdx] + 24;
              return (
                <g key={pIdx}>
                  <path
                    d={pd}
                    fill="none"
                    stroke={strokeColor}
                    strokeOpacity={0.94}
                    strokeWidth={sw}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={len}
                    strokeDashoffset={len * (1 - p)}
                  />
                  {p >= 0.999 ? (
                    <path
                      d={pd}
                      fill="none"
                      stroke={strokeColor}
                      strokeOpacity={0.26 * seg(frame, p1, p1 + 3)}
                      strokeWidth={sw * 1.16}
                      strokeLinecap="round"
                      strokeDasharray="24 14 10 18"
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
          {showDust
            ? paths.map((pd, pIdx) => {
                const isLast = pIdx === paths.length - 1;
                const pDraw =
                  pSpan > 2.5
                    ? Math.max(0.9, pSpan - (isLast ? Math.min(1.0, pSpan * 0.14) : 0))
                    : pSpan * 0.94;
                const pEnd = c0 + pIdx * pSpan + pDraw;
                if (frame < pEnd || frame > pEnd + 10) return null;
                const tip = lastPathPoint(pd) ?? [360, 480];
                return (
                  <ChalkStrokePuff
                    key={`hpuff-${pIdx}`}
                    seed={hashSeed(seed, idx, pIdx, 3)}
                    progress={seg(frame, pEnd, pEnd + 10)}
                    cx={tip[0]}
                    cy={tip[1]}
                    color={strokeColor}
                    radius={140}
                    count={3}
                  />
                );
              })
            : null}
        </g>
      );
    }
  });

  return (
    <g>
      <defs>
        <filter
          id={grainFilterId}
          filterUnits="userSpaceOnUse"
          x={Math.floor(bx0 - pad)}
          y={Math.floor(by0 - pad)}
          width={Math.max(160, Math.ceil(bx1 - bx0 + pad * 2))}
          height={Math.max(160, Math.ceil(by1 - by0 + pad * 2))}
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.16"
            numOctaves={2}
            seed={hashSeed(seed, text) % 997}
            result="wobble"
          />
          <feDisplacementMap in="SourceGraphic" in2="wobble" scale={2.8} xChannelSelector="R" yChannelSelector="G" result="distorted" />
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.62"
            numOctaves={2}
            seed={(hashSeed(seed, text) + 17) % 997}
            result="tooth"
          />
          <feColorMatrix
            in="tooth"
            type="matrix"
            values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -0.75 1.28"
            result="chalkMask"
          />
          <feComposite in="distorted" in2="chalkMask" operator="in" />
        </filter>
      </defs>
      <g filter={`url(#${grainFilterId})`}>{nodes}</g>
    </g>
  );
};

const ChalkStrokePuff: React.FC<{
  seed: number;
  progress: number;
  cx: number;
  cy: number;
  radius: number;
  color: string;
  count: number;
  gravity?: number;
}> = ({seed, progress, cx, cy, radius, color, count, gravity = 48}) => {
  const rng = mulberry32(seed);
  const eased = EASE.emphasizedDecel(clamp01(progress));
  const fade = Math.max(0, 1 - progress);
  return (
    <g opacity={0.76 * fade}>
      {Array.from({length: count}).map((_, i) => {
        const angle = rng() * Math.PI * 2;
        const speed = (0.35 + rng() * 0.65) * radius;
        const px = cx + Math.cos(angle) * speed * eased;
        const py = cy + Math.sin(angle) * speed * eased + gravity * progress * progress;
        const r = (9 + rng() * 11) * (1 - 0.45 * progress);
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
  const view = React.useContext(ChalkCameraContext);
  const safeId = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (frame < startFrame) return null;
  const [px0, py0, px1, py1] = pathBounds(d, length);
  const pad = Math.max(40, Math.ceil(strokeWidth * 4 + 24));
  if (view) {
    const [sx0, sy0, sx1, sy1] = projectRectToScreen([px0 - pad, py0 - pad, px1 + pad, py1 + pad], view.cam, view.width, view.height);
    if (sx1 < -64 || sy1 < -64 || sx0 > view.width + 64 || sy0 > view.height + 64) return null;
  }
  const raw = clamp01(seg(frame, startFrame, endFrame));
  const p = raw <= 0 ? 0 : raw >= 1 ? 1 : 0.75 * raw + 0.25 * EASE.standard(raw);
  const strokeColor = resolveChalkColor(color);
  const fullLen = Math.max(10, length + 20);
  const maskId = `cp-mask-${safeId}`;
  const grainId = `cp-grain-${safeId}`;

  const grainDefs = (
    <filter
      id={grainId}
      filterUnits="userSpaceOnUse"
      x={Math.floor(px0 - pad)}
      y={Math.floor(py0 - pad)}
      width={Math.max(140, Math.ceil(px1 - px0 + pad * 2))}
      height={Math.max(140, Math.ceil(py1 - py0 + pad * 2))}
    >
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.16"
        numOctaves={2}
        seed={hashSeed('cp', d) % 997}
        result="wobble"
      />
      <feDisplacementMap in="SourceGraphic" in2="wobble" scale={2.5} xChannelSelector="R" yChannelSelector="G" result="distorted" />
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.6"
        numOctaves={2}
        seed={(hashSeed('cp', d) + 29) % 997}
        result="tooth"
      />
      <feColorMatrix
        in="tooth"
        type="matrix"
        values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -1.25 1.6"
        result="chalkMask"
      />
      <feComposite in="distorted" in2="chalkMask" operator="in" />
    </filter>
  );

  if (dashed) {
    return (
      <g>
        <defs>
          {grainDefs}
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x={Math.floor(px0 - pad)}
            y={Math.floor(py0 - pad)}
            width={Math.max(140, Math.ceil(px1 - px0 + pad * 2))}
            height={Math.max(140, Math.ceil(py1 - py0 + pad * 2))}
          >
            <path
              d={d}
              fill="none"
              stroke="#ffffff"
              strokeWidth={strokeWidth * 3 + 14}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={fullLen}
              strokeDashoffset={fullLen * (1 - p)}
            />
          </mask>
        </defs>
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeOpacity={0.92}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dashed}
          mask={`url(#${maskId})`}
          filter={`url(#${grainId})`}
        />
      </g>
    );
  }

  return (
    <g>
      <defs>{grainDefs}</defs>
      <g filter={`url(#${grainId})`}>
        <path
          d={d}
          fill="none"
          stroke={strokeColor}
          strokeOpacity={0.94}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={fullLen}
          strokeDashoffset={fullLen * (1 - p)}
        />
        {p >= 0.999 ? (
          <path
            d={d}
            fill="none"
            stroke={strokeColor}
            strokeOpacity={0.24}
            strokeWidth={strokeWidth * 1.2}
            strokeLinecap="round"
            strokeDasharray="16 10 6 12"
          />
        ) : null}
      </g>
    </g>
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
  const steps = 72;
  let d = '';
  let length = 0;
  let prevX = 0;
  let prevY = 0;
  const a0 = -Math.PI * 0.55 + jitter(seed, 0.25);
  const p1 = jitter(seed + 5, Math.PI);
  const p2 = jitter(seed + 13, Math.PI);
  const p3 = jitter(seed + 29, Math.PI);
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (i / steps) * Math.PI * 2.08;
    const rMod = 1 + 0.009 * Math.sin(2 * a + p1) + 0.005 * Math.cos(3 * a + p2) + 0.0025 * Math.sin(5 * a + p3);
    const px = cx + Math.cos(a) * rx * rMod;
    const py = cy + Math.sin(a) * ry * rMod;
    d += `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)} `;
    if (i > 0) length += Math.hypot(px - prevX, py - prevY);
    prevX = px;
    prevY = py;
  }
  return {d: d.trim(), length};
}
