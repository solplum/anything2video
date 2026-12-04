import React from 'react';
import {cameraCssTransform, useFilm, type CameraState} from '../../../core';
import {WOODCUT_COLORS as colors} from './palette';

interface WoodcutStageProps {
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}

export const WoodcutStage: React.FC<WoodcutStageProps> = ({cam, worldWidth, worldHeight, children}) => {
  const {width = 1920, height = 1080} = useFilm();
  const w = worldWidth ?? width;
  const h = worldHeight ?? height;
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const fiberId = `rag-fiber-${React.useId()}`;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: colors.desk}}>
      <svg width={w} height={h} style={{
        position: 'absolute', left: 0, top: 0, overflow: 'visible',
        transformOrigin: '0 0', transform: cameraCssTransform(camera, width, height),
      }}>
        <defs>
          <pattern id={fiberId} width={113} height={97} patternUnits="userSpaceOnUse" patternTransform="rotate(-7)">
            <path d="M9 15l13 -1 M52 8l7 1 M38 42l17 -2 M78 50l10 1 M12 73l16 2 M95 90l11 -1"
              fill="none" stroke="#aa8b68" strokeWidth={0.8} opacity={0.28} />
            <path d="M5 40l8 1 M67 30l15 -1 M52 82l14 -1 M99 66l8 2"
              fill="none" stroke="#fffdf4" strokeWidth={1.3} />
            <path d="M24 52h1 M67 11h1 M15 89h1 M99 24h1" stroke="#947553" strokeWidth={1.5} opacity={0.23} />
          </pattern>
        </defs>
        <rect width={w} height={h} fill={colors.paper} />
        <rect width={w} height={h} fill={`url(#${fiberId})`} />
        {children}
      </svg>
    </div>
  );
};
