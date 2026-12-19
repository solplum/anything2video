import React from 'react';
import {hashSeed, useFilm} from '../../../../core';

export const DegaussGlitchTransition: React.FC<{
  triggerFrame: number;
  durationFrames?: number;
  children: React.ReactNode;
}> = ({triggerFrame, durationFrames = 12, children}) => {
  const {frame} = useFilm();
  const active = frame >= triggerFrame && frame < triggerFrame + durationFrames;

  if (!active) {
    return <div style={{position: 'absolute', inset: 0}}>{children}</div>;
  }

  const step = frame - triggerFrame;
  const amp = Math.sin((step / durationFrames) * Math.PI);
  const jx = ((hashSeed('crt-jx', frame) % 36) - 18) * amp;
  const jy = ((hashSeed('crt-jy', frame) % 14) - 7) * amp;

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${(-jx * 0.9).toFixed(1)}px, 0)`,
          opacity: 0.45 * amp,
          filter: 'hue-rotate(150deg)',
          pointerEvents: 'none',
        }}
      >
        {children}
      </div>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          transform: `translate(${jx.toFixed(1)}px, ${jy.toFixed(1)}px)`,
        }}
      >
        {children}
      </div>
    </div>
  );
};
