import React from 'react';
import {brushNormal, pathMaskBounds} from '../pathGeometry';
import {
  breathe, clamp01, EASE, hashSeed, mulberry32, seg, SPRING, springTo, useFilm,
} from '../../core';
import {GUOFENG_COLORS, resolveInkColor, type InkToneKey} from './palette';

/** Native move 1: Handscroll wooden dowel & brocade unrolling from left/right */
export const ScrollUnroll: React.FC<{
  worldWidth?: number;
  openStart: number;
  openEnd: number;
  closeStart?: number;
  closeEnd?: number;
  children: React.ReactNode;
}> = ({worldWidth = 5400, openStart, openEnd, closeStart, closeEnd, children}) => {
  const {frame, height = 1080, safeBottom = 910} = useFilm();
  const instanceId = React.useId();
  const openRaw = seg(frame, openStart, openEnd);
  const openP = 0.78 * openRaw + 0.22 * EASE.standard(openRaw);
  const closeRaw = closeStart !== undefined && closeEnd !== undefined ? seg(frame, closeStart, closeEnd) : 0;
  const closeP = 0.78 * closeRaw + 0.22 * EASE.standard(closeRaw);
  const visibleFactor = Math.max(0.08, openP * (1 - 0.72 * closeP));
  const spanW = worldWidth * visibleFactor;
  const leftEdge = Math.max(0, 80 * (1 - openP));
  const rightEdge = Math.min(worldWidth, leftEdge + spanW);
  // The roller is in world space, so leave headroom for the camera's push-in.
  const rollerBottom = safeBottom - 74;
  const finialHeight = 44;

  return (
    <g>
      <defs>
        <clipPath id={`scroll-clip-${instanceId}`}>
          <rect x={leftEdge} y={32} width={Math.max(20, rightEdge - leftEdge)} height={height - 64} />
        </clipPath>
      </defs>

      <g clipPath={`url(#scroll-clip-${instanceId})`}>{children}</g>

      {/* Left brocade cap + wooden dowel */}
      <g transform={`translate(${(leftEdge - 36).toFixed(1)}, 0)`}>
        <rect x={-52} y={8} width={60} height={rollerBottom - 30} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5} />
        <rect x={-22} y={-28} width={40} height={rollerBottom + 18} rx={12} fill={GUOFENG_COLORS.woodRoller} stroke={GUOFENG_COLORS.woodDark} strokeWidth={3} />
        <rect x={-26} y={-34} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
        <rect x={-26} y={rollerBottom - finialHeight} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
      </g>

      {/* Right wooden dowel */}
      <g transform={`translate(${rightEdge.toFixed(1)}, 0)`}>
        <rect x={-8} y={8} width={54} height={rollerBottom - 30} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.ruleLine} strokeWidth={2.5} />
        <rect x={-18} y={-28} width={40} height={rollerBottom + 18} rx={12} fill={GUOFENG_COLORS.woodRoller} stroke={GUOFENG_COLORS.woodDark} strokeWidth={3} />
        <rect x={-22} y={-34} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
        <rect x={-22} y={rollerBottom - finialHeight} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
      </g>
    </g>
  );
};

function organicDropPath(rng: () => number, lobes = 20, wobble = 0.22): string {
  const pts = Array.from({length: lobes}, (_, i) => {
    const a = (i / lobes) * Math.PI * 2;
    const r = 0.84 + rng() * wobble;
    return {x: Math.cos(a) * r, y: Math.sin(a) * r};
  });
  const mid = (a: typeof pts[number], b: typeof pts[number]) =>
    `${((a.x + b.x) / 2).toFixed(4)} ${((a.y + b.y) / 2).toFixed(4)}`;
  return `M${mid(pts[pts.length - 1], pts[0])} ${pts.map((pt, i) =>
    `Q${pt.x.toFixed(4)} ${pt.y.toFixed(4)} ${mid(pt, pts[(i + 1) % pts.length])}`).join(' ')} Z`;
}

