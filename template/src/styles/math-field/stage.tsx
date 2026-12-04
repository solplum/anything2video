import React from 'react';
import {cameraCssTransform, mulberry32, useFilm, withHandheld, type CameraState} from '../../core';
import {MATH_COLORS} from './palette';

const stars = (() => {
  const rand = mulberry32(817);
  return Array.from({length: 132}, () => ({
    x: 2 * rand() - 0.5,
    y: 2 * rand() - 0.5,
    radius: 0.6 + 1.9 * rand() ** 3,
    intensity: 0.14 + 0.48 * rand(),
    phase: rand() * 2 * Math.PI,
  }));
})();

export const MathFieldStage: React.FC<{
  cam?: CameraState;
  children: React.ReactNode;
}> = ({cam, children}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const baseCam = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  const camera = cam ? withHandheld(baseCam, 'math-cam', frame, {amp: 2.8, rotDeg: 0.09, freq: 0.34}) : baseCam;
  const guideY = safeBottom * 0.9;
  const ticks = Array.from({length: 41}, (_, i) => {
    const x = ((i + 4) / 48) * width;
    return `M${x} ${guideY}v${i % 5 === 0 ? 11 : 5}`;
  }).join(' ');

  return (
    <div style={{
      position: 'absolute', inset: 0, overflow: 'hidden', backgroundColor: MATH_COLORS.void,
      backgroundImage: 'radial-gradient(ellipse at 47% 41%, #14213d 0%, #0b1124 46%, transparent 78%)',
    }}>
      <div style={{
        position: 'absolute', width, height, transformOrigin: '0 0',
        transform: cameraCssTransform(camera, width, height),
      }}>
        <svg width={width} height={height} aria-hidden="true" style={{position: 'absolute', overflow: 'visible'}}>
          {stars.map(({x, y, radius, intensity, phase}, i) => (
            <circle key={i} cx={x * width} cy={y * height} r={radius}
              fill={i % 9 === 0 ? MATH_COLORS.gold : MATH_COLORS.text}
              opacity={intensity * (0.8 + 0.2 * Math.sin(frame / 26 + phase))} />
          ))}
          <path d={`M${width / 12} ${guideY}H${width * 11 / 12} ${ticks}`}
            fill="none" stroke={MATH_COLORS.axis} strokeWidth={1.35} opacity={0.48} />
        </svg>
        {children}
      </div>
    </div>
  );
};
