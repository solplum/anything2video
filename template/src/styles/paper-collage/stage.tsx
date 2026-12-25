import React from 'react';
import {staticFile} from 'remotion';
import {LightFalloff, Vignette, cameraCssTransform, hashSeed, useFilm, usePreloadTexture, type CameraState} from '../../core';
import {COLLAGE_COLORS} from './palette';

function scrapPoly(cx: number, cy: number, w: number, h: number, seed: number): string {
  const pts: string[] = [];
  const steps = 6;
  for (let i = 0; i <= steps; i++) {
    const j = (hashSeed(seed, 't', i) % 10) - 5;
    pts.push(`${(cx - w / 2 + (w * i) / steps).toFixed(1)},${(cy - h / 2 + j).toFixed(1)}`);
  }
  for (let i = 1; i <= 4; i++) {
    const j = (hashSeed(seed, 'r', i) % 10) - 5;
    pts.push(`${(cx + w / 2 + j).toFixed(1)},${(cy - h / 2 + (h * i) / 4).toFixed(1)}`);
  }
  for (let i = steps - 1; i >= 0; i--) {
    const j = (hashSeed(seed, 'b', i) % 10) - 5;
    pts.push(`${(cx - w / 2 + (w * i) / steps).toFixed(1)},${(cy + h / 2 + j).toFixed(1)}`);
  }
  for (let i = 3; i >= 1; i--) {
    const j = (hashSeed(seed, 'l', i) % 10) - 5;
    pts.push(`${(cx - w / 2 + j).toFixed(1)},${(cy - h / 2 + (h * i) / 4).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const LayeredParallaxStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  farLayer?: React.ReactNode;
  nearLayer?: React.ReactNode;
  children: React.ReactNode;
}> = ({cam, worldWidth = 5800, worldHeight = 2200, farLayer, nearLayer, children}) => {
  usePreloadTexture('textures/newsprint.png');
  const {width = 1920, height = 1080} = useFilm();
  const uid = React.useId().replace(/:/g, '');
  const gridId = `cutting-mat-grid-${uid}`;
  const subGridId = `cutting-mat-subgrid-${uid}`;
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

  const mottles = Array.from({length: 22}, (_, i) => ({
    id: `desk-mottle-${uid}-${i}`,
    cx: (hashSeed('dmx', i) % 1000) / 1000 * worldWidth,
    cy: (hashSeed('dmy', i) % 1000) / 1000 * worldHeight,
    r: 420 + (hashSeed('dmr', i) % 480),
    warm: i % 2 === 0,
  }));
  const fibers = Array.from({length: 72}, (_, i) => {
    const x = (hashSeed('dfx', i) % 1000) / 1000 * worldWidth;
    const y = (hashSeed('dfy', i) % 1000) / 1000 * worldHeight;
    const len = 180 + (hashSeed('dfl', i) % 240);
    const arc = (hashSeed('dfa', i) % 40) - 20;
    return `M${x.toFixed(0)} ${y.toFixed(0)} Q${(x + len * 0.5).toFixed(0)} ${(y + arc).toFixed(0)} ${(x + len).toFixed(0)} ${(y + arc * 0.35).toFixed(0)}`;
  });
  const scraps = Array.from({length: 14}, (_, i) => {
    const sx = 240 + ((hashSeed('scx', i) % 1000) / 1000) * (worldWidth - 480);
    const sy = 90 + ((hashSeed('scy', i) % 1000) / 1000) * 760;
    const sw = 180 + (hashSeed('scw', i) % 220);
    const sh = 110 + (hashSeed('sch', i) % 140);
    const tone = i % 3 === 0 ? COLLAGE_COLORS.kraft : i % 3 === 1 ? COLLAGE_COLORS.newsprint : '#bcc5b4';
    return {
      poly: scrapPoly(sx, sy, sw, sh, 800 + i),
      tone,
      cx: sx,
      cy: sy,
      rot: ((hashSeed('scr', i) % 24) - 12),
    };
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
                <stop offset="0%" stopColor={m.warm ? '#baa079' : '#f1e7d2'} stopOpacity={0.5} />
                <stop offset="100%" stopColor={COLLAGE_COLORS.desk} stopOpacity={0} />
              </radialGradient>
            ))}
            <pattern id={subGridId} width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="rgba(77, 67, 59, 0.08)" strokeWidth="1" />
            </pattern>
            <pattern id={gridId} width="240" height="240" patternUnits="userSpaceOnUse">
              <path d="M 240 0 L 0 0 0 240" fill="none" stroke="rgba(77, 67, 59, 0.2)" strokeWidth="2.1" />
              <line x1={0} y1={240} x2={240} y2={0} stroke="rgba(77, 67, 59, 0.07)" strokeWidth="1.2" strokeDasharray="8 10" />
            </pattern>
          </defs>
          {mottles.map((m) => (
            <circle key={m.id} cx={m.cx} cy={m.cy} r={m.r} fill={`url(#${m.id})`} />
          ))}
          <g fill="none" stroke="#9b8362" strokeWidth={1.6} opacity={0.42}>
            {fibers.map((d, idx) => (
              <path key={idx} d={d} />
            ))}
          </g>
          <rect x={-1600} y={-1800} width={worldWidth + 3200} height={worldHeight + 3600} fill={`url(#${subGridId})`} />
          <rect x={-1600} y={-1800} width={worldWidth + 3200} height={worldHeight + 3600} fill={`url(#${gridId})`} />
          {/* Background torn kraft & archival scraps grounding the craft desk */}
          {scraps.map((s, idx) => (
            <g key={idx} transform={`rotate(${s.rot} ${s.cx.toFixed(0)} ${s.cy.toFixed(0)})`} opacity={0.54}>
              <polygon points={s.poly} fill={COLLAGE_COLORS.espresso} opacity={0.14} transform="translate(5, 7)" />
              <polygon points={s.poly} fill={s.tone} />
            </g>
          ))}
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

      {/* Physical archival paper grain, warm overhead studio lamp & edge vignette */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '460px 460px',
          opacity: 0.34,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <LightFalloff x={360} y={140} radius={1320} opacity={0.16} warmth="255, 245, 224" />
      <Vignette strength={0.3} color="rgba(30, 22, 16, 1)" />
    </div>
  );
};
