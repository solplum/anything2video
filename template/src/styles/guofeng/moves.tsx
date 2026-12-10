import React from 'react';
import {brushNormal, pathMaskBounds} from '../pathGeometry';
import {
  breathe, clamp01, EASE, hashSeed, mulberry32, seg, SPRING, springTo, useFilm,
} from '../../core';
import {GUOFENG_COLORS, resolveInkColor, type InkToneKey} from './palette';

/** Native move 1: Handscroll carved rosewood dowel, jade finial & brocade unrolling */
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

      {/* Left brocade cap + carved rosewood dowel + jade finial */}
      <g transform={`translate(${(leftEdge - 36).toFixed(1)}, 0)`}>
        <rect x={-52} y={8} width={60} height={rollerBottom - 30} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5} />
        <rect x={-22} y={-28} width={40} height={rollerBottom + 18} rx={12} fill={GUOFENG_COLORS.woodRoller} stroke={GUOFENG_COLORS.woodDark} strokeWidth={3} />
        <rect x={-14} y={-24} width={10} height={rollerBottom + 10} rx={4} fill="#7e5838" opacity={0.45} />
        <rect x={-26} y={-34} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
        <rect x={-26} y={rollerBottom - finialHeight} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.celadon} stroke={GUOFENG_COLORS.woodDark} strokeWidth={2.5} />
      </g>

      {/* Right carved rosewood dowel + jade finial */}
      <g transform={`translate(${rightEdge.toFixed(1)}, 0)`}>
        <rect x={-8} y={8} width={54} height={rollerBottom - 30} rx={4} fill={GUOFENG_COLORS.brocade} stroke={GUOFENG_COLORS.silkTrim} strokeWidth={2.5} />
        <rect x={-18} y={-28} width={40} height={rollerBottom + 18} rx={12} fill={GUOFENG_COLORS.woodRoller} stroke={GUOFENG_COLORS.woodDark} strokeWidth={3} />
        <rect x={-10} y={-24} width={10} height={rollerBottom + 10} rx={4} fill="#7e5838" opacity={0.45} />
        <rect x={-22} y={-34} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.woodDark} />
        <rect x={-22} y={rollerBottom - finialHeight} width={48} height={finialHeight} rx={6} fill={GUOFENG_COLORS.celadon} stroke={GUOFENG_COLORS.woodDark} strokeWidth={2.5} />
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
      op: i === 0 ? 0.24 : 0.14 + (i % 2) * 0.05,
    };
  });
  const gradId = `drop-grad-${instanceId}`;
  const settleFade = 1 - 0.18 * seg(frame, endFrame, endFrame + Math.min(24, span));

  return (
    <g opacity={settleFade}>
      <defs>
        <radialGradient id={gradId} cx="46%" cy="46%" r="54%">
          <stop offset="0%" stopColor={GUOFENG_COLORS.inkDense} stopOpacity={0.48} />
          <stop offset="48%" stopColor={col} stopOpacity={0.24} />
          <stop offset="86%" stopColor={col} stopOpacity={0.1} />
          <stop offset="97%" stopColor={col} stopOpacity={0.36} />
          <stop offset="100%" stopColor={col} stopOpacity={0.05} />
        </radialGradient>
      </defs>
      {layers.map((layer, idx) => (
        <path
          key={idx}
          d={layer.path}
          fill={`url(#${gradId})`}
          stroke={col}
          strokeWidth={0.014}
          strokeOpacity={0.18 * (1 - raw * 0.35)}
          opacity={layer.op / 0.28}
          transform={`translate(${layer.tx.toFixed(1)}, ${layer.ty.toFixed(1)}) scale(${layer.scale.toFixed(2)})`}
        />
      ))}
      <circle
        cx={cx}
        cy={cy}
        r={(maxRadius * 0.88 * spread * pulse).toFixed(1)}
        fill="none"
        stroke={col}
        strokeWidth={2.8}
        strokeDasharray="18 9 10 7"
        opacity={0.28 * (1 - raw * 0.3)}
      />
    </g>
  );
};

