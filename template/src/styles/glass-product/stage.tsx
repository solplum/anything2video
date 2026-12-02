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
  const perspective = Math.max(width, height) * 1.45;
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
          position: 'absolute', left: '-40%', right: '-40%', top: '36%', height: '115%',
          transformOrigin: '50% 0', transform: 'perspective(760px) rotateX(58deg)',
          backgroundImage: 'linear-gradient(#95ccff19 1px, transparent 1px), linear-gradient(90deg, #95ccff19 1px, transparent 1px)',
          backgroundSize: '76px 76px', maskImage: 'radial-gradient(ellipse at 50% 38%, #000 5%, transparent 68%)',
        }} />
        <div style={{
          position: 'absolute', inset: 0, transformOrigin: '0 0',
          transform: cameraCssTransform(camera, width, height),
        }}>
          <div style={{
            position: 'absolute', width, height, left: camera.cx - width / 2, top: camera.cy - height / 2,
            perspective, transformStyle: 'preserve-3d', pointerEvents: 'none',
          }}>
            <div style={{
              position: 'absolute', inset: 0, transformStyle: 'preserve-3d',
              transform: `translateZ(${camera.depth ?? 0}px) rotateX(${camera.pitch ?? 0}deg)`,
            }}>
              <div style={{
                position: 'absolute', width, height,
                left: width / 2 - camera.cx, top: height / 2 - camera.cy, transformStyle: 'preserve-3d',
              }}>
                {children}
              </div>
            </div>
          </div>
        </div>
        {overlay}
      </div>
    </div>
  );
};
