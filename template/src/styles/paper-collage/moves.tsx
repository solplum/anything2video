import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, clamp01, easeOutCubic, hashSeed, seg, springStep, SPRING, stepFrame, useFilm, type CameraState} from '../../core';
import {COLLAGE_COLORS, resolvePaperColor, type PaperToneKey} from './palette';

/** Snap continuous 30fps frame number onto a 12fps stop-motion clock */
export function step12(frame: number): number {
  return Math.floor((frame * 12) / 30) * 2.5;
}

/** Deterministic subtle handmade stop-motion angular wiggle at 12fps */
export function boilTilt(frame: number, seed: number, ampDeg = 0.8): number {
  const tick = Math.floor((frame * 12) / 30);
  const h = hashSeed('collage-boil', seed, tick % 6);
  return (((h % 200) / 100) - 1) * ampDeg;
}

interface TornGeom {
  poly: string;
  pulpPoly: string;
  fibers: Array<{x1: number; y1: number; x2: number; y2: number}>;
}

function buildTornGeom(width: number, height: number, seed: number): TornGeom {
  const step = 16;
  const cols = Math.max(6, Math.floor(width / step));
  const rows = Math.max(5, Math.floor(height / step));
  const dx = width / cols;
  const dy = height / rows;
  const pts: Array<[number, number]> = [];
  const pulpPts: Array<[number, number]> = [];

  const pushPt = (px: number, py: number, nx: number, ny: number, idx: number, tag: string) => {
    pts.push([px, py]);
    const exp = 3.2 + (hashSeed(seed, 'pulp', tag, idx) % 34) / 10;
    pulpPts.push([px + nx * exp, py + ny * exp]);
  };

  for (let i = 0; i <= cols; i++) {
    const j = i === 0 || i === cols ? 0 : ((hashSeed(seed, 't', i) % 10) - 5) + ((hashSeed(seed, 't2', i) % 4) - 2);
    pushPt(i * dx, j, 0, -1, i, 't');
  }
  for (let i = 1; i <= rows; i++) {
    const j = i === rows ? 0 : ((hashSeed(seed, 'r', i) % 10) - 5) + ((hashSeed(seed, 'r2', i) % 4) - 2);
    pushPt(width + j, i * dy, 1, 0, i, 'r');
  }
  for (let i = cols - 1; i >= 0; i--) {
    const j = i === 0 ? 0 : ((hashSeed(seed, 'b', i) % 10) - 5) + ((hashSeed(seed, 'b2', i) % 4) - 2);
    pushPt(i * dx, height + j, 0, 1, i, 'b');
  }
  for (let i = rows - 1; i >= 1; i--) {
    const j = ((hashSeed(seed, 'l', i) % 10) - 5) + ((hashSeed(seed, 'l2', i) % 4) - 2);
    pushPt(j, i * dy, -1, 0, i, 'l');
  }

  const fibers = pts
    .filter((_, idx) => idx % 2 === 0)
    .map(([px, py], idx) => {
      const dxC = px - width / 2;
      const dyC = py - height / 2;
      const len = Math.hypot(dxC, dyC) || 1;
      const fray = 3.4 + (hashSeed(seed, 'fib', idx) % 38) / 10;
      return {
        x1: Number(px.toFixed(1)),
        y1: Number(py.toFixed(1)),
        x2: Number((px + (fray * dxC) / len).toFixed(1)),
        y2: Number((py + (fray * dyC) / len).toFixed(1)),
      };
    });

  return {
    poly: pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '),
    pulpPoly: pulpPts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '),
    fibers,
  };
}

