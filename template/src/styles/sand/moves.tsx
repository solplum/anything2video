import React from 'react';
import {easeInOutCubic, easeOutCubic, mulberry32, seg, useFilm} from '../../core';
import {SAND_COLORS, resolveSandStrokeColor, type SandToneKey} from './palette';
import {FingerTracePath} from './sandStroke';

/** Native move 1: Sweeping palm revealing backlit amber glass + pushed sand ridge + soft hand shadow */
export const PalmSweep: React.FC<{
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  direction?: 'right' | 'left';
  intensity?: number;
}> = ({
  x,
  y,
  width,
  height,
  startFrame,
  endFrame,
  direction = 'right',
  intensity = 0.85,
}) => {
  const {frame, safeBottom = 910} = useFilm();
  const instanceId = React.useId();
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  // Leave room for the camera push-in and the lip and shadow below the sweep.
  const depth = safeBottom - 114 - y;
  const sweepHeight = Math.min(height, depth - 24, depth / 1.08);
  if (p <= 0.005 || sweepHeight <= 0) return null;

  const revealW = width * p;
  const rx = direction === 'right' ? x : x + (width - revealW);
  const edgeX = direction === 'right' ? x + revealW : x + (width - revealW);
  const clipId = `palm-clip-${instanceId}`;
  const active = frame >= startFrame && frame <= endFrame;
  const centerY = y + sweepHeight * 0.5;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={rx} y={y - 24} width={Math.max(1, revealW)} height={sweepHeight + 48} rx={sweepHeight * 0.25} />
        </clipPath>
      </defs>

      {/* Revealed warm backlit zone */}
      <g clipPath={`url(#${clipId})`}>
        <ellipse
          cx={x + width * 0.5}
          cy={centerY}
          rx={width * 0.56}
          ry={sweepHeight * 0.62}
          fill="url(#sand-sweep-light)"
          opacity={intensity}
        />
        <rect
          x={x}
          y={y}
          width={width}
          height={sweepHeight}
          rx={sweepHeight * 0.24}
          fill={SAND_COLORS.backlitWarm}
          opacity={0.28 * intensity}
        />
      </g>

      {/* Displaced dark sand ridge accumulated on leading/outer rim */}
      <path
        d={`M ${edgeX.toFixed(1)} ${(y - 10).toFixed(1)} Q ${(edgeX + (direction === 'right' ? 22 : -22)).toFixed(1)} ${centerY.toFixed(1)} ${(edgeX - (direction === 'right' ? 10 : -10)).toFixed(1)} ${(y + sweepHeight + 10).toFixed(1)}`}
        fill="none"
        stroke={SAND_COLORS.sandRidge}
        strokeWidth={26}
        strokeLinecap="round"
        opacity={0.68}
      />

      {/* Soft translucent palm-edge shadow during active sweep */}
      {active ? (
        <ellipse
          cx={edgeX + (direction === 'right' ? 32 : -32)}
          cy={centerY}
          rx={62}
          ry={sweepHeight * 0.58}
          fill="#160c05"
          opacity={0.42 * Math.sin(Math.PI * p)}
        />
      ) : null}
    </g>
  );
};

/** Native move 2: Finger-carved trench path with active bright tip gleam */
export const FingerTrace: React.FC<{
  d: string;
  length: number;
  startFrame: number;
  endFrame: number;
  tone?: SandToneKey | string;
  strokeWidth?: number;
  tipX?: number;
  tipY?: number;
}> = ({d, length, startFrame, endFrame, tone = 'warm', strokeWidth = 10, tipX, tipY}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  if (p <= 0) return null;
  const col = resolveSandStrokeColor(tone);
  return (
    <g>
      <FingerTracePath
        d={d}
        length={length}
        startFrame={startFrame}
        endFrame={endFrame}
        tone={col}
        strokeWidth={strokeWidth}
      />
      {tipX !== undefined && tipY !== undefined && frame >= startFrame && frame <= endFrame ? (
        <circle cx={tipX} cy={tipY} r={strokeWidth * 1.4} fill={SAND_COLORS.backlitCore} opacity={0.85} />
      ) : null}
    </g>
  );
};

