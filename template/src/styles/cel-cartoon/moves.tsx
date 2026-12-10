import React from 'react';
import {SPRING, clamp01, easeInCubic, easeInOutCubic, hashSeed, jitter, seg, smooth, springStep, stepFrame, useFilm, type ManifestBuilder} from '../../core';
import {CEL_COLORS as colors, CEL_PAINT, type CelTone} from './palette';

interface MotionFrames {
  startFrame: number;
  endFrame: number;
}

const popRelease = 0.22;
const slideRelease = 0.27;
const anchorFrame = (start: number, end: number, phase: number) => Math.ceil(start + (end - start) * phase);

export function emitCelMove(
  manifest: ManifestBuilder,
  {type, startFrame, endFrame, pan = 0}: MotionFrames & {type: 'pop_stretch' | 'boing' | 'zip_pan'; pan?: number},
): void {
  const phase = type === 'pop_stretch' ? popRelease : type === 'boing' ? slideRelease : 0;
  manifest.event({type, frame: anchorFrame(startFrame, endFrame, phase), gain: 0.68, pan});
}

export const CelPegbarHeader: React.FC<{x?: number; y?: number; width?: number}> = ({x = 0, y = 14, width = 1920}) => {
  const uid = React.useId().replace(/:/g, '');
  const pegGradId = `cel-peg-bar-${uid}`;
  const centerX = width / 2;
  const barW = 920;
  const barX = centerX - barW / 2;
  return (
    <svg
      width={width}
      height={68}
      aria-hidden="true"
      style={{position: 'absolute', left: x, top: y, overflow: 'visible', pointerEvents: 'none'}}
    >
      <defs>
        <linearGradient id={pegGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#edf1f7" />
          <stop offset="52%" stopColor={colors.pegMetal} />
          <stop offset="100%" stopColor={colors.pegShade} />
        </linearGradient>
      </defs>
      {/* Cel sheet top rule & light-table punch ticks */}
      <line x1={76} y1={34} x2={width - 76} y2={34} stroke={colors.ink} strokeWidth={2} strokeDasharray="12 10" opacity={0.32} />
      {/* Brushed aluminum Acme pegbar */}
      <rect x={barX + 5} y={16} width={barW} height={36} rx={9} fill={colors.ink} opacity={0.18} />
      <rect x={barX} y={12} width={barW} height={36} rx={8} fill={`url(#${pegGradId})`} stroke={colors.ink} strokeWidth={3} />
      <line x1={barX + 12} y1={18} x2={barX + barW - 12} y2={18} stroke="#ffffff" strokeWidth={2} opacity={0.7} />
      {[centerX - 310, centerX - 155, centerX, centerX + 155, centerX + 310].map((px, i) =>
        i === 2 ? (
          <g key={px}>
            <circle cx={px} cy={30} r={12} fill="#fdf7e4" stroke={colors.ink} strokeWidth={3} />
            <circle cx={px} cy={30} r={5} fill="#8a94a6" stroke={colors.ink} strokeWidth={1.8} />
          </g>
        ) : (
          <g key={px}>
            <rect x={px - 24} y={20} width={48} height={20} rx={10} fill="#fdf7e4" stroke={colors.ink} strokeWidth={3} />
            <rect x={px - 16} y={25} width={32} height={10} rx={5} fill="#b7c0cf" />
          </g>
        )
      )}
    </svg>
  );
};

export const CelSquashPop: React.FC<MotionFrames & {
  x?: number;
  y?: number;
  jump?: number;
  children: React.ReactNode;
}> = ({x = 0, y = 0, jump = 120, startFrame, endFrame, children}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame) return null;

  const p = seg(frame, startFrame, endFrame);
  const durSec = Math.max(0.25, (endFrame - startFrame) / fps);
  const landing = 0.66;
  const flight = seg(p, popRelease, landing);
  const height = 4 * jump * flight * (1 - flight);
  const breath = p >= 1 ? 0.016 * Math.sin(stepFrame(frame, 12, fps) * 0.45) : 0;
  let scaleY: number;
  if (p < popRelease) {
    scaleY = 1 - 0.24 * smooth(seg(p, 0, popRelease));
  } else if (p < landing) {
    scaleY = 0.76 + 0.64 * smooth(seg(p, popRelease, popRelease + 0.13)) - 0.12 * smooth(seg(p, 0.52, landing));
  } else if (p < 0.74) {
    scaleY = 1.28 - 0.60 * smooth(seg(p, landing, 0.74));
  } else {
    const settleSec = Math.max(0, (p - 0.74) * durSec);
    scaleY = 0.68 + 0.32 * springStep(settleSec, SPRING.bouncy) + breath;
  }

  return <div style={{
    position: 'absolute', left: x, top: y, transformOrigin: '50% 100%',
    transform: `translateY(${-height}px) scale(${(1 / scaleY).toFixed(4)},${scaleY.toFixed(4)})`,
  }}>{children}</div>;
};

