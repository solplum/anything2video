import React from 'react';
import {EASE, seg, useFilm} from '../../../core';
import {GUOFENG_COLORS as c} from '../palette';

export const InkGnomonSundial: React.FC<{
  x: number;
  y: number;
  startFrame: number;
  endFrame: number;
}> = ({x, y, startFrame, endFrame}) => {
  const {frame} = useFilm();
  const t = seg(frame, startFrame, endFrame);
  if (t <= 0) return null;
  const scaleY = -52;
  const postY = -515;
  const sunX = 44 - 14 * EASE.standard(seg(t, 0.35, 1));
  const sunY = -614;
  const shadowX = sunX * (scaleY - postY) / (sunY - postY);
  const cast = EASE.standard(seg(t, 0.32, 0.96));

  return (
    <g transform={`translate(${x} ${y})`} opacity={EASE.emphasizedDecel(t)}
      stroke={c.inkHeavy} strokeLinejoin="round" strokeWidth="2">
      <path d="M-88 0H88V-17L70 -29H-70L-88 -17Z" fill={c.inkPale} />
      <path d="M-88 -17H88V0H-88Z" fill={c.inkMid} fillOpacity=".34" />
      <path d="M-60 -29H60L43 -52H-43Z" fill={c.mineralBlue} fillOpacity=".34" />
      <path d="M-81 -10L-32 -12M-54 -6H-16M20 -10L47 -7M-39 -38H-6"
        strokeWidth="1.4" opacity=".46" />
      <path d="M-232 -53H39L53 -40H-244Z" fill={c.paperShadow} />
      <path d="M-244 -40H53V-32H-244Z" fill={c.inkLight} />
      <path d={Array.from({length: 23}, (_, i) =>
        `M${-10 * i} -41v${i % 5 === 0 ? -10 : -5}`).join('')} strokeWidth="1.2" />
      <path d={`M-6 ${scaleY}V${postY}H6V${scaleY}Z`} fill={c.inkPale} />
      <path d={`M4 ${scaleY}V${postY}`} stroke={c.goldOchre} strokeWidth="3" />
      <path d={`M-14 ${postY}H14`} strokeWidth="5" />
      <g opacity={cast}>
        <path d={`M${sunX} ${sunY}L${shadowX} ${scaleY}`} stroke={c.goldOchre} strokeWidth="3.4"
          strokeDasharray="12 6" />
        <path d={`M0 ${scaleY}H${shadowX}L-6 -44Z`} fill={c.inkHeavy} fillOpacity=".72" />
        <circle cy={scaleY} cx={shadowX} r="5.6" fill={c.vermilion} stroke="none" />
        <circle cy={sunY} cx={sunX} r="23" fill={c.goldBright} stroke={c.vermilion} />
        <circle cy={sunY} cx={sunX} r="17" fill="none" stroke={c.goldOchre} />
      </g>
    </g>
  );
};
