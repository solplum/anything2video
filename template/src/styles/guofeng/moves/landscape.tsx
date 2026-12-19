import React from 'react';
import {useFilm} from '../../../core';
import {GUOFENG_COLORS as c, resolveInkColor, type InkToneKey} from '../palette';
import {TUNABLES} from '../tunables';
import {scrollLayout} from '../layout';
import {ridgeGeometry} from './ridgeGeometry';

const {farOpacity, midOpacity, nearOpacity, textureOpacity} = TUNABLES.landscape;
const layers = [
  {height: 198, seed: 41, color: c.celadon, opacity: farOpacity},
  {height: 146, seed: 129, color: c.mineralBlue, opacity: midOpacity},
  {height: 73, seed: 505, color: c.inkHeavy, opacity: nearOpacity},
];

export const InkMountainRange: React.FC<{
  worldWidth?: number;
  baseY?: number;
}> = ({worldWidth = 5600, baseY}) => {
  const {safeBottom} = useFilm();
  const foot = baseY ?? scrollLayout(safeBottom).foot;
  const uid = React.useId().replace(/:/g, '');
  const ridges = React.useMemo(() => layers.map(({height, seed}) =>
    ridgeGeometry(worldWidth, foot, height, seed)), [worldWidth, foot]);

  return (
    <g aria-hidden="true" pointerEvents="none">
      {layers.map(({height, color, opacity}, i) => {
        const grad = `ridge-${uid}-${i}`;
        const clip = `slope-${uid}-${i}`;
        const {body, ridge, planes, fibers, moss} = ridges[i];
        return (
          <g key={i} opacity={opacity}>
            <defs>
              <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={foot - height} y2={foot}>
                <stop stopColor={color} />
                <stop offset=".42" stopColor={color} stopOpacity=".72" />
                <stop offset=".71" stopColor={color} stopOpacity=".12" />
                <stop offset=".82" stopColor={color} stopOpacity=".26" />
                <stop offset="1" stopColor={color} stopOpacity="0" />
              </linearGradient>
              <clipPath id={clip}><path d={body} /></clipPath>
            </defs>
            <path d={body} fill={`url(#${grad})`} />
            {i > 0 && <>
              <g clipPath={`url(#${clip})`}>
                <path d={planes} fill={`url(#${grad})`} opacity=".68" />
                <path d={fibers} fill="none" stroke={`url(#${grad})`} strokeWidth="1.7"
                  strokeLinecap="round" opacity={textureOpacity * 2} />
              </g>
              <path d={ridge} fill="none" stroke={`url(#${grad})`} strokeDasharray="29 4 6 2 18 9" strokeWidth="1.7" />
              <path d={moss} stroke={c.inkDense} strokeWidth="2.7" strokeLinecap="round" opacity=".68" />
            </>}
          </g>
        );
      })}
    </g>
  );
};

export const ClassicalCloudRibbon: React.FC<{
  x: number;
  y: number;
  width?: number;
  tone?: InkToneKey | string;
  opacity?: number;
}> = ({x, y, width = 320, tone = 'light', opacity = 0.24}) => {
  const col = resolveInkColor(tone);
  const grad = `ribbon-${React.useId().replace(/:/g, '')}`;
  return (
    <g aria-hidden="true" opacity={opacity} pointerEvents="none"
      transform={`translate(${x} ${y}) scale(${width / 320} 1)`}>
      <defs>
        <linearGradient id={grad}>
          <stop stopColor={col} stopOpacity="0" />
          <stop offset=".38" stopColor={col} stopOpacity=".68" />
          <stop offset=".8" stopColor={col} stopOpacity=".36" />
          <stop offset="1" stopColor={col} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M0 5Q26 -7 59 -5C73 -16 104 -17 114 -12C139 -31 183 -28 195 -13C232 -17 244 -2 320 -6Q245 3 180 -10C146 -19 111 -2 78 -3Z"
        fill={`url(#${grad})`} />
      <path d="M18 19C81 1 124 16 149 12Q212 0 286 10C198 8 183 24 137 16Q73 9 18 19Z"
        fill={`url(#${grad})`} />
      <path d="M66 6Q115 5 132 -4T207 -3Q233 1 289 1M161 21Q189 15 250 17"
        stroke={col} strokeWidth="1.3" fill="none" opacity=".51" />
    </g>
  );
};
