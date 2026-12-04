import React from 'react';
import {cameraCssTransform, FONT_MONO, useFilm, type CameraState} from '../../../core';
import {DOSSIER_COLORS as C} from './palette';

export const DossierCorkStage: React.FC<{
  cam?: CameraState;
  timecodeOffsetFrames?: number;
  children: React.ReactNode;
}> = ({cam, timecodeOffsetFrames = 0, children}) => {
  const {width, height, safeBottom, fps, frame} = useFilm();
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
          <div aria-hidden="true" style={{
            position: 'absolute', left: -width * 2, top: -height * 2, width: width * 5, height: height * 5,
            backgroundColor: C.desk,
            backgroundImage: [
              'radial-gradient(circle at 24px 18px, rgba(178,136,98,0.18) 1.5px, transparent 2px)',
              'radial-gradient(circle at 96px 64px, rgba(22,16,13,0.45) 2px, transparent 2.5px)',
              'radial-gradient(circle at 168px 132px, rgba(178,136,98,0.14) 1.8px, transparent 2.2px)',
              'radial-gradient(circle at 228px 44px, rgba(22,16,13,0.38) 1.6px, transparent 2.2px)',
            ].join(', '),
            backgroundSize: '280px 192px',
          }} />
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
