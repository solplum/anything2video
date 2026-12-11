import React from 'react';
import {
  SPRING,
  anticipateOvershoot,
  areaScale,
  clamp01,
  easeInCubic,
  followChain,
  hashSeed,
  hitstopWarp,
  jitter,
  morphRing,
  ringToSvgPath,
  seg,
  shockwaveRing,
  smooth,
  springImpulse,
  springStep,
  stepFrame,
  useFilm,
  velocityGate,
  velocityStretch,
  type ManifestBuilder,
} from '../../core';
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

export interface CelImpactReboundState {
  warpedFrame: number;
  inHitstop: boolean;
  hitAge: number;
  sx: number;
  sy: number;
  impactFlash: number;
  floorSag: number;
}

/**
 * Pure f(frame) collision hitstop + peak-squash hold + damped jelly rebound + floor sag.
 */
export function celImpactRebound(
  frame: number,
  impactFrame: number,
  opts: {holdFrames?: number; squashAmp?: number; f?: number; zeta?: number; fps?: number; floorAmp?: number} = {},
): CelImpactReboundState {
  const {holdFrames = 2, squashAmp = 0.42, f = 3.6, zeta = 0.30, fps = 30, floorAmp = 18} = opts;
  const hw = hitstopWarp(frame, [{at: impactFrame, holdFrames}]);
  const wf = hw.warpedFrame;
  if (wf < impactFrame) {
    return {
      warpedFrame: wf,
      inHitstop: false,
      hitAge: 0,
      sx: 1,
      sy: 1,
      impactFlash: 0,
      floorSag: 0,
    };
  }
  const elapsedSec = Math.max(0, (wf - impactFrame) / fps);
  const rebound = 1 - springStep(elapsedSec, {f, zeta, r: 0});
  const {sx, sy} = areaScale(1 - squashAmp * rebound, 0.46, 1.85);
  const impactFlash = clamp01(1 - (frame - impactFrame) / 11);
  const floorSag = springImpulse(frame + 1, impactFrame, {amp: floorAmp, f: f + 0.4, zeta: 0.34, fps});
  return {
    warpedFrame: wf,
    inHitstop: hw.inHitstop,
    hitAge: hw.hitAge,
    sx,
    sy,
    impactFlash,
    floorSag,
  };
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
        ),
      )}
    </svg>
  );
};

export const CelSquashPop: React.FC<
  MotionFrames & {
    x?: number;
    y?: number;
    jump?: number;
    children: React.ReactNode;
  }
