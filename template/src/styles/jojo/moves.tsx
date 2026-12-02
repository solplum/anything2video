import React from 'react';
import {Freeze} from 'remotion';
import {easeInOutCubic, mulberry32, seg, useFilm, type ManifestBuilder} from '../../core';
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
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  const upper = -8 + p * (w + slope + 16);
  const lower = upper - slope;

  return (
    <div style={{position: 'absolute', left: x, top: y, width: w, height: h, overflow: 'hidden'}}>
      {p < 1 && <div style={{position: 'absolute', inset: 0,
        clipPath: `polygon(${upper}px 0, 100% 0, 100% 100%, ${lower}px 100%)`}}>{first}</div>}
      {p > 0 && <div style={{position: 'absolute', inset: 0,
        clipPath: `polygon(0 0, ${upper}px 0, ${lower}px 100%, 0 100%)`}}>{second}</div>}
      {p > 0 && p < 1 && (
        <svg width={w} height={h} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <path d={`M${upper} 0L${lower} ${h}`} stroke={colors.ink} strokeWidth={12} fill="none" />
          <path d={`M${upper - 7} 0L${lower - 7} ${h}`} stroke={colors.light} strokeWidth={2} fill="none" />
        </svg>
      )}
    </div>
  );
};

const rays = (() => {
  const rand = mulberry32(9145);
  return Array.from({length: 148}, (_, i) => ({
    angle: (i + 0.76 * rand()) * 2 * Math.PI / 148,
    depth: 0.23 + 0.37 * rand(),
    base: 1.3 + 8 * rand() ** 1.7,
    light: rand() > 0.63,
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
  const pulse = 0.84 + 0.13 * Math.cos((frame - startFrame) * 0.37);

  return (
    <svg width={width} height={safeBottom} aria-hidden="true"
      style={{position: 'absolute', inset: 0, opacity: Math.min(1, strength), pointerEvents: 'none'}}>
      {rays.map(({angle, depth, base, light}, i) => {
        const inner = radial * depth * pulse * (1 + 0.07 * Math.sin(frame * 0.61 + i));
        return (
          <path key={i} d={`M${inner} 0L${far} ${-(base * 2)}V${base}Z`}
            transform={`translate(${cx} ${cy}) rotate(${angle * 180 / Math.PI})`}
            fill={light ? colors.light : colors.ink} opacity={light ? 0.73 : 0.91} />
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
  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden',
      filter: frozen ? 'invert(1) hue-rotate(22deg) saturate(1.2) contrast(1.12)' : undefined,
    }}>
      <div style={{
        position: 'absolute', inset: 0,
        transformOrigin: `${focus[0] * 100}% ${focus[1] * 100}%`,
        transform: frozen ? `scale(${zoom})` : undefined,
      }}>
        <MangaFrame.Provider value={frozen ? startFrame : frame}>
          <Freeze frame={startFrame - 1} active={frozen}>{children}</Freeze>
        </MangaFrame.Provider>
      </div>
    </div>
  );
};
