import React from 'react';
import {EASE, seg, useFilm} from '../../../core';
import {GUOFENG_COLORS as c} from '../palette';
import {TUNABLES} from '../tunables';

const {majorWidth, minorWidth, orbitOpacity, constructionOpacity} = TUNABLES.astronomy;

export const CelestialArmillaryRing: React.FC<{
  variant: 'lunar' | 'solar';
  cx: number;
  cy: number;
  r: number;
  startFrame: number;
  endFrame: number;
  gapDeg?: number;
}> = ({variant, cx, cy, r, startFrame, endFrame, gapDeg = 11}) => {
  const {frame} = useFilm();
  const t = seg(frame, startFrame, endFrame);
  if (t <= 0) return null;
  const solar = variant === 'solar';
  const pigment = solar ? c.goldOchre : c.mineralBlue;
  const ticks = solar ? 24 : 12;
  const orbit = EASE.standard(seg(t, 0, 0.35));
  const reveal = EASE.standard(seg(t, 0.45, 0.82));
  const gap = EASE.standard(seg(t, 0.72, 0.96));
  const angle = gapDeg * Math.PI / 180;
  const endX = 82 * Math.sin(angle);
  const endY = -82 * Math.cos(angle);

  return (
    <g transform={`translate(${cx} ${cy}) scale(${r / 100})`} stroke={pigment} fill="none">
      <g transform="rotate(-90)" opacity={orbitOpacity} strokeWidth="1.25">
        {[100, 97, 82].map(radius => <circle key={radius} r={radius} pathLength="1"
          strokeDasharray="1" strokeDashoffset={1 - orbit} strokeWidth={radius === 100 ? 1.65 : 0.76} />)}
      </g>
      <circle r="78" strokeDasharray="1 2 11 2" opacity={0.53 * orbit} strokeWidth=".62" />
      {Array.from({length: ticks}, (_, i) => {
        const p = seg(t, 0.2 + 0.36 * i / ticks, 0.32 + 0.36 * i / ticks);
        const major = i % (ticks / 4) === 0;
        const color = major ? c.vermilion : pigment;
        return (
          <g key={i} transform={`rotate(${i * 360 / ticks})`} opacity={p} stroke={color}>
            <path d={`M0 -100V${-100 + (major ? 21 : 12) * p}`}
              strokeWidth={(major ? majorWidth : minorWidth) * 100 / r} />
            {major
              ? <path d="M0 -109L2.8 -105 0 -101 -2.8 -105Z" fill={color} stroke="none" />
              : <circle cy="-104" r="1.2" fill={color} stroke="none" />}
          </g>
        );
      })}
      <g opacity={reveal}>
        <g opacity={constructionOpacity} strokeWidth=".78">
          <ellipse rx="78" ry="23" transform="rotate(-24)" />
          <ellipse rx="78" ry="14" />
          <path d="M0 -76V76M-76 0H76" strokeDasharray="5 3" />
        </g>
        {solar ? <>
          <circle r="43" fill={c.goldBright} fillOpacity=".5" stroke={c.vermilion} strokeWidth="1.7" />
          <circle r="39" fill={c.goldOchre} fillOpacity=".34" strokeWidth=".8" />
          <circle r="35" pathLength="24" strokeDasharray=".12 .88" strokeWidth="3" />
          <g opacity={gap} stroke={c.vermilion}>
            <path d={`M0 0V-82A82 82 0 ${gapDeg > 180 ? 1 : 0} 1 ${endX} ${endY}Z`}
              fill={c.vermilion} fillOpacity=".53" strokeWidth="1.3" />
            <circle cx={endX} cy={endY} r="1.8" fill={c.vermilion} />
          </g>
        </> : <>
          <circle r="55" fill={c.mineralBlue} fillOpacity=".05" strokeWidth=".8" />
          <path d="M0 -55A55 55 0 1 1 0 55A36 55 0 1 0 0 -55Z"
            fill={c.mineralBlue} fillOpacity=".56" strokeWidth="1.3" />
          <path d="M-16 -52A55 55 0 0 0 -45 31" stroke={c.indigoWash} strokeWidth="1.8" />
        </>}
      </g>
    </g>
  );
};