> = ({x = 0, y = 0, jump = 120, startFrame, endFrame, children}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame) return null;

  const span = Math.max(12, endFrame - startFrame);
  const landingFrame = startFrame + Math.round(span * 0.66);
  const releaseFrame = startFrame + Math.round(span * popRelease);

  const evalSquashPose = (fEval: number) => {
    const rb = celImpactRebound(fEval, landingFrame, {holdFrames: 2, squashAmp: 0.36, f: 3.6, zeta: 0.30, fps});
    const wf = rb.warpedFrame;
    if (wf <= startFrame) return {height: 0, sx: 1, sy: 1, inHitstop: false};
    if (wf < releaseFrame) {
      const syCrouch = 1 - 0.32 * easeInCubic(seg(wf, startFrame, releaseFrame));
      const {sx, sy} = areaScale(syCrouch, 0.46, 1.85);
      return {height: 0, sx, sy, inHitstop: false};
    }
    if (wf < landingFrame) {
      const fl = seg(wf, releaseFrame, landingFrame);
      const height = 4 * jump * fl * (1 - fl);
      const prevFl = seg(wf - 1, releaseFrame, landingFrame);
      const vy = -(4 * jump * fl * (1 - fl) - 4 * jump * prevFl * (1 - prevFl));
      const vs = velocityStretch(0, vy, {gain: 0.018, maxStretch: 1.44, threshold: 2.5});
      const {sx, sy} = areaScale(vs.sx, 0.46, 1.85);
      return {height, sx, sy, inHitstop: false};
    }
    const postP = seg(wf, landingFrame, Math.max(landingFrame + 12, endFrame));
    const tinyHop = 0.10 * jump * Math.sin(postP * Math.PI) * Math.exp(-postP * 2.2);
    const breath = postP >= 1 ? 0.016 * Math.sin(stepFrame(fEval, 12, fps) * 0.45) : 0;
    const {sx, sy} = areaScale(rb.sy + breath, 0.46, 1.85);
    return {height: Math.max(0, tinyHop), sx, sy, inHitstop: rb.inHitstop};
  };

  const cur = evalSquashPose(frame);
  const prev = evalSquashPose(frame - 1);
  const vyDisplay = cur.inHitstop ? 0 : Math.abs(cur.height - prev.height);
  const gate = velocityGate(vyDisplay, 8, 28);
  const ghosts = gate > 0.04 ? followChain(frame, evalSquashPose, 3, 1.4).slice(1) : [];
  const wave = shockwaveRing(frame, landingFrame, {durationFrames: 14, baseRadius: 28, maxRadius: 165, maxStroke: 7});

  return (
    <div style={{position: 'absolute', left: x, top: y}}>
      <div style={{position: 'relative', display: 'inline-block'}}>
        {wave.active && (
          <svg
            width={380}
            height={110}
            viewBox="-190 -55 380 110"
            aria-hidden="true"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 0,
              transform: 'translate(-50%, 50%)',
              pointerEvents: 'none',
            }}
          >
            <ellipse
              cx={0}
              cy={0}
              rx={wave.radius}
              ry={wave.radius * 0.24}
              fill="none"
              stroke={colors.tealShade}
              strokeWidth={wave.strokeWidth}
              opacity={wave.opacity * 0.8}
            />
          </svg>
        )}
        {ghosts.map((g) => (
          <div
            key={g.index}
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              transformOrigin: '50% 100%',
              transform: `translateY(${(-g.value.height).toFixed(2)}px) scale(${g.value.sx.toFixed(4)}, ${g.value.sy.toFixed(4)})`,
              opacity: Number((g.alpha * 0.36 * gate).toFixed(3)),
              pointerEvents: 'none',
            }}
          >
            {children}
          </div>
        ))}
        <div
          style={{
            position: 'relative',
            transformOrigin: '50% 100%',
            transform: `translateY(${(-cur.height).toFixed(2)}px) scale(${cur.sx.toFixed(4)},${cur.sy.toFixed(4)})`,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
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
        <clipPath id={`cel-shade-${id}`}>
          <path d={d} />
        </clipPath>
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

export const CelAnticipationSlide: React.FC<
  MotionFrames & {
    dx?: number;
    dy?: number;
    pullback?: number;
    children: React.ReactNode;
  }
> = ({dx = 240, dy = 0, pullback = 0.16, startFrame, endFrame, children}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame) return null;

  const evalSlide = (fEval: number) => {
    const p = seg(fEval, startFrame, endFrame);
    const dist = anticipateOvershoot(fEval, startFrame, endFrame, {
      pullback,
      anticipateRatio: slideRelease,
      springCfg: SPRING.bouncy,
      fps,
    });
    const idleSway = p >= 1 ? 3 * Math.sin(stepFrame(fEval, 12, fps) * 0.5) : 0;
    return {x: dx * dist, y: dy * dist + idleSway};
  };

  const cur = evalSlide(frame);
  const prev = evalSlide(frame - 1);
  const vx = cur.x - prev.x;
  const vy = cur.y - prev.y;
  const speed = Math.hypot(vx, vy);
  const gate = velocityGate(speed, 7, 26);
  const vs = velocityStretch(vx, vy, {gain: 0.014, maxStretch: 1.32, threshold: 5});
  const ghosts = gate > 0.05 ? followChain(frame, evalSlide, 3, 1.3).slice(1) : [];

  return (
    <div style={{position: 'relative'}}>
      {ghosts.map((g) => (
        <div
          key={g.index}
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            transform: `translate(${g.value.x.toFixed(2)}px,${g.value.y.toFixed(2)}px)`,
            opacity: Number((g.alpha * 0.34 * gate).toFixed(3)),
            pointerEvents: 'none',
          }}
        >
          {children}
        </div>
      ))}
      <div
        style={{
          transformOrigin: '50% 50%',
          transform: `translate(${cur.x.toFixed(2)}px,${cur.y.toFixed(2)}px) scale(${vs.sx.toFixed(4)},${vs.sy.toFixed(4)})`,
        }}
      >
        {children}
      </div>
    </div>
  );
};

const ScaleDiveLayer: React.FC<
  MotionFrames & {
    cx: number;
    cy: number;
    scaleTo?: number;
    mode: 'dive-out' | 'emerge-in';
    worldWidth: number;
    worldHeight: number;
    children: React.ReactNode;
  }