/** Native move 3: Cascading organic dark sand curtain burying prior diagram smoothly */
export const SandPour: React.FC<{
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  startFrame: number;
  endFrame: number;
  direction?: 'down' | 'right';
  seed?: number;
}> = ({
  x = 0,
  y = 0,
  width = 1920,
  height = 1080,
  startFrame,
  endFrame,
  direction = 'down',
  seed = 901,
}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0.005) return null;

  const rng = mulberry32(seed);
  const pourId = `sand-pour-${instanceId}`;
  const coverH = direction === 'down' ? height * p : height;
  const coverW = direction === 'right' ? width * p : width;

  // Wavy organic curtain path (never a razor-sharp rectangle)
  const organicPath =
    direction === 'down'
      ? `M ${x - 20} ${y - 20} L ${x + width + 20} ${y - 20} L ${x + width + 20} ${(y + coverH).toFixed(1)} Q ${(x + width * 0.72).toFixed(1)} ${(y + coverH + 46).toFixed(1)} ${(x + width * 0.45).toFixed(1)} ${(y + coverH - 18).toFixed(1)} T ${x - 20} ${(y + coverH + 20).toFixed(1)} Z`
      : `M ${x - 20} ${y - 20} L ${(x + coverW).toFixed(1)} ${y - 20} Q ${(x + coverW + 44).toFixed(1)} ${(y + height * 0.38).toFixed(1)} ${(x + coverW - 22).toFixed(1)} ${(y + height * 0.68).toFixed(1)} T ${(x + coverW + 18).toFixed(1)} ${y + height + 20} L ${x - 20} ${y + height + 20} Z`;

  const streams: React.ReactNode[] = [];
  if (frame < endFrame + 4) {
    for (let i = 0; i < 22; i++) {
      const sx = direction === 'down' ? x + rng() * width : x + coverW - 80 + rng() * 120;
      const sy = direction === 'down' ? y + coverH - 95 + rng() * 150 : y + rng() * height;
      const len = 36 + rng() * 92;
      streams.push(
        <line
          key={i}
          x1={sx.toFixed(1)}
          y1={Math.max(y, sy - len).toFixed(1)}
          x2={(sx + (direction === 'right' ? len * 0.4 : (rng() - 0.5) * 14)).toFixed(1)}
          y2={Math.min(y + height, sy).toFixed(1)}
          stroke={i % 3 === 0 ? SAND_COLORS.backlitDeep : SAND_COLORS.sandRidge}
          strokeWidth={2 + rng() * 3.5}
          strokeLinecap="round"
          opacity={0.75}
        />
      );
    }
  }

  return (
    <g>
      <defs>
        <linearGradient
          id={pourId}
          x1={direction === 'down' ? '0' : '1'}
          y1={direction === 'down' ? '1' : '0'}
          x2="0"
          y2="0"
        >
          <stop offset="0%" stopColor={SAND_COLORS.sandMid} stopOpacity="0.12" />
          <stop offset="12%" stopColor={SAND_COLORS.sandMid} stopOpacity="0.94" />
          <stop offset="100%" stopColor={SAND_COLORS.sandMid} stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <path d={organicPath} fill={`url(#${pourId})`} />
      <path d={organicPath} fill="url(#sand-grain-pattern)" opacity={0.85} />
      {/* Warm backlit sand ripples on fresh sand surface so cover never turns flat dead brown */}
      <ellipse
        cx={(x + coverW * 0.5).toFixed(1)}
        cy={(y + coverH * 0.45).toFixed(1)}
        rx={Math.max(40, coverW * 0.34).toFixed(1)}
        ry={Math.max(30, coverH * 0.24).toFixed(1)}
        fill={SAND_COLORS.sandThin}
        opacity={0.32}
      />
      {direction === 'down' ? (
        <path
          d={`M ${x} ${(y + coverH).toFixed(1)} Q ${x + width * 0.35} ${(y + coverH + 22).toFixed(1)} ${x + width * 0.7} ${(y + coverH - 12).toFixed(1)} T ${x + width} ${(y + coverH).toFixed(1)}`}
          fill="none"
          stroke={SAND_COLORS.sandRidge}
          strokeWidth={18}
          opacity={0.62}
        />
      ) : null}
      {streams}
    </g>
  );
};

