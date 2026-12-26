import React from 'react';
import {Freeze} from 'remotion';
import {
  anticipateOvershoot,
  clamp01,
  hitstopWarp,
  mulberry32,
  seg,
  shutterSamples,
  SPRING,
  springTo,
  steppedImpactFrame,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {MangaFrame, useMangaFrame, useMangaPalette} from './stage';

type MangaSound = 'speed_whoosh' | 'manga_slam' | 'freeze_sting' | 'menacing_rumble';
const gain = {speed_whoosh: 0.52, manga_slam: 0.68, freeze_sting: 0.52, menacing_rumble: 0.44};

export function emitJojoMoveEvent(manifest: ManifestBuilder, type: MangaSound, frame: number, pan = 0): void {
  manifest.event({type, frame, pan, gain: gain[type]});
}

export const DiagonalPanelTear: React.FC<{
  startFrame: number;
  endFrame: number;
  first: React.ReactNode;
  second: React.ReactNode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}> = ({startFrame, endFrame, first, second, x = 0, y = 0, width, height}) => {
  const frame = useMangaFrame();
  const {width: screenWidth, safeBottom} = useFilm();
  const colors = useMangaPalette();
  const w = width ?? screenWidth;
  const h = height ?? safeBottom;
  const slope = Math.min(w * 0.32, h * 0.52);
  const span = endFrame - startFrame;
  const useHitstop = span >= 12;
  const warp = useHitstop ? hitstopWarp(frame, [{at: startFrame + Math.round(span * 0.62), holdFrames: 2}]) : null;
  const effFrame = warp ? warp.warpedFrame : frame;

  const evalProgress = (f: number) =>
    anticipateOvershoot(f, startFrame, useHitstop ? endFrame - 2 : endFrame, {
      pullback: 0.06,
      anticipateRatio: 0.2,
      springCfg: SPRING.stamp,
    });

  const p = evalProgress(effFrame);
  const clampP = clamp01(p);
  const upper = -42 + p * (w + slope + 84);
  const lower = upper - slope;
  const enterShift = clampP < 1 ? (1 - clampP) * 34 : 0;
  const recoilJitter = warp?.inHitstop ? (warp.hitAge % 2 === 0 ? 7 : -7) : 0;
  const prevP = evalProgress(effFrame - 1);
  const speed = Math.abs(p - prevP) * (w + slope);
  const bladeSmears =
    p > 0 && p < 1 && speed > 14 ? shutterSamples(effFrame, {shutterAngle: 210, samples: 5}) : [];

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        overflow: 'hidden',
        transform: recoilJitter ? `translate(${recoilJitter}px, ${(-recoilJitter * 0.45).toFixed(1)}px)` : undefined,
      }}
    >
      {p < 1 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: `polygon(${upper.toFixed(1)}px 0, 200% 0, 200% 100%, ${lower.toFixed(1)}px 100%)`,
          }}
        >
          {first}
        </div>
      )}
      {p > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath:
              lower >= w
                ? undefined
                : `polygon(-100% 0, ${upper.toFixed(1)}px 0, ${lower.toFixed(1)}px 100%, -100% 100%)`,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: enterShift > 0.1 ? `translateX(${-enterShift.toFixed(1)}px)` : undefined,
              width: w + 48,
            }}
          >
            {second}
          </div>
        </div>
      )}
      {frame >= startFrame && p <= 0.04 && (
        <svg width={w} height={h} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M24 0 L8 ${h}`} stroke={colors.accent} strokeWidth={7} strokeDasharray="34 14" opacity={0.9} />
        </svg>
      )}
      {bladeSmears.slice(0, -1).map((s, idx) => {
        const sp = evalProgress(s.frame);
        const su = -42 + sp * (w + slope + 84);
        const sl = su - slope;
        return (
          <svg
            key={idx}
            width={w}
            height={h}
            aria-hidden="true"
            style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: s.weight * 0.68}}
          >
            <path d={`M${su.toFixed(1)} 0L${sl.toFixed(1)} ${h}`} stroke={colors.counter} strokeWidth={22} fill="none" />
          </svg>
        );
      })}
      {p > 0 && p < 1 && (
        <svg width={w} height={h} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M${upper.toFixed(1)} 0L${lower.toFixed(1)} ${h}`} stroke={colors.ink} strokeWidth={20} fill="none" />
          <path d={`M${(upper - 5).toFixed(1)} 0L${(lower - 5).toFixed(1)} ${h}`} stroke={colors.accent} strokeWidth={7} fill="none" />
          <path d={`M${(upper - 10).toFixed(1)} 0L${(lower - 10).toFixed(1)} ${h}`} stroke={colors.light} strokeWidth={2.5} fill="none" />
        </svg>
      )}
    </div>
  );
};

const rays = (() => {
  const rand = mulberry32(9145);
  return Array.from({length: 148}, (_, i) => ({
    angle: ((i + 0.76 * rand()) * 2 * Math.PI) / 148,
    depth: 0.34 + 0.34 * rand(),
    base: 1.2 + 6.5 * rand() ** 1.7,
    light: rand() > 0.65,
  }));
})();

