import React from 'react';
import {LightFalloff, Vignette, cameraCssTransform, useFilm, type CameraState} from '../../core';
import {COLLAGE_COLORS} from './palette';

export const LayeredParallaxStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  farLayer?: React.ReactNode;
  nearLayer?: React.ReactNode;
  children: React.ReactNode;
}> = ({cam, worldWidth = 5800, worldHeight = 2200, farLayer, nearLayer, children}) => {
  const {width = 1920, height = 1080} = useFilm();
  const centerX = width / 2;
  const centerY = height / 2;
  // Camera moves smoothly at 30fps while internal collage elements step at 12fps
  const farCam: CameraState = {
    cx: centerX + (cam.cx - centerX) * 0.65,
    cy: centerY + (cam.cy - centerY) * 0.65,
    zoom: 1 + (cam.zoom - 1) * 0.65,
    rot: (cam.rot ?? 0) * 0.5,
  };
  const nearCam: CameraState = {
    cx: centerX + (cam.cx - centerX) * 1.15,
    cy: centerY + (cam.cy - centerY) * 1.15,
    zoom: 1 + (cam.zoom - 1) * 1.15,
    rot: cam.rot,
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: COLLAGE_COLORS.desk,
        overflow: 'hidden',
      }}
    >
      {/* Layer 1: Far desk & cutting-mat parallax layer */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: '0 0',
          transform: cameraCssTransform(farCam, width, height),
          pointerEvents: 'none',
        }}
      >
        <svg width={worldWidth} height={worldHeight} viewBox={`0 0 ${worldWidth} ${worldHeight}`} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <defs>
            <pattern id="collage-paper-grain" width="120" height="120" patternUnits="userSpaceOnUse">
              <rect width="120" height="120" fill="transparent" />
              <circle cx="18" cy="28" r="1.2" fill="#a89477" opacity="0.35" />
              <circle cx="72" cy="44" r="1.0" fill="#8b775c" opacity="0.28" />
              <circle cx="46" cy="94" r="1.3" fill="#a89477" opacity="0.32" />
              <path d="M 10 64 L 36 62 M 80 18 L 104 20" stroke="#b39e80" strokeWidth="1" opacity="0.36" />
            </pattern>
            <pattern id="cutting-mat-grid" width="240" height="240" patternUnits="userSpaceOnUse">
              <path d="M 240 0 L 0 0 0 240" fill="none" stroke="rgba(77, 67, 59, 0.09)" strokeWidth="1.5" />
            </pattern>
          </defs>
          <rect x={-600} y={-600} width={worldWidth + 1200} height={worldHeight + 1200} fill="url(#collage-paper-grain)" />
          <rect x={-600} y={-600} width={worldWidth + 1200} height={worldHeight + 1200} fill="url(#cutting-mat-grid)" />
        </svg>
        <div style={{position: 'absolute', left: 0, top: 0, width: worldWidth, height: worldHeight}}>{farLayer}</div>
      </div>

      {/* Layer 2: Mid primary collage table */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, width, height),
        }}
      >
        {children}
      </div>

      {/* Layer 3: Foreground shallow parallax accents */}
      {nearLayer ? (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: worldWidth,
            height: worldHeight,
            transformOrigin: '0 0',
            transform: cameraCssTransform(nearCam, width, height),
            pointerEvents: 'none',
          }}
        >
          {nearLayer}
        </div>
      ) : null}

      <LightFalloff x={280} y={140} radius={1120} opacity={0.1} warmth="255, 245, 224" />
      <Vignette strength={0.22} color="rgba(38, 31, 26, 1)" />
    </div>
  );
};
