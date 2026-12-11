import React from 'react';
import {cameraCssTransform, fbm1, useFilm, withHandheld, type CameraState} from '../../core';
import {GLASS_COLORS as C} from './palette';

export const GlassSpaceStage: React.FC<{
  cam?: CameraState & {depth?: number; pitch?: number};
  stageSize?: {width: number; height: number; safeBottom?: number};
  children: React.ReactNode;
  overlay?: React.ReactNode;
}> = ({cam, stageSize, children, overlay}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const stageW = stageSize?.width ?? width;
  const stageH = stageSize?.height ?? height;
  const stageSafeBottom = stageSize?.safeBottom ?? safeBottom;
  const baseCam = cam ?? {cx: stageW / 2, cy: stageH / 2, zoom: 1};
  const liveCam = withHandheld(baseCam, 'glass-stage', frame, {amp: 3.2, rotDeg: 0.12, freq: 0.35});
  const depthZoom = 1 / Math.max(0.45, 1 - (baseCam.depth ?? 0) / 1800);
  const effectiveCam = {...liveCam, zoom: liveCam.zoom * depthZoom};

  // Multi-layer depth parallax offsets derived from camera displacement + organic fbm drift
  const dx = liveCam.cx - stageW / 2;
  const dy = liveCam.cy - stageH / 2;
  const driftX = fbm1('glass-dx', frame * 0.018) * 34;
  const driftY = fbm1('glass-dy', frame * 0.015) * 22;
  const gridX = (-dx * 0.32 + driftX * 0.35).toFixed(1);
  const gridY = (-dy * 0.32 + driftY * 0.35).toFixed(1);
  const glowShiftX = (-dx * 0.14 + driftX).toFixed(1);
  const glowShiftY = (-dy * 0.14 + driftY).toFixed(1);
  const sheenPhase = ((frame * 0.55) % 140) - 20;

  return (
    <div style={{position: 'absolute', inset: 0, background: C.studio, color: C.ink}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          height: stageSafeBottom,
          overflow: 'hidden',
          background: [
            `radial-gradient(ellipse at ${(22 + Number(glowShiftX) * 0.06).toFixed(1)}% ${(24 + Number(glowShiftY) * 0.05).toFixed(1)}%, rgba(56, 78, 148, 0.44), transparent 50%)`,
            `radial-gradient(ellipse at ${(80 - Number(glowShiftX) * 0.05).toFixed(1)}% ${(72 - Number(glowShiftY) * 0.05).toFixed(1)}%, rgba(22, 108, 134, 0.38), transparent 48%)`,
            'radial-gradient(ellipse at 52% 105%, rgba(62, 66, 152, 0.28), transparent 48%)',
          ].join(', '),
        }}
      >
        {/* Mid-far perspective reference grid moving at 0.32x parallax */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -96,
            transform: `translate(${gridX}px, ${gridY}px) scale(${(1 + (depthZoom - 1) * 0.35).toFixed(4)})`,
            backgroundImage:
              'linear-gradient(rgba(149, 204, 255, 0.09) 1px, transparent 1px), linear-gradient(90deg, rgba(149, 204, 255, 0.09) 1px, transparent 1px)',
            backgroundSize: '84px 84px',
            maskImage: 'radial-gradient(ellipse 84% 78% at 50% 48%, #000 35%, transparent 95%)',
            WebkitMaskImage: 'radial-gradient(ellipse 84% 78% at 50% 48%, #000 35%, transparent 95%)',
          }}
        />
        {/* Subtle swept studio caustic light ribbon across dark backdrop */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(112deg, transparent ${sheenPhase - 16}%, rgba(76, 228, 246, 0.045) ${sheenPhase}%, transparent ${sheenPhase + 18}%)`,
            pointerEvents: 'none',
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '0 0',
            transform: cameraCssTransform(effectiveCam, stageW, stageH),
          }}
        >
          {children}
        </div>
        {overlay}
      </div>
    </div>
  );
};
