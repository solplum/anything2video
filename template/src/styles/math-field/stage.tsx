import React from 'react';
import {cameraCssTransform, useFilm, withHandheld, type CameraState} from '../../core';
import {MathFieldCanvas} from './background/MathFieldCanvas';
import {MATH_COLORS} from './palette';
import {TUNABLES} from './tunables';

export const MathFieldStage: React.FC<{
  cam?: CameraState;
  children: React.ReactNode;
}> = ({cam, children}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const camera = cam ? withHandheld(cam, 'math-cam', frame, TUNABLES.handheld)
    : {cx: width / 2, cy: height / 2, zoom: 1};
  const guideY = safeBottom * 0.9;
  const ticks = Array.from({length: 41}, (_, i) => {
    const x = ((i + 4) / 48) * width;
    return `M${x} ${guideY}v${i % 5 === 0 ? 11 : 5}`;
  }).join(' ');

  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden', isolation: 'isolate', backgroundColor: MATH_COLORS.void,
      backgroundImage: 'radial-gradient(ellipse at 47% 41%, #14213d 0%, #0b1124 46%, transparent 78%)',
    }}>
      <MathFieldCanvas camera={camera} stageWidth={width} stageHeight={height} />
      <div style={{
        position: 'absolute', width, height, transformOrigin: '0 0', isolation: 'isolate',
        top: 0,
        transform: cameraCssTransform(camera, width, height),
      }}>
        <svg width={width} height={height} aria-hidden="true" style={{position: 'absolute', overflow: 'visible'}}>
          <path d={`M${width / 12} ${guideY}H${width * 11 / 12} ${ticks}`}
            fill="none" stroke={MATH_COLORS.axis} strokeWidth={1.35} opacity={0.48} />
        </svg>
        {children}
      </div>
    </div>
  );
};
