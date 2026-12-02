import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';
import {GLASS_COLORS as C} from './palette';

export const GlassSpaceStage: React.FC<{
  cam?: CameraState & {depth?: number; pitch?: number};
  children: React.ReactNode;
  overlay?: React.ReactNode;
}> = ({cam, children, overlay}) => {
  const {width, height, safeBottom} = useFilm();
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const depthZoom = 1 / Math.max(0.45, 1 - (camera.depth ?? 0) / 1800);
  const effectiveCam = {...camera, zoom: camera.zoom * depthZoom};
  return (
    <div style={{position: 'absolute', inset: 0, background: C.studio, color: C.ink}}>
      <div style={{
        position: 'absolute', inset: 0, height: safeBottom, overflow: 'hidden',
        background: [
          'radial-gradient(ellipse at 20% 26%, #2d37665e, transparent 49%)',
          'radial-gradient(ellipse at 82% 70%, #13526758, transparent 48%)',
          'radial-gradient(ellipse at 53% 104%, #3337753d, transparent 48%)',
        ].join(', '),
      }}>
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(#95ccff12 1px, transparent 1px), linear-gradient(90deg, #95ccff12 1px, transparent 1px)',
          backgroundSize: '76px 76px',
        }} />
        <div style={{
          position: 'absolute', inset: 0, transformOrigin: '0 0',
          transform: cameraCssTransform(effectiveCam, width, height),
        }}>
          {children}
        </div>
        {overlay}
      </div>
    </div>
  );
};
