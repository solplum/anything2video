import React from 'react';
import {clamp01, easeInCubic, easeInOutCubic, hashSeed, jitter, seg, smooth, springClosed, stepFrame, useFilm, type ManifestBuilder} from '../../core';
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

export const CelSquashPop: React.FC<MotionFrames & {
  x?: number;
  y?: number;
  jump?: number;
  children: React.ReactNode;
}> = ({x = 0, y = 0, jump = 120, startFrame, endFrame, children}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = seg(frame, startFrame, endFrame);
  const landing = 0.66;
  const flight = seg(p, popRelease, landing);
  const height = 4 * jump * flight * (1 - flight);
  let scaleY: number;
  if (p < popRelease) {
    scaleY = 1 - 0.22 * smooth(seg(p, 0, popRelease));
  } else if (p < landing) {
    scaleY = 0.78 + 0.61 * smooth(seg(p, popRelease, popRelease + 0.13)) - 0.12 * smooth(seg(p, 0.52, landing));
  } else if (p < 0.74) {
    scaleY = 1.27 - 0.57 * smooth(seg(p, landing, 0.74));
  } else {
    const settle = seg(p, 0.74, 1);
    scaleY = 1 - 0.3 * (1 - springClosed(settle * 0.52, 18, 0.48)) * (1 - settle);
  }

  return <div style={{
    position: 'absolute', left: x, top: y, transformOrigin: '50% 100%',
    transform: `translateY(${-height}px) scale(${1 / scaleY},${scaleY})`,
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
  const dx = jitter(hashSeed(seed, tick, 'x'), 0.65);
  const dy = jitter(hashSeed(seed, tick, 'y'), 0.65);
  const {fill, shade} = CEL_PAINT[tone];
  return (
    <svg width={width} height={height} style={{display: 'block', overflow: 'visible'}} aria-hidden>
      <defs>
        <clipPath id={`cel-shade-${id}`}><path d={d} /></clipPath>
        <filter id={`cel-boil-${id}`} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.054" numOctaves={1}
            seed={1 + (hashSeed(seed, tick) % 999)} result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale={2.2} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
      <g transform={`translate(${dx} ${dy})`} filter={`url(#cel-boil-${id})`}>
        <path d={d} fill={fill} />
        {shadowPath && <path d={shadowPath} fill={shade} clipPath={`url(#cel-shade-${id})`} />}
        <path d={d} fill="none" stroke={colors.ink} strokeWidth={strokeWidth} strokeLinejoin="round" />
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
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = seg(frame, startFrame, endFrame);
  const travel = seg(p, slideRelease, 1);
  const distance = p < slideRelease
    ? -pullback * easeInCubic(seg(p, 0, slideRelease))
    : 1 - (1 + pullback) * (1 - springClosed(travel * 0.58, 14, 0.48)) * (1 - travel);
  return <div style={{transform: `translate(${dx * distance}px,${dy * distance}px)`}}>{children}</div>;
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
  const {frame} = useFilm();
  const diving = mode === 'dive-out';
  if (diving ? frame > endFrame : frame < startFrame) return null;

  const p = clamp01(easeInOutCubic(seg(frame, startFrame, endFrame)));
  const scale = diving ? 1 + (scaleTo - 1) * p : 0.45 + 0.55 * p;
  const opacity = diving ? 1 - Math.pow(p, 1.8) : Math.min(1, p * 1.45);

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
  const {frame} = useFilm();
  if (from.length < 3 || from.length !== to.length)
    throw new Error('CelElasticMorph requires matching silhouettes with at least three vertices');

  const p = seg(frame, startFrame, endFrame);
  const morph = 1 - (1 - springClosed(p * 0.68, 15, 0.43)) * (1 - p);
  const d = from.map(([x, y], i) =>
    `${i === 0 ? 'M' : 'L'}${x + (to[i][0] - x) * morph} ${y + (to[i][1] - y) * morph}`,
  ).join(' ') + 'Z';
  const shadowPath = `M0 ${height * 0.75} Q${width * 0.5} ${height * 0.46} ${width} ${height * 0.7}
    V${height}H0Z`;
  return <CelBoilFrame {...{d, shadowPath, width, height, tone, seed}} />;
};