/** Native move 3: Carved cinnabar vermilion verdict seal with authentic stone erosion */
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
  const nicks = Array.from({length: 10}, (_, i) => ({
    nx: ((hashSeed('seal-nick-x', text, i) % 86) + 7) * (size / 100),
    ny: i % 2 === 0 ? 1 : size - 5,
    nw: 3 + (hashSeed('seal-nick-w', text, i) % 5),
  }));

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
        rx={7}
        fill={isYin ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.paper}
        fillOpacity={isYin ? 0.92 : 0.86}
        stroke={GUOFENG_COLORS.cinnabarDeep}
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
      {/* Stone-carved cinnabar paste erosion flecks */}
      {nicks.map((n, i) => (
        <rect key={i} x={n.nx.toFixed(1)} y={n.ny} width={n.nw} height={4} fill={GUOFENG_COLORS.paper} opacity={0.55} />
      ))}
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
        fill={col}
        fillOpacity={0.05 * p}
        stroke={col}
        strokeWidth={11}
        opacity={0.14 * (1 - p * 0.25)}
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
        strokeWidth={4.2}
        strokeLinecap="round"
        strokeDasharray={perim}
        strokeDashoffset={perim * (1 - p)}
      />
    </g>
  );
};

/** Layered Song-style ink-wash mountain range & mist horizon ("水墨青绿远山") */
export const InkMountainRange: React.FC<{
  worldWidth?: number;
  baseY?: number;
}> = ({worldWidth = 5600, baseY = 834}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const farGrad = `mtn-far-${uid}`;
  const midGrad = `mtn-mid-${uid}`;
  const buildRidge = (amp: number, freq: number, seed: number, offset: number) => {
    const pts: string[] = [`M 0 ${baseY}`];
    const step = 120;
    for (let x = 0; x <= worldWidth; x += step) {
      const n1 = Math.sin(x * freq + seed) * 0.55 + Math.sin(x * freq * 2.3 + seed * 1.7) * 0.28;
      const n2 = ((hashSeed('mtn', seed, x) % 100) / 100 - 0.5) * 0.32;
      const h = Math.max(18, offset + (n1 + n2 + 0.85) * amp);
      pts.push(`L ${x} ${(baseY - h).toFixed(1)}`);
    }
    pts.push(`L ${worldWidth} ${baseY} Z`);
    return pts.join(' ');
  };

  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <linearGradient id={farGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GUOFENG_COLORS.celadon} stopOpacity="0.22" />
          <stop offset="68%" stopColor={GUOFENG_COLORS.celadon} stopOpacity="0.09" />
          <stop offset="100%" stopColor={GUOFENG_COLORS.paper} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={midGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={GUOFENG_COLORS.indigoWash} stopOpacity="0.2" />
          <stop offset="62%" stopColor={GUOFENG_COLORS.mineralBlue} stopOpacity="0.08" />
          <stop offset="100%" stopColor={GUOFENG_COLORS.paper} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={buildRidge(105, 0.0022, 11, 65)} fill={`url(#${farGrad})`} />
      <path d={buildRidge(68, 0.0038, 37, 32)} fill={`url(#${midGrad})`} />
    </g>
  );
};

/** Wispy painted ink mist / classical scroll clouds ("云烟祥云") */
export const ClassicalCloudRibbon: React.FC<{
  x: number;
  y: number;
  width?: number;
  tone?: InkToneKey | string;
  opacity?: number;
}> = ({x, y, width = 320, tone = 'light', opacity = 0.24}) => {
  const col = resolveInkColor(tone);
  return (
    <g aria-hidden="true" opacity={opacity} pointerEvents="none">
      <path
        d={`M ${x} ${y} C ${x + width * 0.22} ${y - 26}, ${x + width * 0.34} ${y - 6}, ${x + width * 0.52} ${y - 18} C ${x + width * 0.72} ${y - 30}, ${x + width * 0.86} ${y + 6}, ${x + width} ${y - 4}`}
        fill="none"
        stroke={col}
        strokeWidth={14}
        strokeLinecap="round"
        opacity={0.45}
      />
      <path
        d={`M ${x + width * 0.14} ${y + 18} C ${x + width * 0.38} ${y + 4}, ${x + width * 0.62} ${y + 28}, ${x + width * 0.88} ${y + 10}`}
        fill="none"
        stroke={col}
        strokeWidth={8}
        strokeLinecap="round"
        opacity={0.65}
      />
    </g>
  );
};

