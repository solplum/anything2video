import React from 'react';
import {staticFile} from 'remotion';
import {cameraCssTransform, useFilm, usePreloadTexture, type CameraState} from '../../core';
import {CEL_COLORS as colors} from './palette';

export const CelStage: React.FC<{
  cam?: CameraState;
  worldWidth?: number;
  worldHeight?: number;
  stageSize?: {width: number; height: number};
  background?: string;
  children: React.ReactNode;
}> = ({cam, worldWidth, worldHeight, stageSize, background = colors.paper, children}) => {
  usePreloadTexture('textures/rice_paper.png');
  const {width = 1920, height = 1080} = useFilm();
  const stageW = stageSize?.width ?? width;
  const stageH = stageSize?.height ?? height;
  const camera = cam ?? {cx: stageW / 2, cy: stageH / 2, zoom: 1};
  const ww = worldWidth ?? stageW;
  const wh = worldHeight ?? stageH;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background, isolation: 'isolate'}}>
      {/* Painted animation-table studio wash & horizon depth (preserve explicit custom background prop) */}
      {background === colors.paper && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(180deg, ${colors.backdropSky} 0%, ${colors.paper} 52%, ${colors.paperWarm} 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 44%, rgba(255,253,245,0.52) 0%, rgba(235,214,174,0.28) 72%, rgba(176,149,112,0.34) 100%)',
          pointerEvents: 'none',
        }}
      />
      {/* World stage */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: ww,
          height: wh,
          transformOrigin: '0 0',
          transform: cameraCssTransform(camera, stageW, stageH),
        }}
      >
        {/* Subtle 12-field animator light-table registration corners & horizon tint */}
        <svg width={ww} height={wh} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
          <rect x={0} y={732} width={ww} height={wh - 732} fill={colors.backdropGround} opacity={0.48} />
          <line x1={0} y1={732} x2={ww} y2={732} stroke="#c8b38a" strokeWidth={3} opacity={0.55} />
          {Array.from({length: Math.max(1, Math.round(ww / 2100))}, (_, zi) => {
            const zx = 960 + zi * 2100;
            return (
              <g key={zi} stroke={colors.ink} strokeWidth={2} opacity={0.14} fill="none">
                <polyline points={`${zx - 890},125 ${zx - 890},88 ${zx - 853},88`} />
                <polyline points={`${zx + 853},88 ${zx + 890},88 ${zx + 890},125`} />
                <polyline points={`${zx - 890},838 ${zx - 890},875 ${zx - 853},875`} />
                <polyline points={`${zx + 853},875 ${zx + 890},875 ${zx + 890},838`} />
              </g>
            );
          })}
        </svg>
        {children}
      </div>
      {/* Tactile animation paper tooth */}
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
    </div>
  );
};