/** Native move 2: Ink drop blooming into layered organic wash cloud bridging sections */
export const InkDropTransition: React.FC<{
  cx: number;
  cy: number;
  maxRadius: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  seed?: number;
}> = ({cx, cy, maxRadius, startFrame, endFrame, tone = 'mid', seed = 613}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  const raw = seg(frame, startFrame, endFrame);
  if (raw <= 0) return null;

  const span = Math.max(1, endFrame - startFrame);
  const springSpread = clamp01(springTo(frame, startFrame, 0.06, 1.0, SPRING.gentle));
  const spread = 0.7 * springSpread + 0.3 * (0.75 * raw + 0.25 * EASE.standard(raw));
  const pulse = breathe(seed, frame, 0.03, 0.55);
  const col = resolveInkColor(tone);
  const rng = mulberry32(hashSeed('ink-drop', seed));
  const layers = Array.from({length: 5}, (_, i) => {
    const angle = (i / 5) * Math.PI * 2 + rng() * 0.55;
    const offset = i === 0 ? 0 : maxRadius * (0.18 + rng() * 0.26) * spread;
    const r = maxRadius * (i === 0 ? 0.54 : 0.42 + rng() * 0.22) * spread * pulse;
    return {
      tx: cx + Math.cos(angle) * offset,
      ty: cy + Math.sin(angle) * offset * 0.84,
      scale: r,
      path: organicDropPath(rng, 18, 0.28),
      op: i === 0 ? 0.28 : 0.16 + (i % 2) * 0.05,
    };
  });
  const gradId = `drop-grad-${instanceId}`;
  const settleFade = 1 - 0.18 * seg(frame, endFrame, endFrame + Math.min(24, span));

  return (
    <g opacity={settleFade}>
      <defs>
        <radialGradient id={gradId} cx="46%" cy="46%" r="54%">
          <stop offset="0%" stopColor={GUOFENG_COLORS.inkDense} stopOpacity={0.56} />
          <stop offset="48%" stopColor={col} stopOpacity={0.28} />
          <stop offset="86%" stopColor={col} stopOpacity={0.14} />
          <stop offset="97%" stopColor={col} stopOpacity={0.44} />
          <stop offset="100%" stopColor={col} stopOpacity={0.08} />
        </radialGradient>
      </defs>
      {layers.map((layer, idx) => (
        <path
          key={idx}
          d={layer.path}
          fill={`url(#${gradId})`}
          stroke={col}
          strokeWidth={0.016}
          strokeOpacity={0.22 * (1 - raw * 0.35)}
          opacity={layer.op / 0.28}
          transform={`translate(${layer.tx.toFixed(1)}, ${layer.ty.toFixed(1)}) scale(${layer.scale.toFixed(2)})`}
        />
      ))}
      {/* Absorption outer ring ("吸墨扩散边") */}
      <circle
        cx={cx}
        cy={cy}
        r={(maxRadius * 0.88 * spread * pulse).toFixed(1)}
        fill="none"
        stroke={col}
        strokeWidth={3.2}
        strokeDasharray="18 7 10 5"
        opacity={0.34 * (1 - raw * 0.3)}
      />
    </g>
  );
};

/** Native move 3: Carved cinnabar vermilion verdict seal landing firmly on paper */
export const VermilionSeal: React.FC<{
  text: string;
  kind?: 'yang' | 'yin';
  x: number;
  y: number;
  size?: number;
  frameStamp: number;
  tiltDeg?: number;
}> = ({text, kind = 'yang', x, y, size = 136, frameStamp, tiltDeg = -2.2}) => {
  const {frame, hanziData} = useFilm();
  if (frame < frameStamp) return null;

  const age = frame - frameStamp;
  const scale = springTo(frame, frameStamp, 1.32, 1.0, SPRING.stamp);
  const splashP = seg(age, 0, 14);
  const splashOpacity = splashP < 1 ? 0.55 * (1 - splashP) ** 1.4 : 0;
  const chars = Array.from(text).slice(0, 4);
  const twoByTwo = chars.length >= 4;
  const isYin = kind === 'yin';
  const glyphInk = isYin ? GUOFENG_COLORS.paper : GUOFENG_COLORS.vermilion;

  const renderGlyph = (ch: string, cx: number, cy: number, glyphSize: number, key: number) => {
    const entry = hanziData?.[ch];
    if (entry && entry.strokes.length > 0) {
      const s = glyphSize / 1024;
      return (
        <g
          key={key}
          transform={`translate(${(cx - glyphSize / 2).toFixed(2)}, ${(cy - glyphSize / 2).toFixed(2)}) scale(${s.toFixed(5)})`}
        >
          <g transform="scale(1, -1) translate(0, -900)">
            {entry.strokes.map((d, sIdx) => (
              <path key={sIdx} d={d} fill={glyphInk} />
            ))}
          </g>
        </g>
      );
    }
    return (
      <text
        key={key}
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontFamily="'Noto Serif SC', 'Songti SC', serif"
        fontWeight={900}
        fontSize={Math.round(glyphSize)}
        fill={glyphInk}
      >
        {ch}
      </text>
    );
  };

  return (
    <g
      transform={`translate(${(x + size / 2).toFixed(1)}, ${(y + size / 2).toFixed(1)}) rotate(${tiltDeg}) scale(${scale.toFixed(4)}) translate(${(-size / 2).toFixed(1)}, ${(-size / 2).toFixed(1)})`}
    >
      {splashOpacity > 0.01 && (
        <rect
          x={-splashP * 18}
          y={-splashP * 18}
          width={size + splashP * 36}
          height={size + splashP * 36}
          rx={10}
          fill="none"
          stroke={GUOFENG_COLORS.vermilion}
          strokeWidth={3.5 * (1 - splashP * 0.6)}
          opacity={splashOpacity}
        />
      )}
      <rect
        x={0}
        y={0}
        width={size}
        height={size}
        rx={8}
        fill={isYin ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.paper}
        fillOpacity={isYin ? 0.94 : 0.86}
        stroke={GUOFENG_COLORS.vermilion}
        strokeWidth={isYin ? 3 : 6}
      />
      <rect
        x={7}
        y={7}
        width={size - 14}
        height={size - 14}
        rx={4}
        fill="none"
        stroke={isYin ? GUOFENG_COLORS.paper : GUOFENG_COLORS.vermilion}
        strokeWidth={2}
        opacity={0.7}
      />
      {twoByTwo
        ? [
            {ch: chars[0], cx: size * 0.68, cy: size * 0.32},
            {ch: chars[1], cx: size * 0.68, cy: size * 0.68},
            {ch: chars[2], cx: size * 0.32, cy: size * 0.32},
            {ch: chars[3], cx: size * 0.32, cy: size * 0.68},
          ].map((item, i) => renderGlyph(item.ch, item.cx, item.cy, size * 0.28, i))
        : chars.map((ch, i) => {
            const count = chars.length;
            const gSize = count <= 1 ? size * 0.56 : count === 2 ? size * 0.36 : size * 0.26;
            const cy =
              count <= 1
                ? size * 0.5
                : size * (0.28 + (i / Math.max(1, count - 1)) * 0.44);
            return renderGlyph(ch, size * 0.5, cy, gSize, i);
          })}
    </g>
  );
};