/** 4-layer torn cardstock SVG body (blurred cast shadow + contact shadow + white torn pulp rim + textured face) */
const CardstockLayer: React.FC<{
  width: number;
  height: number;
  geom: TornGeom;
  bg: string;
  blurId: string;
  clipId: string;
  airborne?: number;
  shadowDepth?: number;
}> = ({width, height, geom, bg, blurId, clipId, airborne = 0, shadowDepth = 8}) => {
  const shX = (shadowDepth * 0.8 + 16 * airborne).toFixed(1);
  const shY = (shadowDepth + 18 * airborne).toFixed(1);
  return (
    <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <filter id={blurId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation={5 + 5 * airborne} />
        </filter>
        <clipPath id={clipId}>
          <polygon points={geom.poly} />
        </clipPath>
      </defs>
      {/* 1. Soft directional ambient cast shadow */}
      <polygon
        points={geom.pulpPoly}
        fill={COLLAGE_COLORS.espresso}
        opacity={0.24 + 0.08 * airborne}
        transform={`translate(${shX}, ${shY})`}
        filter={`url(#${blurId})`}
      />
      {/* 2. Tight contact shadow under deckle edge */}
      <polygon points={geom.pulpPoly} fill={COLLAGE_COLORS.espresso} opacity={0.15} transform="translate(2.5, 3.5)" />
      {/* 3. Exposed torn white cotton-pulp rim & micro fiber whiskers */}
      <polygon points={geom.pulpPoly} fill={COLLAGE_COLORS.paperPulp} />
      <g stroke={COLLAGE_COLORS.paperPulp} strokeWidth={1.0} strokeLinecap="round" opacity={0.86}>
        {geom.fibers.map((f, idx) => (
          <line key={idx} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} />
        ))}
      </g>
      {/* 4. Colored cardstock face with subtle paper-edge bevel */}
      <polygon points={geom.poly} fill={bg} stroke="rgba(38, 31, 26, 0.16)" strokeWidth={1} strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`} pointerEvents="none">
        <rect x={0} y={0} width={width} height={height} fill="rgba(255, 250, 238, 0.08)" />
      </g>
    </svg>
  );
};

/** Native move 1: Deterministic hand-torn cardstock cutout stepping at 12fps with 4-layer shadow & pulp rim */
export const TornPaperCutout: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  tiltDeg?: number;
  paper?: PaperToneKey | string;
  seed?: number;
  startFrame: number;
  endFrame: number;
  slideY?: number;
  boil?: boolean;
  children?: React.ReactNode;
}> = ({
  x,
  y,
  width,
  height,
  tiltDeg = -1.6,
  paper = 'cream',
  seed = 104,
  startFrame,
  endFrame,
  slideY = 48,
  boil = true,
  children,
}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const geom = React.useMemo(() => buildTornGeom(width, height, seed), [width, height, seed]);
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const sp = springStep(Math.max(0, sf - startFrame) / 30, SPRING.bouncy);
  const bg = resolvePaperColor(paper);
  const dy = (1 - sp) * -slideY;
  const airborne = 1 - clamp01(sp);
  const scale = 1 + 0.045 * airborne;
  const rot = tiltDeg + (boil ? boilTilt(frame, seed, 0.65) : 0);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transformOrigin: '50% 50%',
        transform: `translateY(${dy.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <CardstockLayer
        width={width}
        height={height}
        geom={geom}
        bg={bg}
        blurId={`tpc-blur-${uid}`}
        clipId={`tpc-clip-${uid}`}
        airborne={airborne}
        shadowDepth={10}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 4,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.24,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div style={{position: 'relative', width, height}}>{children}</div>
    </div>
  );
};

/** Native move 2: Translucent jagged-end washi/masking tape slapping across corners at 12fps */
export const MaskingTapeStrip: React.FC<{
  x: number;
  y: number;
  length?: number;
  thickness?: number;
  angleDeg?: number;
  startFrame: number;
  endFrame: number;
}> = ({x, y, length = 156, thickness = 42, angleDeg = -28, startFrame, endFrame}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const p = clamp01(seg(sf, startFrame, endFrame));
  const visW = Math.max(12, length * p);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: visW,
        height: thickness,
        transformOrigin: '0 50%',
        transform: `rotate(${angleDeg}deg)`,
        background: `linear-gradient(180deg, rgba(252, 241, 200, 0.84) 0%, ${COLLAGE_COLORS.tape} 52%, rgba(226, 206, 152, 0.8) 100%)`,
        borderTop: `1px solid ${COLLAGE_COLORS.tapeEdge}`,
        borderBottom: `1px solid ${COLLAGE_COLORS.tapeEdge}`,
        boxShadow: '2px 5px 8px rgba(38, 31, 26, 0.24)',
        clipPath: 'polygon(0% 4%, 97% 0%, 100% 22%, 94% 48%, 99% 76%, 95% 100%, 2% 96%, 0% 70%, 4% 40%)',
        pointerEvents: 'none',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 2px, transparent 2px, transparent 9px)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};

/** Native move 3: 3D stepped card fold-open reveal at 12fps with tactile spine crease & deckle pulp edge */
export const PaperFoldFlip: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  axis?: 'Y' | 'X';
  paper?: PaperToneKey | string;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, axis = 'Y', paper = 'newsprint', children}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const geom = React.useMemo(
    () => buildTornGeom(width, height, hashSeed('fold', x, y, width, height)),
    [width, height, x, y]
  );
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const p = clamp01(springStep(Math.max(0, sf - startFrame) / 30, SPRING.snappy));
  const deg = (1 - p) * -86;
  const origin = axis === 'Y' ? '0% 50%' : '50% 0%';
  const bg = resolvePaperColor(paper);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        perspective: 1200,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'relative',
          width,
          height,
          transformOrigin: origin,
          transform: axis === 'Y' ? `rotateY(${deg.toFixed(1)}deg)` : `rotateX(${deg.toFixed(1)}deg)`,
        }}
      >
        <CardstockLayer
          width={width}
          height={height}
          geom={geom}
          bg={bg}
          blurId={`pff-blur-${uid}`}
          clipId={`pff-clip-${uid}`}
          shadowDepth={10}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              axis === 'Y'
                ? 'linear-gradient(90deg, rgba(38, 31, 26, 0.16) 0%, transparent 16%)'
                : 'linear-gradient(180deg, rgba(38, 31, 26, 0.16) 0%, transparent 16%)',
            pointerEvents: 'none',
          }}
        />
        <div style={{position: 'relative', width, height}}>{children}</div>
      </div>
    </div>
  );
};