> = ({startFrame, endFrame, cx, cy, scaleTo = 2.6, mode, worldWidth, worldHeight, children}) => {
  const {frame, fps = 30} = useFilm();
  const diving = mode === 'dive-out';
  if (diving ? frame > endFrame : frame < startFrame) return null;

  const p = clamp01(seg(frame, startFrame, endFrame));
  const scale = diving
    ? 1 + (scaleTo - 1) * easeInCubic(p)
    : 0.52 + 0.48 * springStep(Math.max(0, (frame - startFrame) / fps), SPRING.snappy);
  const opacity = diving ? 1 - easeInCubic(seg(p, 0.45, 1)) : Math.min(1, p * 2.2);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: worldWidth,
        height: worldHeight,
        transformOrigin: `${cx}px ${cy}px`,
        transform: Math.abs(scale - 1) > 0.002 ? `scale(${scale.toFixed(4)})` : undefined,
        opacity: Number(opacity.toFixed(3)),
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};

export const CelMacroZoom: React.FC<
  MotionFrames & {
    cx: number;
    cy: number;
    scaleTo?: number;
    worldWidth?: number;
    worldHeight?: number;
    macro: React.ReactNode;
    micro: React.ReactNode;
  }
> = ({startFrame, endFrame, cx, cy, scaleTo = 3.2, worldWidth, worldHeight, macro, micro}) => {
  const {width = 1920, height = 1080} = useFilm();
  const geometry = {cx, cy, worldWidth: worldWidth ?? width, worldHeight: worldHeight ?? height};
  const microStart = anchorFrame(startFrame, endFrame, 0.3);
  return (
    <>
      <ScaleDiveLayer {...geometry} startFrame={startFrame} endFrame={endFrame} mode="dive-out" scaleTo={scaleTo}>
        {macro}
      </ScaleDiveLayer>
      <ScaleDiveLayer {...geometry} startFrame={microStart} endFrame={endFrame} mode="emerge-in">
        {micro}
      </ScaleDiveLayer>
    </>
  );
};

type Point = readonly [number, number];

export const CelElasticMorph: React.FC<
  MotionFrames & {
    from: readonly Point[];
    to: readonly Point[];
    width: number;
    height: number;
    tone?: CelTone;
    seed?: number;
  }
> = ({from, to, width, height, tone, seed, startFrame, endFrame}) => {
  const {frame, fps = 30} = useFilm();
  if (from.length < 3 || from.length !== to.length) {
    throw new Error('CelElasticMorph requires matching silhouettes with at least three vertices');
  }

  const count = Math.max(24, from.length);
  const p = seg(frame, startFrame, endFrame);
  const morphBase =
    frame < startFrame
      ? 0
      : anticipateOvershoot(frame, startFrame, endFrame, {
          pullback: 0.1,
          anticipateRatio: 0.16,
          springCfg: SPRING.bouncy,
          fps,
        });
  const idleBreath = p >= 1 ? 0.045 * Math.sin(stepFrame(frame, 12, fps) * 0.48) : 0;
  const morph = morphBase + idleBreath;
  const ring = morphRing(from, to, morph, {count, arcRad: 0.14, clampT: false});
  const d = ringToSvgPath(ring, true);
  const shadow = `M${(width * 0.68).toFixed(1)} 0H${width}V${height}H${(width * 0.25).toFixed(1)}Q${(width * 0.85).toFixed(1)} ${(height * 0.65).toFixed(1)} ${(width * 0.68).toFixed(1)} 0Z`;

  const prevMorph =
    frame - 1 < startFrame
      ? 0
      : anticipateOvershoot(frame - 1, startFrame, endFrame, {
          pullback: 0.1,
          anticipateRatio: 0.16,
          springCfg: SPRING.bouncy,
          fps,
        });
  const ghostGate = velocityGate(Math.abs(morphBase - prevMorph) * 180, 3, 14);
  const ghostD =
    ghostGate > 0.05 && frame > startFrame
      ? ringToSvgPath(morphRing(from, to, morphBase - 0.18, {count, arcRad: 0.14, clampT: true}), true)
      : null;

  return (
    <div style={{position: 'relative', width, height}}>
      {ghostD && (
        <svg width={width} height={height} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path
            d={ghostD}
            fill="rgba(79, 134, 198, 0.10)"
            stroke={colors.pencilBlue}
            strokeWidth={3}
            strokeDasharray="10 6"
            opacity={Number((0.75 * ghostGate).toFixed(3))}
          />
        </svg>
      )}
      <CelBoilFrame d={d} shadowPath={shadow} width={width} height={height} tone={tone} seed={seed} />
    </div>
  );
};
