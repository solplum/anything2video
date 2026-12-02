import React from 'react';
import {cameraCssTransform, FONT_MONO, hashSeed, useFilm, type CameraState} from '../../core';
import {DOSSIER_COLORS as C} from './palette';

const corkFlecks = Array.from({length: 220}, (_, i) => ({
  x: hashSeed(i, 'x') % 280,
  y: hashSeed(i, 'y') % 192,
  rx: 0.6 + (hashSeed(i, 'size') % 28) / 10,
  angle: hashSeed(i, 'angle') % 180,
}));

export const DossierCorkStage: React.FC<{
  cam?: CameraState;
  timecodeOffsetFrames?: number;
  children: React.ReactNode;
}> = ({cam, timecodeOffsetFrames = 0, children}) => {
  const {width, height, safeBottom, fps, frame} = useFilm();
  const cork = React.useId();
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const ticks = Math.max(0, frame - 1 + Math.round(timecodeOffsetFrames));
  const seconds = Math.floor(ticks / fps);
  const clock = [Math.floor(seconds / 60), seconds % 60, ticks % fps]
    .map((part) => String(part).padStart(2, '0')).join(':');

  return (
    <div style={{position: 'absolute', inset: 0, background: C.desk}}>
      <div style={{position: 'absolute', inset: 0, height: safeBottom, overflow: 'hidden'}}>
        <div style={{
          position: 'absolute', inset: 0, transformOrigin: '0 0',
          transform: cameraCssTransform(camera, width, height),
        }}>
          <svg aria-hidden="true" width={width} height={height}
            style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            <defs>
              <pattern id={cork} width={280} height={192} patternUnits="userSpaceOnUse">
                <rect width={280} height={192} fill={C.desk} />
                {corkFlecks.map(({x, y, rx, angle}, i) => (
                  <ellipse key={i} cx={x} cy={y} rx={rx} ry={rx * 0.48}
                    transform={`rotate(${angle} ${x} ${y})`}
                    fill={i % 3 === 0 ? '#16100d' : '#b28862'} opacity={i % 3 === 0 ? 0.55 : 0.16} />
                ))}
              </pattern>
            </defs>
            <rect x={-width * 2} y={-height * 2} width={width * 5} height={height * 5} fill={`url(#${cork})`} />
          </svg>
          {children}
        </div>
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 42% 32%, rgba(252,209,151,0.08), transparent 58%, rgba(16,10,8,0.60))',
        }} />
        <div style={{
          position: 'absolute', top: 32, right: 48, display: 'flex', gap: 16, alignItems: 'center',
          padding: '7px 13px', background: '#231d18e8', color: C.sheet, font: `40px ${FONT_MONO}`,
          border: '1px solid #927557',
        }}>
          <span aria-hidden="true" style={{
            width: 12, height: 12, borderRadius: '50%', background: C.thread,
            opacity: seconds % 2 === 0 ? 1 : 0.42,
          }} />
          REC {clock}
        </div>
      </div>
    </div>
  );
};