/** Native move 4: Torn-edge newspaper halftone-dot collage patch stepping at 12fps */
export const HalftoneCollageBlock: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  cols?: number;
  rows?: number;
  dotTone?: PaperToneKey | string;
  paper?: PaperToneKey | string;
  tiltDeg?: number;
  startFrame: number;
  endFrame: number;
}> = ({
  x,
  y,
  width,
  height,
  cols = 12,
  rows = 6,
  dotTone = 'terracotta',
  paper = 'newsprint',
  tiltDeg = 1.4,
  startFrame,
  endFrame,
}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const seed = hashSeed('halftone-torn', x, y, width, height);
  const geom = React.useMemo(() => buildTornGeom(width, height, seed), [width, height, seed]);
  if (frame < startFrame) return null;

  const sf = step12(frame);
  const sp = springStep(Math.max(0, sf - startFrame) / 30, SPRING.bouncy);
  const p = clamp01(seg(sf, startFrame, endFrame));
  const airborne = 1 - clamp01(sp);
  const dropY = (1 - sp) * -36;
  const scale = 1 + 0.04 * airborne;
  const rot = tiltDeg + boilTilt(frame, seed, 0.5);
  const dotCol = resolvePaperColor(dotTone);
  const bg = resolvePaperColor(paper);
  const dx = (width - 28) / cols;
  const dy = (height - 24) / rows;
  const maxR = Math.min(dx, dy) * 0.34;
  const activeCount = Math.round(cols * rows * p);

  const circles: React.ReactNode[] = [];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (idx < activeCount) {
        const strength = 0.38 + 0.62 * (c / Math.max(1, cols - 1));
        circles.push(
          <circle
            key={idx}
            cx={(14 + (c + 0.5) * dx).toFixed(1)}
            cy={(12 + (r + 0.5) * dy).toFixed(1)}
            r={(maxR * strength).toFixed(1)}
            fill={dotCol}
            opacity={0.88}
          />
        );
      }
      idx++;
    }
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transform: `translateY(${dropY.toFixed(1)}px) scale(${scale.toFixed(4)}) rotate(${rot.toFixed(2)}deg)`,
        pointerEvents: 'none',
      }}
    >
      <CardstockLayer
        width={width}
        height={height}
        geom={geom}
        bg={bg}
        blurId={`ht-blur-${uid}`}
        clipId={`ht-clip-${uid}`}
        airborne={airborne}
        shadowDepth={8}
      />
      <svg width={width} height={height} style={{position: 'relative', overflow: 'visible'}}>
        {circles}
      </svg>
    </div>
  );
};