export const CelBoilFrame: React.FC<{
  d: string;
  shadowPath?: string;
  width: number;
  height: number;
  tone?: CelTone;
  seed?: number;
  strokeWidth?: 3 | 4;
}> = ({d, shadowPath, width, height, tone = 'coral', seed = 0, strokeWidth = 4}) => {
  const {frame, fps = 30} = useFilm();
  const id = React.useId();
  const tick = stepFrame(frame, 12, fps);
  const dx = jitter(hashSeed(seed, tick, 'x'), 1.35);
  const dy = jitter(hashSeed(seed, tick, 'y'), 1.35);
  const rot = jitter(hashSeed(seed, tick, 'r'), 0.85);
  const dx2 = jitter(hashSeed(seed, tick + 7, 'ox'), 1.1);
  const dy2 = jitter(hashSeed(seed, tick + 7, 'oy'), 1.1);
  const {fill, shade} = CEL_PAINT[tone];
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}} aria-hidden>
      <defs>
        <clipPath id={`cel-shade-${id}`}><path d={d} /></clipPath>
      </defs>
      {/* Subtle acetate cel offset shadow on animation paper */}
      <g transform={`translate(${(dx + 8).toFixed(2)} ${(dy + 10).toFixed(2)})`} opacity={0.14}>
        <path d={d} fill={colors.ink} />
      </g>
      <g transform={`translate(${dx.toFixed(2)} ${dy.toFixed(2)}) rotate(${rot.toFixed(2)} ${width / 2} ${height / 2})`}>
        <path d={d} fill={fill} />
        {shadowPath && <path d={shadowPath} fill={shade} clipPath={`url(#cel-shade-${id})`} />}
        <path d={d} fill="none" stroke={colors.ink} strokeWidth={strokeWidth + 0.8} strokeLinejoin="round" />
        <path
          d={d}
          transform={`translate(${dx2.toFixed(2)} ${dy2.toFixed(2)})`}
          fill="none"
          stroke={colors.ink}
          strokeWidth={Math.max(1.8, strokeWidth * 0.45)}
          strokeLinejoin="round"
          strokeDasharray={tick % 2 === 0 ? '42 10 26 8' : '34 9 30 11'}
          opacity={0.78}
        />
      </g>
    </svg>
  );
};

export const CelAnticipationSlide: React.FC<MotionFrames & {
  dx?: number;
  dy?: number;
  pullback?: number;
  children: React.ReactNode;
}> = ({dx = 240, dy = 0, pullback = 0.14, startFrame, endFrame, children}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame) return null;

  const p = seg(frame, startFrame, endFrame);
  const durSec = Math.max(0.25, (endFrame - startFrame) / fps);
  const releaseFrame = startFrame + (endFrame - startFrame) * slideRelease;
  const distance = p < slideRelease
    ? -pullback * easeInCubic(seg(p, 0, slideRelease))
    : -pullback + (1 + pullback) * springStep(Math.max(0, (frame - releaseFrame) / fps) * (0.9 / Math.max(0.3, durSec)), SPRING.bouncy);
  const idleSway = p >= 1 ? 3 * Math.sin(stepFrame(frame, 12, fps) * 0.5) : 0;
  return <div style={{transform: `translate(${(dx * distance).toFixed(2)}px,${(dy * distance + idleSway).toFixed(2)}px)`}}>{children}</div>;
};

