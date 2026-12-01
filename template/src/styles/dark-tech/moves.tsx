import React from 'react';
import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  easeOutExpo,
  mulberry32,
  seg,
  useFilm,
} from '../../core';
import {DARK_TECH_COLORS, resolveDarkTechColor, type DarkTechToneKey} from './palette';

/** Native move 1: Oblique photon sweep edge wiping hidden content into full luminance */
export const LightSweepReveal: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  tone?: DarkTechToneKey | string;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, tone = 'cyan', children}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutExpo(seg(frame, startFrame, endFrame)));
  const col = resolveDarkTechColor(tone);
  const cutPct = (p * 116).toFixed(1);
  const slantPct = Math.max(0, p * 116 - 14).toFixed(1);
  const beamX = width * p;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        overflow: 'hidden',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `polygon(0% 0%, ${cutPct}% 0%, ${slantPct}% 100%, 0% 100%)`,
        }}
      >
        {children}
      </div>
      {p > 0.01 && p < 0.99 ? (
        <div
          style={{
            position: 'absolute',
            left: beamX - 28,
            top: -12,
            width: 56,
            height: height + 24,
            transform: 'skewX(-12deg)',
            background: `linear-gradient(90deg, transparent 0%, ${col}66 48%, #ffffffdd 55%, transparent 100%)`,
          }}
        />
      ) : null}
    </div>
  );
};

/** Native move 2: Optical rack focus shifting depth plane sharpness & opacity */
export const FocusRack: React.FC<{
  focusStart: number;
  focusEnd: number;
  mode: 'in' | 'out';
  maxBlur?: number;
  minOpacity?: number;
  children: React.ReactNode;
}> = ({focusStart, focusEnd, mode, maxBlur = 6.5, minOpacity = 0.28, children}) => {
  const {frame} = useFilm();
  const p = clamp01(easeInOutCubic(seg(frame, focusStart, focusEnd)));
  const blurAmount = mode === 'in' ? maxBlur * (1 - p) : maxBlur * p;
  const opacity = mode === 'in' ? minOpacity + (1 - minOpacity) * p : 1 - (1 - minOpacity) * p;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        opacity: Number(opacity.toFixed(3)),
        filter: blurAmount > 0.2 ? `blur(${blurAmount.toFixed(2)}px)` : undefined,
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};

export function ringTargets(cx: number, cy: number, radius: number, count: number): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * radius, cy + Math.sin(a) * radius]);
  }
  return pts;
}

export function gridTargets(
  x: number,
  y: number,
  width: number,
  height: number,
  cols: number,
  rows: number
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const dx = cols > 1 ? width / (cols - 1) : 0;
  const dy = rows > 1 ? height / (rows - 1) : 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      pts.push([x + c * dx, y + r * dy]);
    }
  }
  return pts;
}

/** Native move 3: Seeded particle cloud converging onto exact target coordinates */
export const ParticleAssemble: React.FC<{
  targets: Array<[number, number]>;
  startFrame: number;
  endFrame: number;
  spreadRadius?: number;
  dotRadius?: number;
  tone?: DarkTechToneKey | string;
  seed?: number;
  connectClosed?: boolean;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  targets,
  startFrame,
  endFrame,
  spreadRadius = 240,
  dotRadius = 4.5,
  tone = 'cyan',
  seed = 7103,
  connectClosed = false,
  worldWidth = 3400,
  worldHeight = 1900,
}) => {
  const {frame} = useFilm();
  const offsets = React.useMemo(() => {
    const rng = mulberry32(seed);
    return targets.map(() => {
      const angle = rng() * Math.PI * 2;
      const dist = spreadRadius * (0.35 + rng() * 0.65);
      return [Math.cos(angle) * dist, Math.sin(angle) * dist, rng() * 0.22] as const;
    });
  }, [targets, spreadRadius, seed]);

  if (frame < startFrame || targets.length === 0) return null;

  const col = resolveDarkTechColor(tone);
  const rawP = clamp01(seg(frame, startFrame, endFrame));
  const resolved: Array<[number, number]> = targets.map(([tx, ty], i) => {
    const [dx, dy, delay] = offsets[i];
    const localP = clamp01((rawP - delay * 0.45) / (1 - delay * 0.45));
    const e = easeOutExpo(localP);
    return [tx + dx * (1 - e), ty + dy * (1 - e)];
  });

  const lineOpacity = rawP > 0.65 ? clamp01((rawP - 0.65) / 0.35) * 0.55 : 0;

  return (
    <svg
      width={worldWidth}
      height={worldHeight}
      style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
    >
      {connectClosed && lineOpacity > 0.02 ? (
        <polygon
          points={resolved.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' ')}
          fill="none"
          stroke={col}
          strokeWidth={1.8}
          opacity={lineOpacity}
        />
      ) : null}
      {resolved.map(([px, py], idx) => (
        <g key={idx}>
          <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={(dotRadius * 2.1).toFixed(1)} fill={col} opacity={0.18} />
          <circle cx={px.toFixed(1)} cy={py.toFixed(1)} r={dotRadius.toFixed(1)} fill={col} opacity={0.92} />
        </g>
      ))}
    </svg>
  );
};