/** Layered cut-paper polygon/shape with soft cast shadow + white torn pulp rim (zero black cartoon outlines) */
export const LayeredCutoutShape: React.FC<{
  points: string;
  fill: PaperToneKey | string;
  shadowBlurId?: string;
  dx?: number;
  dy?: number;
  pulpRim?: boolean;
  children?: React.ReactNode;
}> = ({points, fill, shadowBlurId, dx = 5, dy = 7, pulpRim = true, children}) => {
  const col = resolvePaperColor(fill);
  return (
    <g>
      <polygon
        points={points}
        fill={COLLAGE_COLORS.espresso}
        opacity={0.22}
        transform={`translate(${dx}, ${dy})`}
        filter={shadowBlurId ? `url(#${shadowBlurId})` : undefined}
      />
      <polygon points={points} fill={COLLAGE_COLORS.espresso} opacity={0.14} transform="translate(1.5, 2.5)" />
      {pulpRim ? (
        <polygon points={points} fill={COLLAGE_COLORS.paperPulp} stroke={COLLAGE_COLORS.paperPulp} strokeWidth={5} strokeLinejoin="round" />
      ) : null}
      <polygon points={points} fill={col} stroke="rgba(38, 31, 26, 0.16)" strokeWidth={0.9} strokeLinejoin="round" />
      {children}
    </g>
  );
};

/** Metallic brass split-pin / brad pinning layered cardstock pieces */
export const BrassPaperPin: React.FC<{cx: number; cy: number; r?: number}> = ({cx, cy, r = 11}) => (
  <g transform={`translate(${cx}, ${cy})`}>
    <circle cx={2.2} cy={3.2} r={r} fill={COLLAGE_COLORS.espresso} opacity={0.28} />
    <circle cx={0} cy={0} r={r} fill={COLLAGE_COLORS.brass} stroke={COLLAGE_COLORS.brassDark} strokeWidth={1.2} />
    <circle cx={-r * 0.28} cy={-r * 0.28} r={r * 0.32} fill="#f7e4a8" opacity={0.8} />
    <line x1={-r * 0.58} y1={-r * 0.18} x2={r * 0.58} y2={r * 0.18} stroke={COLLAGE_COLORS.brassDark} strokeWidth={1.6} strokeLinecap="round" />
  </g>
);

/** Dashed hand-stitched craft twine arrow connecting collage steps */
export const StitchedThreadPath: React.FC<{
  d: string;
  color?: PaperToneKey | string;
  strokeWidth?: number;
  dash?: string;
}> = ({d, color = 'terracotta', strokeWidth = 4.5, dash = '14 10'}) => {
  const col = resolvePaperColor(color);
  return (
    <g>
      <path d={d} fill="none" stroke={COLLAGE_COLORS.espresso} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinecap="round" opacity={0.18} transform="translate(2, 3)" />
      <path d={d} fill="none" stroke={col} strokeWidth={strokeWidth} strokeDasharray={dash} strokeLinecap="round" />
    </g>
  );
};

/** Multi-layered cut-paper pressure/temperature dial gauge with brass pin pivot */
export const PaperGaugeDial: React.FC<{
  cx: number;
  cy: number;
  r: number;
  value01: number;
  label: string;
  subLabel?: string;
  tone?: PaperToneKey | string;
  shadowBlurId?: string;
}> = ({cx, cy, r, value01, label, subLabel, tone = 'terracotta', shadowBlurId}) => {
  const accent = resolvePaperColor(tone);
  const needleDeg = -125 + clamp01(value01) * 250;
  const rad = ((needleDeg - 90) * Math.PI) / 180;
  const nx = cx + Math.cos(rad) * (r * 0.64);
  const ny = cy + Math.sin(rad) * (r * 0.64);
  return (
    <g>
      <circle cx={cx + 6} cy={cy + 9} r={r + 8} fill={COLLAGE_COLORS.espresso} opacity={0.24} filter={shadowBlurId ? `url(#${shadowBlurId})` : undefined} />
      <circle cx={cx} cy={cy} r={r + 8} fill={COLLAGE_COLORS.paperPulp} />
      <circle cx={cx} cy={cy} r={r + 3} fill={COLLAGE_COLORS.kraft} />
      <circle cx={cx} cy={cy} r={r - 12} fill={COLLAGE_COLORS.cream} stroke="rgba(38, 31, 26, 0.14)" strokeWidth={1} />
      {/* Colored scale arc */}
      <path
        d={`M ${(cx + Math.cos((-215 * Math.PI) / 180) * (r - 28)).toFixed(1)} ${(cy + Math.sin((-215 * Math.PI) / 180) * (r - 28)).toFixed(1)} A ${r - 28} ${r - 28} 0 1 1 ${(cx + Math.cos((35 * Math.PI) / 180) * (r - 28)).toFixed(1)} ${(cy + Math.sin((35 * Math.PI) / 180) * (r - 28)).toFixed(1)}`}
        fill="none"
        stroke={accent}
        strokeWidth={12}
        strokeLinecap="round"
        opacity={0.78}
      />
      {/* Scale ticks */}
      {Array.from({length: 9}, (_, i) => {
        const a = ((-215 + i * 31.25) * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={(cx + Math.cos(a) * (r - 40)).toFixed(1)}
            y1={(cy + Math.sin(a) * (r - 40)).toFixed(1)}
            x2={(cx + Math.cos(a) * (r - 20)).toFixed(1)}
            y2={(cy + Math.sin(a) * (r - 20)).toFixed(1)}
            stroke={COLLAGE_COLORS.espresso}
            strokeWidth={i % 2 === 0 ? 3 : 1.8}
            opacity={0.65}
          />
        );
      })}
      {/* Cut-paper gauge needle + brass pivot */}
      <line x1={cx + 2} y1={cy + 3} x2={nx + 2} y2={ny + 3} stroke={COLLAGE_COLORS.espresso} strokeWidth={7} strokeLinecap="round" opacity={0.2} />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={COLLAGE_COLORS.espresso} strokeWidth={6} strokeLinecap="round" />
      <BrassPaperPin cx={cx} cy={cy} r={12} />
      <foreignObject x={cx - r * 0.72} y={cy + r * 0.28} width={r * 1.44} height={82} overflow="visible">
        <div style={{textAlign: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 34, lineHeight: 1.05, color: COLLAGE_COLORS.espresso}}>
          {label}
          {subLabel ? <div style={{fontSize: 20, opacity: 0.72, marginTop: 2}}>{subLabel}</div> : null}
        </div>
      </foreignObject>
    </g>
  );
};