/** Classical Song astronomical armillary chart medallion (lunar or solar with 11-day gap wedge) */
export const CelestialArmillaryRing: React.FC<{
  variant: 'lunar' | 'solar';
  cx: number;
  cy: number;
  r: number;
  startFrame: number;
  endFrame: number;
  gapDeg?: number;
}> = ({variant, cx, cy, r, startFrame, endFrame, gapDeg = 11}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const p = EASE.emphasizedDecel(seg(frame, startFrame, endFrame));
  if (p <= 0) return null;

  const isSolar = variant === 'solar';
  const ringCol = isSolar ? GUOFENG_COLORS.goldOchre : GUOFENG_COLORS.mineralBlue;
  const ticks = isSolar ? 24 : 12;
  const spin = ((frame - startFrame) * (isSolar ? 0.18 : 0.24)) % 360;
  const glow = breathe(`arm-${variant}`, frame, 0.03, 0.7);
  const orbGrad = `orb-${variant}-${uid}`;
  const wedgeRad = (gapDeg * Math.PI) / 180;
  const wx1 = cx + Math.sin(0) * (r * 0.82);
  const wy1 = cy - Math.cos(0) * (r * 0.82);
  const wx2 = cx + Math.sin(wedgeRad) * (r * 0.82);
  const wy2 = cy - Math.cos(wedgeRad) * (r * 0.82);

  return (
    <g opacity={p}>
      <defs>
        <radialGradient id={orbGrad} cx="42%" cy="40%" r="58%">
          <stop offset="0%" stopColor={isSolar ? '#f6d887' : '#e6dfd0'} stopOpacity={0.92} />
          <stop offset="56%" stopColor={isSolar ? GUOFENG_COLORS.goldOchre : '#6e8a90'} stopOpacity={0.62} />
          <stop offset="100%" stopColor={isSolar ? GUOFENG_COLORS.vermilion : GUOFENG_COLORS.indigoWash} stopOpacity={0.28} />
        </radialGradient>
      </defs>

      {/* Outer Song astrolabe ring + rotating constellation ticks */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={ringCol} strokeWidth={3.5} opacity={0.78} />
      <circle cx={cx} cy={cy} r={r * 0.82} fill="none" stroke={ringCol} strokeWidth={1.8} strokeDasharray="10 8" opacity={0.55} />
      <g transform={`rotate(${spin.toFixed(2)} ${cx} ${cy})`}>
        {Array.from({length: ticks}, (_, i) => {
          const ang = (i / ticks) * Math.PI * 2 - Math.PI / 2;
          const major = i % (ticks / 4) === 0;
          const r0 = major ? r * 0.84 : r * 0.9;
          const r1 = r * 1.04;
          return (
            <g key={i}>
              <line
                x1={(cx + Math.cos(ang) * r0).toFixed(1)}
                y1={(cy + Math.sin(ang) * r0).toFixed(1)}
                x2={(cx + Math.cos(ang) * r1).toFixed(1)}
                y2={(cy + Math.sin(ang) * r1).toFixed(1)}
                stroke={major ? GUOFENG_COLORS.vermilion : ringCol}
                strokeWidth={major ? 4 : 2.2}
                strokeLinecap="round"
              />
              <circle
                cx={(cx + Math.cos(ang) * (r * 1.08)).toFixed(1)}
                cy={(cy + Math.sin(ang) * (r * 1.08)).toFixed(1)}
                r={major ? 5.5 : 3.5}
                fill={major ? GUOFENG_COLORS.vermilion : ringCol}
                opacity={0.8}
              />
            </g>
          );
        })}
      </g>

      {isSolar ? (
        <>
          {/* Highlighted 11-day excess solar-year arc wedge ("十一日差度") */}
          <path
            d={`M ${cx} ${cy} L ${wx1.toFixed(1)} ${wy1.toFixed(1)} A ${(r * 0.82).toFixed(1)} ${(r * 0.82).toFixed(1)} 0 0 1 ${wx2.toFixed(1)} ${wy2.toFixed(1)} Z`}
            fill={GUOFENG_COLORS.vermilion}
            fillOpacity={0.34}
            stroke={GUOFENG_COLORS.vermilion}
            strokeWidth={2.5}
          />
          <circle cx={cx} cy={cy} r={(r * 0.44 * glow).toFixed(1)} fill={`url(#${orbGrad})`} />
          <circle cx={cx} cy={cy} r={(r * 0.25 * glow).toFixed(1)} fill={GUOFENG_COLORS.vermilion} fillOpacity={0.28} />
        </>
      ) : (
        <>
          <circle cx={cx} cy={cy} r={(r * 0.56).toFixed(1)} fill={`url(#${orbGrad})`} opacity={0.36} />
          <path
            d={`M ${cx} ${cy - r * 0.58} A ${r * 0.58} ${r * 0.58} 0 1 1 ${cx} ${cy + r * 0.58} A ${r * 0.39} ${r * 0.58} 0 1 0 ${cx} ${cy - r * 0.58} Z`}
            fill={`url(#${orbGrad})`}
            stroke={GUOFENG_COLORS.mineralBlue}
            strokeWidth={2.2}
            strokeOpacity={0.45}
            transform={`translate(${cx} ${cy}) scale(${glow.toFixed(4)}) translate(${-cx} ${-cy})`}
          />
        </>
      )}
    </g>
  );
};

/** Classical stone gnomon sundial observatory base ("圭表测影台") */
export const InkGnomonSundial: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame: number;
}> = ({x, y, startFrame, endFrame}) => {
  const {frame} = useFilm();
  const p = EASE.emphasizedDecel(seg(frame, startFrame, endFrame));
  if (p <= 0) return null;
  return (
    <g opacity={0.85 * p}>
      {/* Stepped stone plinth */}
      <path
        d={`M ${x - 86} ${y} L ${x + 86} ${y} L ${x + 68} ${y - 26} L ${x - 68} ${y - 26} Z`}
        fill={GUOFENG_COLORS.inkHeavy}
        fillOpacity={0.2}
        stroke={GUOFENG_COLORS.inkHeavy}
        strokeWidth={2.5}
      />
      <path
        d={`M ${x - 52} ${y - 26} L ${x + 52} ${y - 26} L ${x + 36} ${y - 52} L ${x - 36} ${y - 52} Z`}
        fill={GUOFENG_COLORS.mineralBlue}
        fillOpacity={0.18}
        stroke={GUOFENG_COLORS.inkHeavy}
        strokeWidth={2}
      />
      {/* Diagonal golden solar ray */}
      <line
        x1={x + 210}
        y1={y - 440}
        x2={x + 12}
        y2={y - 60}
        stroke={GUOFENG_COLORS.goldOchre}
        strokeWidth={3.5}
        strokeDasharray="14 10"
        opacity={0.78}
      />
      <circle cx={x + 210} cy={y - 440} r={22} fill={GUOFENG_COLORS.goldBright} fillOpacity={0.42} stroke={GUOFENG_COLORS.vermilion} strokeWidth={2.5} />
    </g>
  );
};

