import React from 'react';
import {Freeze} from 'remotion';
import {breathe, clamp01, EASE, mulberry32, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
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
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.72 * raw + 0.28 * EASE.standard(raw);
  const upper = -42 + p * (w + slope + 84);
  const lower = upper - slope;
  const enterShift = p < 1 ? (1 - p) * 28 : 0;

  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden'}}>
      {p < 1 && <div style={{position: 'absolute', inset: 0,
        clipPath: `polygon(${upper}px 0, 100% 0, 100% 100%, ${lower}px 100%)`}}>{first}</div>}
      {p > 0 && <div style={{position: 'absolute', inset: 0,
        transform: enterShift > 0.1 ? `translateX(${-enterShift.toFixed(1)}px)` : undefined,
        clipPath: `polygon(0 0, ${upper}px 0, ${lower}px 100%, 0 100%)`}}>{second}</div>}
      {p > 0 && p < 1 && (
        <svg width={w} height={h} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M${upper} 0L${lower} ${h}`} stroke={colors.ink} strokeWidth={18} fill="none" />
          <path d={`M${upper - 5} 0L${lower - 5} ${h}`} stroke={colors.accent} strokeWidth={6} fill="none" />
          <path d={`M${upper - 10} 0L${lower - 10} ${h}`} stroke={colors.light} strokeWidth={2.5} fill="none" />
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
}> = ({x, y, strength = 1, startFrame = 1, toFrame = Infinity}) => {
  const frame = useMangaFrame();
  const {width, safeBottom} = useFilm();
  const colors = useMangaPalette();
  if (frame < startFrame || frame > toFrame) return null;
  const cx = x ?? width / 2;
  const cy = y ?? safeBottom * 0.47;
  const radial = Math.min(width, safeBottom);
  const far = Math.hypot(width, safeBottom) + 12;
  const pulse = 0.78 + 0.22 * Math.cos((frame - startFrame) * 0.42);
  const shimmerRot = Math.sin((frame - startFrame) * 0.31) * 1.4;

  return (
    <svg width={width} height={safeBottom} aria-hidden="true"
      style={{position: 'absolute', inset: 0, opacity: Math.min(1, strength), pointerEvents: 'none'}}>
      {rays.map(({angle, depth, base, light}, i) => {
        const rayBreath = 1 + 0.24 * Math.sin(frame * 0.62 + i * 0.85);
        const inner = radial * depth * pulse * rayBreath;
        const flare = base * (1 + 0.22 * Math.cos(frame * 0.5 + i));
        return (
          <path key={i} d={`M${inner.toFixed(1)} 0L${far} ${(-(flare * 2.1)).toFixed(1)}V${flare.toFixed(1)}Z`}
            transform={`translate(${cx} ${cy}) rotate(${(angle * 180 / Math.PI + shimmerRot).toFixed(2)})`}
            fill={light ? colors.light : colors.ink} opacity={light ? 0.76 : 0.92} />
        );
      })}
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
  const frozen = frame >= startFrame && frame <= endFrame;
  const age = frame - startFrame;
  const resumeAge = frame - endFrame;
  const snapZoom = frozen
    ? springTo(frame, startFrame, 1.02, zoom, SPRING.snappy)
    : resumeAge > 0 && resumeAge < 12
      ? springTo(frame, endFrame, zoom, 1.0, SPRING.snappy)
      : 1;
  const shakeAmp = frozen ? (1 - clamp01(age / 7)) ** 2 : 0;
  const jx = shakeAmp * 16 * Math.cos(age * 2.7);
  const jy = shakeAmp * 11 * Math.sin(age * 3.1);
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
