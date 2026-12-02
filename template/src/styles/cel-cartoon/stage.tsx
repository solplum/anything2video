import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../core';
import {CEL_COLORS as colors} from './palette';

export const CelStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  background?: string;
  children: React.ReactNode;
}> = ({cam, worldWidth, worldHeight, background = colors.paper, children}) => {
  const {width = 1920, height = 1080} = useFilm();
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background}}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width: worldWidth ?? width, height: worldHeight ?? height,
        transformOrigin: '0 0', transform: cameraCssTransform(camera, width, height),
      }}>
        {children}
      </div>
    </div>
  );
};
