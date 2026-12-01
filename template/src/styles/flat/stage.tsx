import React from 'react';
import {cameraCssTransform, type CameraState} from '../../core';
import {FLAT_COLORS} from './palette';

export const FlatScrollStage: React.FC<{
  cam: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}> = ({cam, worldWidth = 7600, worldHeight = 1400, children}) => {
  // Subtle geometric parallax ribbons moving at 0.3x camera pan for crisp spatial continuity
  const pxOffset = -(cam.cx - 960) * 0.28;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundColor: FLAT_COLORS.ivory,
        overflow: 'hidden',
      }}
    >
      {/* Distant low-contrast geometric horizon bands */}
      <div
        style={{
          position: 'absolute',
          left: pxOffset - 400,
          top: 740,
          width: worldWidth + 1200,
          height: 360,
          backgroundColor: FLAT_COLORS.creamAlt,
          opacity: 0.55,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: pxOffset * 0.55,
          top: 86,
          width: 420,
          height: 16,
          backgroundColor: FLAT_COLORS.cobalt,
          opacity: 0.14,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: '0 0',
          transform: cameraCssTransform(cam, 1920, 1080),
        }}
      >
        <svg
          width={worldWidth}
          height={worldHeight}
          viewBox={`0 0 ${worldWidth} ${worldHeight}`}
          style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
        >
          {/* Crisp horizontal world ground datum rule */}
          <line x1={0} y1={720} x2={worldWidth} y2={720} stroke={FLAT_COLORS.ink} strokeWidth={3} opacity={0.14} />
          {Array.from({length: Math.floor(worldWidth / 320)}).map((_, idx) => (
            <line
              key={idx}
              x1={idx * 320 + 160}
              y1={708}
              x2={idx * 320 + 160}
              y2={732}
              stroke={FLAT_COLORS.ink}
              strokeWidth={2}
              opacity={0.18}
            />
          ))}
        </svg>

        {children}
      </div>
    </div>
  );
};
