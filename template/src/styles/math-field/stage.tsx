import React from 'react';
import {cameraCssTransform, getLayoutSpec, useFilm, withHandheld, type CameraState} from '../../core';
import {MathFieldCanvas} from './background/MathFieldCanvas';
import {MATH_COLORS} from './palette';
import {TUNABLES} from './tunables';

export const MathFieldStage: React.FC<{
  cam?: CameraState;
  children: React.ReactNode;
}> = ({cam, children}) => {
  const {frame, width, height, subtitleMode, safeBottom} = useFilm();
  const portrait = height > width;
  const design = getLayoutSpec('16:9', subtitleMode);
  const stageW = portrait ? design.width : width;
  const stageH = portrait ? design.height : height;
  const scale = width / stageW;
  const camera = cam ? withHandheld(cam, 'math-cam', frame, TUNABLES.handheld)
    : {cx: stageW / 2, cy: stageH / 2, zoom: 1};
  const guideY = (portrait ? design.safeBottom : safeBottom) * 0.9;
  const ticks = Array.from({length: 41}, (_, i) => {
    const x = ((i + 4) / 48) * stageW;
    return `M${x} ${guideY}v${i % 5 === 0 ? 11 : 5}`;
  }).join(' ');

  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', backgroundColor: MATH_COLORS.void,
      backgroundImage: 'radial-gradient(ellipse at 47% 41%, #14213d 0%, #0b1124 46%, transparent 78%)',
    }}>
      <MathFieldCanvas camera={camera} stageWidth={stageW} stageHeight={stageH} />
      <div style={{
        position: 'absolute', width: stageW, height: stageH, transformOrigin: '0 0', isolation: 'isolate',
        top: portrait ? Math.round((safeBottom - stageH * scale) / 2) : 0,
        transform: `scale(${scale}) ${cameraCssTransform(camera, stageW, stageH)}`,
      }}>
        <svg width={stageW} height={stageH} aria-hidden="true" style={{position: 'absolute', overflow: 'visible'}}>
          <path d={`M${stageW / 12} ${guideY}H${stageW * 11 / 12} ${ticks}`}
            fill="none" stroke={MATH_COLORS.axis} strokeWidth={1.35} opacity={0.48} />
        </svg>
        {children}
      </div>
    </div>
  );
};