/** Native move 4: Precision wireframe outline solidifying into obsidian metallic shell */
export const WireframeToSolid: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  wireEndFrame: number;
  solidStartFrame: number;
  solidEndFrame: number;
  tone?: DarkTechToneKey | string;
  strokeWidth?: number;
  solidFill?: string;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  d,
  length,
  startFrame,
  wireEndFrame,
  solidStartFrame,
  solidEndFrame,
  tone = 'cyan',
  strokeWidth = 2.6,
  solidFill = DARK_TECH_COLORS.moduleFill,
  worldWidth = 3400,
  worldHeight = 1900,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const col = resolveDarkTechColor(tone);
  const drawP = clamp01(easeOutCubic(seg(frame, startFrame, wireEndFrame)));
  const solidP = clamp01(easeOutExpo(seg(frame, solidStartFrame, solidEndFrame)));

  return (
    <svg
      width={worldWidth}
      height={worldHeight}
      style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
    >
      {solidP > 0.01 ? (
        <path d={d} fill={solidFill} fillOpacity={(solidP * 0.92).toFixed(3)} stroke="none" />
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={strokeWidth * 2.6}
        strokeDasharray={length}
        strokeDashoffset={Math.max(0, length * (1 - drawP))}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.18 + 0.14 * solidP}
      />
      <path
        d={d}
        fill="none"
        stroke={col}
        strokeWidth={strokeWidth}
        strokeDasharray={length}
        strokeDashoffset={Math.max(0, length * (1 - drawP))}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.95}
      />
    </svg>
  );
};

/** Native move 5: Luminescent telemetry polyline growing along path with glowing leading node */
export const GlowDataLine: React.FC<{
  points: Array<[number, number]>;
  startFrame: number;
  endFrame: number;
  tone?: DarkTechToneKey | string;
  strokeWidth?: number;
  showTip?: boolean;
  areaBaselineY?: number;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  points,
  startFrame,
  endFrame,
  tone = 'cyan',
  strokeWidth = 4,
  showTip = true,
  areaBaselineY,
  worldWidth = 3400,
  worldHeight = 1900,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame || points.length < 2) return null;

  const col = resolveDarkTechColor(tone);
  const p = clamp01(easeOutCubic(seg(frame, startFrame, endFrame)));

  let totalLen = 0;
  const segLens: number[] = [];
  for (let i = 1; i < points.length; i++) {
    const l = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    segLens.push(l);
    totalLen += l;
  }

  const targetDist = totalLen * p;
  let acc = 0;
  const visiblePts: Array<[number, number]> = [points[0]];
  for (let i = 0; i < segLens.length; i++) {
    const segL = segLens[i];
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (acc + segL <= targetDist) {
      visiblePts.push([x1, y1]);
      acc += segL;
    } else {
      const frac = segL > 0 ? (targetDist - acc) / segL : 0;
      visiblePts.push([x0 + (x1 - x0) * frac, y0 + (y1 - y0) * frac]);
      break;
    }
  }

  const tip = visiblePts[visiblePts.length - 1];
  const dStr = visiblePts.map(([px, py], i) => `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`).join(' ');
  const areaD =
    areaBaselineY !== undefined
      ? `${dStr} L ${tip[0].toFixed(1)} ${areaBaselineY} L ${visiblePts[0][0].toFixed(1)} ${areaBaselineY} Z`
      : null;

  return (
    <svg
      width={worldWidth}
      height={worldHeight}
      style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
    >
      {areaD ? <path d={areaD} fill={col} opacity={0.11} /> : null}
      <path d={dStr} fill="none" stroke={col} strokeWidth={strokeWidth * 3.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.22} />
      <path d={dStr} fill="none" stroke={col} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      {showTip ? (
        <g>
          <circle cx={tip[0].toFixed(1)} cy={tip[1].toFixed(1)} r={strokeWidth * 3.1} fill={col} opacity={0.24} />
          <circle cx={tip[0].toFixed(1)} cy={tip[1].toFixed(1)} r={strokeWidth * 1.45} fill="#ffffff" stroke={col} strokeWidth={2} />
        </g>
      ) : null}
    </svg>
  );
};

/** Native move 6: Optical Z-push + symmetric soft defocus transition between stage acts */
export const BlurPushTransition: React.FC<{
  startFrame: number;
  endFrame: number;
  direction: 'in' | 'out';
  maxBlur?: number;
  originX?: number;
  originY?: number;
  children: React.ReactNode;
}> = ({startFrame, endFrame, direction, maxBlur = 10, originX = 960, originY = 540, children}) => {
  const {frame} = useFilm();
  if (direction === 'out' && frame > endFrame) return null;
  if (direction === 'in' && frame < startFrame) return null;

  const p = clamp01(easeInOutCubic(seg(frame, startFrame, endFrame)));
  const scale = direction === 'out' ? 1 + 0.16 * p : 0.88 + 0.12 * p;
  const blur = direction === 'out' ? maxBlur * p : maxBlur * (1 - p);
  const opacity = direction === 'out' ? 1 - p : p;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transformOrigin: `${originX}px ${originY}px`,
        transform: Math.abs(scale - 1) > 0.002 ? `scale(${scale.toFixed(4)})` : undefined,
        opacity: Number(opacity.toFixed(3)),
        filter: blur > 0.2 ? `blur(${blur.toFixed(2)}px)` : undefined,
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};