/** Native move 4: Deterministic sifted fine-grain density scatter over a region */
export const SandSift: React.FC<{
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  startFrame: number;
  endFrame: number;
  count?: number;
  tone?: 'dark' | 'light';
  seed?: number;
}> = ({cx, cy, rx, ry, startFrame, endFrame, count = 110, tone = 'dark', seed = 411}) => {
  const {frame} = useFilm();
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0) return null;

  const rng = mulberry32(seed);
  const visibleCount = Math.round(count * p);
  const nodes: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const rad = Math.sqrt(rng());
    const px = cx + Math.cos(angle) * rx * rad;
    const py = cy + Math.sin(angle) * ry * rad;
    const r = 2.2 + rng() * 4.8;
    const col = tone === 'dark' ? (i % 4 === 0 ? SAND_COLORS.sandRidge : SAND_COLORS.sandThick) : (i % 3 === 0 ? SAND_COLORS.backlitCore : SAND_COLORS.backlitMid);
    if (i < visibleCount) {
      nodes.push(<circle key={i} cx={px.toFixed(1)} cy={py.toFixed(1)} r={r.toFixed(1)} fill={col} opacity={0.82} />);
    }
  }
  return <g>{nodes}</g>;
};

/** Native move 5: Directional wind gust dispersing grains and veiling region softly back into sand (feathered, never rectangular) */
export const SandBlow: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
  directionDeg?: number;
  seed?: number;
}> = ({x, y, width, height, startFrame, endFrame, directionDeg = -10, seed = 733}) => {
  const {frame} = useFilm();
  const instanceId = React.useId();
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  if (p <= 0.005) return null;

  const rad = (directionDeg * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const rng = mulberry32(seed);
  const blowId = `sand-blow-${instanceId}`;
  const grains: React.ReactNode[] = [];

  for (let i = 0; i < 72; i++) {
    const bx = x + rng() * width;
    const by = y + rng() * height;
    const speed = 160 + rng() * 440;
    const gx = bx + dx * speed * p;
    const gy = by + dy * speed * p + Math.sin(p * Math.PI + i) * 14;
    const r = 2.4 + rng() * 4.5;
    grains.push(
      <circle
        key={i}
        cx={gx.toFixed(1)}
        cy={gy.toFixed(1)}
        r={r.toFixed(1)}
        fill={i % 2 === 0 ? SAND_COLORS.backlitWarm : SAND_COLORS.sandThin}
        opacity={0.78 * (1 - p * 0.42)}
      />
    );
  }

  return (
    <g>
      <defs>
        <radialGradient id={blowId} cx="50%" cy="50%" r="54%">
          <stop offset="0%" stopColor={SAND_COLORS.sandMid} stopOpacity={Math.min(0.95, p * 0.96)} />
          <stop offset="72%" stopColor={SAND_COLORS.sandMid} stopOpacity={Math.min(0.86, p * 0.88)} />
          <stop offset="100%" stopColor={SAND_COLORS.sandMid} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse
        cx={x + width * 0.5}
        cy={y + height * 0.5}
        rx={width * 0.64}
        ry={height * 0.66}
        fill={`url(#${blowId})`}
      />
      {grains}
    </g>
  );
};