/** Pure geometric decorative cinnabar colophon emblem (zero Hanzi) */
export const SealOrnament: React.FC<{
  x: number;
  y: number;
  size?: number;
  startFrame: number;
}> = ({x, y, size = 76, startFrame}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const sc = springTo(frame, startFrame, 1.25, 1.0, SPRING.stamp);
  return (
    <g transform={`translate(${x + size / 2} ${y + size / 2}) rotate(-3) scale(${sc.toFixed(4)}) translate(${-size / 2} ${-size / 2})`} opacity={0.86}>
      <rect x={0} y={0} width={size} height={size} rx={6} fill={GUOFENG_COLORS.paper} stroke={GUOFENG_COLORS.vermilion} strokeWidth={4} />
      <rect x={8} y={8} width={size - 16} height={size - 16} rx={3} fill="none" stroke={GUOFENG_COLORS.vermilion} strokeWidth={1.8} />
      <circle cx={size / 2} cy={size / 2} r={size * 0.24} fill="none" stroke={GUOFENG_COLORS.vermilion} strokeWidth={3} />
      <circle cx={size / 2} cy={size / 2} r={size * 0.08} fill={GUOFENG_COLORS.vermilion} />
      <line x1={size * 0.5} y1={12} x2={size * 0.5} y2={size * 0.24} stroke={GUOFENG_COLORS.vermilion} strokeWidth={2.4} />
      <line x1={size * 0.5} y1={size * 0.76} x2={size * 0.5} y2={size - 12} stroke={GUOFENG_COLORS.vermilion} strokeWidth={2.4} />
    </g>
  );
};