const ScaleDiveLayer: React.FC<MotionFrames & {
  cx: number;
  cy: number;
  scaleTo?: number;
  mode: 'dive-out' | 'emerge-in';
  worldWidth: number;
  worldHeight: number;
  children: React.ReactNode;
}> = ({startFrame, endFrame, cx, cy, scaleTo = 2.6, mode, worldWidth, worldHeight, children}) => {
  const {frame, fps = 30} = useFilm();
  const diving = mode === 'dive-out';
  if (diving ? frame > endFrame : frame < startFrame) return null;

  const p = clamp01(seg(frame, startFrame, endFrame));
  const scale = diving
    ? 1 + (scaleTo - 1) * easeInCubic(p)
    : 0.52 + 0.48 * springStep(Math.max(0, (frame - startFrame) / fps), SPRING.snappy);
  const opacity = diving ? 1 - easeInCubic(seg(p, 0.45, 1)) : Math.min(1, p * 2.2);

  return <div style={{
    position: 'absolute', left: 0, top: 0, width: worldWidth, height: worldHeight,
    transformOrigin: `${cx}px ${cy}px`,
    transform: Math.abs(scale - 1) > 0.002 ? `scale(${scale.toFixed(4)})` : undefined,
    opacity: Number(opacity.toFixed(3)), pointerEvents: 'none',
  }}>{children}</div>;
};

export const CelMacroZoom: React.FC<MotionFrames & {
  cx: number;
  cy: number;
  scaleTo?: number;
  worldWidth?: number;
  worldHeight?: number;
  macro: React.ReactNode;
  micro: React.ReactNode;
}> = ({startFrame, endFrame, cx, cy, scaleTo = 3.2, worldWidth, worldHeight, macro, micro}) => {
  const {width = 1920, height = 1080} = useFilm();
  const geometry = {cx, cy, worldWidth: worldWidth ?? width, worldHeight: worldHeight ?? height};
  const microStart = anchorFrame(startFrame, endFrame, 0.3);
  return <>
    <ScaleDiveLayer {...geometry} startFrame={startFrame} endFrame={endFrame} mode="dive-out" scaleTo={scaleTo}>
      {macro}
    </ScaleDiveLayer>
    <ScaleDiveLayer {...geometry} startFrame={microStart} endFrame={endFrame} mode="emerge-in">
      {micro}
    </ScaleDiveLayer>
  </>;
};

type Point = readonly [number, number];

export const CelElasticMorph: React.FC<MotionFrames & {
  from: readonly Point[];
  to: readonly Point[];
  width: number;
  height: number;
  tone?: CelTone;
  seed?: number;
}> = ({from, to, width, height, tone, seed, startFrame, endFrame}) => {
  const {frame, fps = 30} = useFilm();
  if (from.length < 3 || from.length !== to.length)
    throw new Error('CelElasticMorph requires matching silhouettes with at least three vertices');

  const p = seg(frame, startFrame, endFrame);
  const morphBase = frame < startFrame ? 0 : springStep(Math.max(0, (frame - startFrame) / fps), SPRING.bouncy);
  const idleBreath = p >= 1 ? 0.045 * Math.sin(stepFrame(frame, 12, fps) * 0.48) : 0;
  const morph = morphBase + idleBreath;
  const d = from.map(([x, y], i) =>
    `${i === 0 ? 'M' : 'L'}${(x + (to[i][0] - x) * morph).toFixed(2)} ${(y + (to[i][1] - y) * morph).toFixed(2)}`,
  ).join(' ') + 'Z';
  const shadow = `M${(width * 0.68).toFixed(1)} 0H${width}V${height}H${(width * 0.25).toFixed(1)}Q${(width * 0.85).toFixed(1)} ${(height * 0.65).toFixed(1)} ${(width * 0.68).toFixed(1)} 0Z`;
  return <CelBoilFrame d={d} shadowPath={shadow} width={width} height={height} tone={tone} seed={seed} />;
};
