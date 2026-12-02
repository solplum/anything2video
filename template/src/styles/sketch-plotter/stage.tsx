import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';
import {PLOTTER_COLORS as colors} from './palette';

export const PlotterPaperStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}> = ({cam, worldWidth, worldHeight, children}) => {
  const {width = 1920, height = 1080} = useFilm();
  const w = worldWidth ?? width;
  const h = worldHeight ?? height;
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const gridId = `plotter-grid-${React.useId()}`;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: colors.grid}}>
      <svg width={w} height={h} style={{
        position: 'absolute', left: 0, top: 0, overflow: 'visible',
        transformOrigin: '0 0', transform: cameraCssTransform(camera, width, height),
      }}>
        <defs>
          <pattern id={gridId} width={100} height={100} patternUnits="userSpaceOnUse">
            <path d="M20 0v100 M40 0v100 M60 0v100 M80 0v100 M0 20h100 M0 40h100 M0 60h100 M0 80h100"
              fill="none" stroke={colors.grid} strokeWidth={0.75} />
            <path d="M100 0H0V100" fill="none" stroke={colors.index} strokeWidth={1.5} />
          </pattern>
        </defs>
        <rect width={w} height={h} fill={colors.paper} />
        <rect width={w} height={h} fill={`url(#${gridId})`} />
        {children}
      </svg>
    </div>
  );
};