export const SpeedlineBurst: React.FC<{
  x?: number;
  y?: number;
  strength?: number;
  startFrame?: number;
  toFrame?: number;
  impactFrames?: readonly number[];
}> = ({x, y, strength = 1, startFrame = 1, toFrame = Infinity, impactFrames}) => {
  const rawFrame = useMangaFrame();
  const {width, safeBottom} = useFilm();
  const colors = useMangaPalette();
  if (rawFrame < startFrame || rawFrame > toFrame) return null;

  const impacts = impactFrames ?? [startFrame];
  let frame = rawFrame;
  let burstGlow = 0;
  for (const imp of impacts) {
    if (rawFrame >= imp && rawFrame <= imp + 12) {
      frame = steppedImpactFrame(rawFrame, imp, {burstFrames: 12, burstFps: 12});
      burstGlow = Math.max(burstGlow, 1 - clamp01((rawFrame - imp) / 12));
    }
  }

  const cx = x ?? width / 2;
  const cy = y ?? safeBottom * 0.47;
  const radial = Math.min(width, safeBottom);
  const far = Math.hypot(width, safeBottom) + 12;
  const pulse = 0.78 + 0.22 * Math.cos((frame - startFrame) * 0.42) - 0.12 * burstGlow;
  const shimmerRot = Math.sin((frame - startFrame) * 0.31) * 1.4;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true"
      style={{position: 'absolute', inset: 0, opacity: Math.min(1, strength), pointerEvents: 'none'}}>
      {rays.map(({angle, depth, base, light}, i) => {
        const rayBreath = 1 + 0.24 * Math.sin(frame * 0.62 + i * 0.85);
        const inner = radial * depth * pulse * rayBreath;
        const flare = base * (1 + 0.22 * Math.cos(frame * 0.5 + i)) * (1 + 0.4 * burstGlow);
        return (
          <path key={i} d={`M${inner.toFixed(1)} 0L${far} ${(-(flare * 2.1)).toFixed(1)}V${flare.toFixed(1)}Z`}
            transform={`translate(${cx} ${cy}) rotate(${(angle * 180 / Math.PI + shimmerRot).toFixed(2)})`}
            fill={light ? colors.light : colors.ink} opacity={light ? 0.76 : 0.92} />
        );
      })}
      {burstGlow > 0.05 && (
        <circle
          cx={cx}
          cy={cy}
          r={110 + (1 - burstGlow) * radial * 0.55}
          fill="none"
          stroke={colors.accent}
          strokeWidth={9 * burstGlow}
          opacity={burstGlow * 0.8}
        />
      )}
    </svg>
  );
};

export const ColorInvertFreeze: React.FC<{
  startFrame: number;
  endFrame: number;
  zoom?: number;
  focus?: readonly [number, number];
  children: React.ReactNode;
}> = ({startFrame, endFrame, focus = [0.5, 0.45], zoom = 1.16, children}) => {
  const frame = useMangaFrame();
  const {width, safeBottom} = useFilm();
  const colors = useMangaPalette();
  const preAnt = frame >= startFrame - 2 && frame < startFrame;
  const flashOn = frame >= startFrame && frame < startFrame + 2;
  const frozen = frame >= startFrame && frame <= endFrame;
  const age = frame - startFrame;
  const resumeAge = frame - endFrame;
  const snapZoom = preAnt
    ? 0.97
    : frozen
      ? springTo(frame, startFrame, 1.02, zoom, SPRING.snappy)
      : resumeAge > 0 && resumeAge < 12
        ? springTo(frame, endFrame, zoom, 1.0, SPRING.snappy)
        : 1;
  const shakeAmp = frozen ? (1 - clamp01(age / 7)) ** 2 : 0;
  const jx = shakeAmp * 18 * Math.cos(age * 2.7);
  const jy = shakeAmp * 12 * Math.sin(age * 3.1);
  const echoDecay = frozen ? Math.max(0, 1 - clamp01(age / 9)) : 0;

  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden',
      filter: frozen ? 'invert(1) hue-rotate(22deg) saturate(1.25) contrast(1.16)' : undefined,
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`,
        transform: snapZoom !== 1 || shakeAmp > 0
          ? `translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px) scale(${snapZoom.toFixed(4)})`
          : undefined,
      }}>
        <MangaFrame.Provider value={frozen ? startFrame : frame}>
          <Freeze frame={startFrame - 1} active={frozen}>{children}</Freeze>
        </MangaFrame.Provider>
      </div>
      {frozen && echoDecay > 0.06 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`,
            transform: `translate(${(jx + 16 * echoDecay).toFixed(1)}px, ${(jy - 10 * echoDecay).toFixed(1)}px) scale(${(snapZoom * 1.015).toFixed(4)})`,
            opacity: 0.42 * echoDecay,
            mixBlendMode: 'screen',
            filter: 'hue-rotate(140deg) saturate(1.8)',
            pointerEvents: 'none',
          }}
        >
          <MangaFrame.Provider value={startFrame}>
            <Freeze frame={startFrame - 1} active>{children}</Freeze>
          </MangaFrame.Provider>
        </div>
      )}
      {flashOn && (
        <svg viewBox={`0 0 ${width} ${safeBottom}`} aria-hidden="true" style={{position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none'}}>
          <polygon points={`0,0 ${width * 0.62},0 ${width * 0.38},${safeBottom} 0,${safeBottom}`} fill={colors.ink} opacity={0.85} />
          <polygon points={`${width * 0.62},0 ${width},0 ${width},${safeBottom} ${width * 0.38},${safeBottom}`} fill={colors.accent} opacity={0.8} />
          <polygon points={`${width * 0.54},0 ${width * 0.64},0 ${width * 0.42},${safeBottom} ${width * 0.32},${safeBottom}`} fill={colors.light} />
        </svg>
      )}
      {frozen && (
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          boxShadow: `inset 0 0 0 ${Math.round(12 + 10 * Math.sin(age * 1.1))}px #ffffff`,
          opacity: 0.72,
        }} />
      )}
    </div>
  );
};
