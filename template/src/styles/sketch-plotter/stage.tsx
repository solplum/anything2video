import React from 'react';
import {staticFile} from 'remotion';
import {cameraCssTransform, fbm1, hashSeed, useFilm, usePreloadTexture, withHandheld, type CameraState} from '../../core';
import {PLOTTER_COLORS as colors} from './palette';

export const PlotterPaperStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}> = ({cam, worldWidth, worldHeight, children}) => {
  usePreloadTexture('textures/rice_paper.png');
  const {frame = 1, width = 1920, height = 1080} = useFilm();
  const w = worldWidth ?? width;
  const h = worldHeight ?? height;
  const baseCam = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const camera = cam ? withHandheld(baseCam, 'plotter-cam', frame, {amp: 4.8, rotDeg: 0.16, freq: 0.48}) : baseCam;
  const uid = React.useId().replace(/:/g, '');
  const gridId = `plotter-grid-${uid}`;

  const paperMottles = React.useMemo(() => {
    return Array.from({length: 18}, (_, i) => {
      const cx = (hashSeed('pmx', i) % 1000) / 1000 * w;
      const cy = (hashSeed('pmy', i) % 1000) / 1000 * h;
      const r = 420 + (hashSeed('pmr', i) % 460);
      const warm = i % 2 === 0;
      return {id: `plotter-mottle-${uid}-${i}`, cx, cy, r, warm};
    });
  }, [uid, w, h]);

  const sheenShift = fbm1('plotter-sheen', frame * 0.02) * 180;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: colors.paper}}>
      <svg
        width={w}
        height={h}
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          overflow: 'visible',
          transformOrigin: '0 0',
          transform: cameraCssTransform(camera, width, height),
        }}
      >
        <defs>
          <pattern id={gridId} width={100} height={100} patternUnits="userSpaceOnUse">
            <path
              d="M20 0v100 M40 0v100 M60 0v100 M80 0v100 M0 20h100 M0 40h100 M0 60h100 M0 80h100"
              fill="none"
              stroke="#bfd0e3"
              strokeWidth={1.0}
            />
            <path d="M100 0H0V100" fill="none" stroke="#8ea7c4" strokeWidth={1.85} />
            <path d="M-4 0H4 M0 -4V4" fill="none" stroke="#6d89ab" strokeWidth={1.4} />
          </pattern>
          {paperMottles.map((p) => (
            <radialGradient key={p.id} id={p.id} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={p.warm ? '#e5d9bd' : '#d2dfee'} stopOpacity={0.34} />
              <stop offset="100%" stopColor={colors.paper} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        <rect x={-1600} y={-1800} width={w + 3200} height={h + 3600} fill={colors.paper} />
        {paperMottles.map((p) => (
          <circle key={p.id} cx={p.cx} cy={p.cy} r={p.r} fill={`url(#${p.id})`} />
        ))}
        <rect x={-1600} y={-1800} width={w + 3200} height={h + 3600} fill={`url(#${gridId})`} />
        <rect
          x={-1600}
          y={-1800}
          width={w + 3200}
          height={h + 3600}
          fill="#ffffff"
          opacity={0.025 + 0.015 * Math.sin((frame + sheenShift) * 0.05)}
          pointerEvents="none"
        />
        {children}
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
          backgroundSize: '460px 460px',
          opacity: 0.28,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 44%, rgba(255,253,246,0.18) 0%, rgba(0,0,0,0) 62%, rgba(24, 34, 48, 0.22) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