/** Multi-layered cut-paper thermometer showing cold-to-hot compression rise */
export const PaperThermometer: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  level01: number;
  tempLabel: string;
  shadowBlurId?: string;
}> = ({x, y, width, height, level01, tempLabel, shadowBlurId}) => {
  const fillCol = level01 > 0.5 ? COLLAGE_COLORS.terracotta : COLLAGE_COLORS.prussian;
  const bulbR = width * 0.42;
  const tubeW = width * 0.34;
  const tubeX = x + (width - tubeW) / 2;
  const tubeTop = y + 24;
  const tubeBot = y + height - bulbR * 1.4;
  const fillH = Math.max(24, (tubeBot - tubeTop - 16) * clamp01(level01));
  return (
    <g>
      <rect
        x={x + 5}
        y={y + 8}
        width={width}
        height={height}
        rx={10}
        fill={COLLAGE_COLORS.espresso}
        opacity={0.22}
        filter={shadowBlurId ? `url(#${shadowBlurId})` : undefined}
      />
      <rect x={x - 3} y={y - 3} width={width + 6} height={height + 6} rx={12} fill={COLLAGE_COLORS.paperPulp} />
      <rect x={x} y={y} width={width} height={height} rx={10} fill={COLLAGE_COLORS.cream} stroke="rgba(38, 31, 26, 0.14)" strokeWidth={1} />
      <rect x={tubeX} y={tubeTop} width={tubeW} height={tubeBot - tubeTop} rx={tubeW / 2} fill={COLLAGE_COLORS.newsprint} />
      <rect x={tubeX + 4} y={tubeBot - fillH} width={tubeW - 8} height={fillH + 10} rx={(tubeW - 8) / 2} fill={fillCol} />
      <circle cx={x + width / 2} cy={tubeBot + bulbR * 0.35} r={bulbR * 0.72} fill={COLLAGE_COLORS.paperPulp} />
      <circle cx={x + width / 2} cy={tubeBot + bulbR * 0.35} r={bulbR * 0.56} fill={fillCol} />
      {Array.from({length: 6}, (_, i) => {
        const ty = tubeTop + 16 + ((tubeBot - tubeTop - 32) * i) / 5;
        return <line key={i} x1={tubeX - 14} y1={ty} x2={tubeX - 4} y2={ty} stroke={COLLAGE_COLORS.espresso} strokeWidth={2.5} opacity={0.5} />;
      })}
      <BrassPaperPin cx={x + width / 2} cy={y + 12} r={7} />
      <foreignObject x={x - 24} y={y + height + 10} width={width + 48} height={46} overflow="visible">
        <div style={{textAlign: 'center', fontFamily: FONT_SANS, fontWeight: 800, fontSize: 28, color: COLLAGE_COLORS.espresso}}>
          {tempLabel}
        </div>
      </foreignObject>
    </g>
  );
};

