import React from 'react';
import {cameraCssTransform, fbm1, hashSeed, useFilm, withHandheld, type CameraState} from '../../core';
import {PLOTTER_COLORS as colors} from './palette';

export const PlotterPaperStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}> = ({cam, worldWidth, worldHeight, children}) => {
  const {frame = 1, width = 1920, height = 1080} = useFilm();
  const w = worldWidth ?? width;
  const h = worldHeight ?? height;
  const baseCam = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const camera = cam ? withHandheld(baseCam, 'plotter-cam', frame, {amp: 4.8, rotDeg: 0.16, freq: 0.48}) : baseCam;
  const uid = React.useId().replace(/:/g, '');
  const gridId = `plotter-grid-${uid}`;

  // Seeded non-repeating large-scale drafting vellum paper tonal washes + organic grain hairlines + large drafting curves
  const paperMottles = React.useMemo(() => {
    const patches = Array.from({length: 22}, (_, i) => {
      const cx = (hashSeed('pmx', i) % 1000) / 1000 * w;
      const cy = (hashSeed('pmy', i) % 1000) / 1000 * h;
      const r = 360 + (hashSeed('pmr', i) % 440);
      const warm = i % 2 === 0;
      return {id: `plotter-mottle-${uid}-${i}`, cx, cy, r, warm};
    });
    const fibers = Array.from({length: 96}, (_, i) => {
      const x = (hashSeed('pfbx', i) % 1000) / 1000 * w;
      const y = (hashSeed('pfby', i) % 1000) / 1000 * h;
      const span = 180 + (hashSeed('pfbl', i) % 240);
      const bend = ((hashSeed('pfbb', i) % 36) - 18);
      return {d: `M${x.toFixed(0)} ${y.toFixed(0)} Q${(x + span * 0.5).toFixed(0)} ${(y + bend).toFixed(0)} ${(x + span).toFixed(0)} ${(y + bend * 0.4).toFixed(0)}`};
    });
    return {patches, fibers};
  }, [uid, w, h]);

  const sheenShift = fbm1('plotter-sheen', frame * 0.02) * 180;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: colors.grid}}>
      <svg width={w} height={h} style={{
        position: 'absolute', left: 0, top: 0, overflow: 'visible',
        transformOrigin: '0 0', transform: cameraCssTransform(camera, width, height),
      }}>
        <defs>
          <pattern id={gridId} width={100} height={100} patternUnits="userSpaceOnUse">
            <path d="M20 0v100 M40 0v100 M60 0v100 M80 0v100 M0 20h100 M0 40h100 M0 60h100 M0 80h100"
              fill="none" stroke="#c3d2e4" strokeWidth={1.05} />
            <path d="M100 0H0V100" fill="none" stroke="#96aec8" strokeWidth={1.9} />
          </pattern>
          {paperMottles.patches.map((p) => (
            <radialGradient key={p.id} id={p.id} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={p.warm ? '#dfd3b8' : '#c6d6e8'} stopOpacity={0.44} />
              <stop offset="100%" stopColor={colors.paper} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        <rect width={w} height={h} fill={colors.paper} />
        {paperMottles.patches.map((p) => (
          <circle key={p.id} cx={p.cx} cy={p.cy} r={p.r} fill={`url(#${p.id})`} />
        ))}
        <rect width={w} height={h} fill={`url(#${gridId})`} />
        <g fill="none" stroke="#a6977d" strokeWidth={1.4} opacity={0.46}>
          {paperMottles.fibers.map((f, idx) => (
            <path key={idx} d={f.d} />
          ))}
        </g>
        <rect
          x={-200}
          y={-200}
          width={w + 400}
          height={h + 400}
          fill="#ffffff"
          opacity={0.03 + 0.015 * Math.sin((frame + sheenShift) * 0.05)}
          pointerEvents="none"
        />
        {children}
      </svg>
    </div>
  );
};