/** Native move 4: Multi-filament dry-brush connector ("枯笔飞白") across scroll negative space */
export const DryBrushConnector: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
  strokeWidth?: number;
}> = ({d, length, startFrame, endFrame, tone = 'heavy', strokeWidth = 10}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.75 * raw + 0.25 * EASE.standard(raw);
  if (p <= 0) return null;

  const col = resolveInkColor(tone);
  const dash = length + 30;
  const maskId = `drybrush-mask-${instanceId}`;
  const [nx, ny] = brushNormal(d);
  const filaments = [
    {offset: -strokeWidth * 0.42, w: strokeWidth * 0.28, op: 0.78, gap: `${Math.round(length * 0.16)} 14 ${Math.round(length * 0.22)} 10`},
    {offset: -strokeWidth * 0.08, w: strokeWidth * 0.42, op: 0.92, gap: undefined},
    {offset: strokeWidth * 0.26, w: strokeWidth * 0.24, op: 0.65, gap: `${Math.round(length * 0.28)} 18 ${Math.round(length * 0.12)} 12`},
    {offset: strokeWidth * 0.5, w: strokeWidth * 0.18, op: 0.5, gap: `${Math.round(length * 0.12)} 22`},
  ];

  return (
    <g>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" {...pathMaskBounds(d, strokeWidth * 1.6)}>
          <path
            d={d}
            fill="none"
            stroke="#ffffff"
            strokeWidth={strokeWidth * 3.2}
            strokeLinecap="round"
            strokeDasharray={dash}
            strokeDashoffset={dash * (1 - p)}
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        {filaments.map((f, idx) => (
          <g key={idx} transform={`translate(${(nx * f.offset).toFixed(2)}, ${(ny * f.offset).toFixed(2)})`}>
            <path
              d={d}
              fill="none"
              stroke={col}
              strokeWidth={f.w}
              strokeLinecap="round"
              opacity={f.op}
              strokeDasharray={f.gap}
            />
          </g>
        ))}
      </g>
    </g>
  );
};

/** Native move 5: Ink absorption diffusion halo ring ("吸墨扩散边") highlighting a region */
export const InkBleedRing: React.FC<{
  id?: string;
  cx: number;
  cy: number;
  rx: number;
  ry?: number;
  startFrame: number;
  endFrame: number;
  tone?: InkToneKey | string;
}> = ({id = 'ring', cx, cy, rx, ry, startFrame, endFrame, tone = 'heavy'}) => {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.72 * raw + 0.28 * EASE.standard(raw);
  if (p <= 0) return null;

  const col = resolveInkColor(tone);
  const rY = ry ?? rx;
  const perim = Math.PI * 2 * Math.sqrt((rx * rx + rY * rY) * 0.5) + 30;
  const jitterR = 1 + ((hashSeed(id) % 5) - 2) * 0.01;
  const haloBreath = breathe(hashSeed(id), frame, 0.025, 0.65);

  return (
    <g>
      <ellipse
        cx={cx}
        cy={cy}
        rx={(rx * 1.07 * jitterR * haloBreath).toFixed(1)}
        ry={(rY * 1.07 * haloBreath).toFixed(1)}
        fill={GUOFENG_COLORS.inkLight}
        fillOpacity={0.07 * p}
        stroke={GUOFENG_COLORS.inkMid}
        strokeWidth={12}
        opacity={0.22 * (1 - p * 0.25)}
        strokeDasharray={perim * 1.1}
        strokeDashoffset={perim * 1.1 * (1 - p)}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx}
        ry={rY}
        fill="none"
        stroke={col}
        strokeWidth={4.5}
        strokeLinecap="round"
        strokeDasharray={perim}
        strokeDashoffset={perim * (1 - p)}
      />
    </g>
  );
};