type DeckledFaceProps = {
  width: number;
  height: number;
  seed: number;
  paper: string;
  shadow?: number;
};

const DeckledFace: React.FC<DeckledFaceProps> = ({width, height, seed, paper, shadow = 0}) => {
  const geom = buildTornGeom(width, height, seed);
  return (
    <svg aria-hidden="true" width={width} height={height} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {shadow > 0 ? (
        <polygon points={geom.pulpPoly} fill={COLLAGE_COLORS.espresso} opacity={0.22}
          transform={`translate(${shadow * 0.8} ${shadow})`} style={{filter: `blur(${shadow * 0.26}px)`}} />
      ) : null}
      <polygon points={geom.pulpPoly} fill={COLLAGE_COLORS.paperPulp} />
      <g stroke={COLLAGE_COLORS.paperPulp} strokeWidth={0.8} strokeLinecap="round" opacity={0.82}>
        {geom.fibers.map((f, i) => (
          <line key={i} x1={f.x1} y1={f.y1} x2={f.x2} y2={f.y2} />
        ))}
      </g>
      <polygon points={geom.poly} fill={paper} stroke="rgba(38, 31, 26, 0.16)" strokeWidth={0.9} />
    </svg>
  );
};

export const PopUpFoldLayer: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  angleDeg?: number;
  paper?: PaperToneKey | string;
  seed?: number;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, angleDeg = 64, paper = 'cream', seed = 0, children}) => {
  const {frame, fps} = useFilm();
  if (frame < startFrame) return null;

  const fold = easeOutCubic(seg(stepFrame(frame, 12, fps), startFrame, endFrame));
  const angle = Math.min(85, Math.max(0, angleDeg)) * fold;
  const radians = angle * Math.PI / 180;
  const elevation = Math.sin(radians) * height;
  const footprint = Math.cos(radians);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, perspective: Math.max(width, height) * 3,
      perspectiveOrigin: '50% 100%', pointerEvents: 'none'}}>
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, backgroundColor: COLLAGE_COLORS.espresso, borderRadius: '3% 3% 0 0',
        transformOrigin: '50% 100%',
        transform: `translate(${(4 + elevation * 0.32).toFixed(2)}px, ${(5 + elevation * 0.1).toFixed(2)}px) scaleY(${footprint.toFixed(4)})`,
        filter: `blur(${(2 + elevation * 0.045).toFixed(2)}px)`, opacity: 0.25 - 0.1 * fold,
      }} />
      <div style={{position: 'absolute', inset: 0, transformOrigin: '50% 100%', transform: `rotateX(${-angle}deg)`}}>
        <DeckledFace width={width} height={height} seed={seed} paper={resolvePaperColor(paper)} />
        <div style={{position: 'relative', width, height}}>{children}</div>
        <div aria-hidden="true" style={{position: 'absolute', left: 2, right: 2, bottom: 0, height: 14,
          background: 'linear-gradient(to top, rgba(38, 31, 26, 0.24), transparent)'}} />
      </div>
    </div>
  );
};

type CutoutPlane = {paper?: PaperToneKey | string; children?: React.ReactNode};
const depthPaper = ['newsprint', 'ochre', 'cream'] as const;

export const CutoutDepthStack: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  cam: CameraState;
  planes: readonly [CutoutPlane, CutoutPlane, CutoutPlane];
  spacing?: number;
  seed?: number;
}> = ({x, y, width, height, cam, planes, spacing = 24, seed = 0}) => (
  <div style={{position: 'absolute', left: x, top: y, width, height, pointerEvents: 'none'}}>
    {planes.map(({paper, children}, i) => {
      const depth = (i - 1) * 0.1;
      const dx = i * spacing + depth * (x + width / 2 - cam.cx);
      const dy = -i * spacing * 0.7 + depth * (y + height / 2 - cam.cy);
      return (
        <div key={i} style={{position: 'absolute', inset: 0, transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`}}>
          <DeckledFace width={width} height={height} seed={hashSeed('cutout-depth', seed, i)}
            paper={resolvePaperColor(paper ?? depthPaper[i])} shadow={4 + i * 5} />
          <div style={{position: 'relative', width, height}}>{children}</div>
        </div>
      );
    })}
  </div>
);
