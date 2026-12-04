import React from 'react';
import {LightFalloff, Vignette, cameraCssTransform, hashSeed, useFilm, type CameraState} from '../../core';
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
  const uid = React.useId().replace(/:/g, '');
  const gridId = `cutting-mat-grid-${uid}`;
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

  // Seeded non-repeating kraft-desk mottles & organic paper fibers (replaces tiled pattern dots)
  const mottles = Array.from({length: 20}, (_, i) => ({
    id: `desk-mottle-${uid}-${i}`,
    cx: (hashSeed('dmx', i) % 1000) / 1000 * worldWidth,
    cy: (hashSeed('dmy', i) % 1000) / 1000 * worldHeight,
    r: 420 + (hashSeed('dmr', i) % 480),
    warm: i % 2 === 0,
  }));
  const fibers = Array.from({length: 68}, (_, i) => {
    const x = (hashSeed('dfx', i) % 1000) / 1000 * worldWidth;
    const y = (hashSeed('dfy', i) % 1000) / 1000 * worldHeight;
    const len = 180 + (hashSeed('dfl', i) % 240);
    const arc = (hashSeed('dfa', i) % 40) - 20;
    return `M${x.toFixed(0)} ${y.toFixed(0)} Q${(x + len * 0.5).toFixed(0)} ${(y + arc).toFixed(0)} ${(x + len).toFixed(0)} ${(y + arc * 0.35).toFixed(0)}`;
  });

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
            {mottles.map((m) => (
              <radialGradient key={m.id} id={m.id} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={m.warm ? '#c2ab86' : '#f2e8d4'} stopOpacity={0.46} />
                <stop offset="100%" stopColor={COLLAGE_COLORS.desk} stopOpacity={0} />
              </radialGradient>
            ))}
            <pattern id={gridId} width="240" height="240" patternUnits="userSpaceOnUse">
              <path d="M 240 0 L 0 0 0 240" fill="none" stroke="rgba(77, 67, 59, 0.16)" strokeWidth="1.9" />
            </pattern>
          </defs>
          {mottles.map((m) => (
            <circle key={m.id} cx={m.cx} cy={m.cy} r={m.r} fill={`url(#${m.id})`} />
          ))}
          <g fill="none" stroke="#9e8767" strokeWidth={1.6} opacity={0.44}>
            {fibers.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>
          <rect x={-600} y={-600} width={worldWidth + 1200} height={worldHeight + 1200} fill={`url(#${gridId})`} />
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
