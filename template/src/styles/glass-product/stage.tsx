import React from 'react';
import {cameraCssTransform, fbm1, useFilm, withHandheld, type CameraState} from '../../core';
import {OpticalStudio} from './optics/OpticalStudio';
import {GLASS_COLORS as C} from './palette';

export const GlassSpaceStage: React.FC<{
  cam?: CameraState & {depth?: number; pitch?: number};
  stageSize?: {width: number; height: number; safeBottom?: number};
  children: React.ReactNode;
  overlay?: React.ReactNode;
}> = ({cam, stageSize, children, overlay}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const stageW = stageSize?.width ?? width;
  const stageH = stageSize?.height ?? height;
  const stageSafeBottom = stageSize?.safeBottom ?? safeBottom;
  const baseCam = cam ?? {cx: stageW / 2, cy: stageH / 2, zoom: 1};
  const liveCam = withHandheld(baseCam, 'glass-stage', frame, {amp: 3.2, rotDeg: 0.12, freq: 0.35});
  const depthZoom = 1 / Math.max(0.45, 1 - (baseCam.depth ?? 0) / 1800);
  const effectiveCam = {...liveCam, zoom: liveCam.zoom * depthZoom};

  // Multi-layer depth parallax offsets derived from camera displacement + organic fbm drift
  const dx = liveCam.cx - stageW / 2;
  const dy = liveCam.cy - stageH / 2;
  const driftX = fbm1('glass-dx', frame * 0.018) * 34;
  const driftY = fbm1('glass-dy', frame * 0.015) * 22;
  // A width-fitted design stage is centered in the film's safe area by the demo.
  // Keep the background in native film pixels, including the space above/below that stage.
  const scale = width / stageW;
  const offset = stageSize ? Math.round((safeBottom - stageSafeBottom * scale) / 2) : 0;

  return (
    <div style={{position: 'absolute', inset: 0, isolation: 'isolate', background: C.studio, color: C.ink}}>
      <OpticalStudio
        width={width} height={height} safeBottom={safeBottom} scale={scale} top={-offset / scale}
        frame={frame} dx={dx * scale} dy={dy * scale} driftX={driftX} driftY={driftY} depthZoom={depthZoom}
      />
      <div style={{position: 'absolute', inset: 0, height: stageSafeBottom, overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transformOrigin: '0 0',
            transform: cameraCssTransform(effectiveCam, stageW, stageH),
          }}
        >
          {children}
        </div>
        {overlay}
      </div>
    </div>
  );
};
