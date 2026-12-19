import React from 'react';
import {fbm1, lerpHex, parallaxOffset, type ActMoodSpec, type CameraState} from '../../../core';
import {TUNABLES} from '../tunables';
import {Army, Beacon} from './battlefield';

const {landscape, volume} = TUNABLES;
const ridges = [
  [[-900, 440], [98, 468], [290, 525], [442, 429], [614, 548], [693, 522], [815, 601], [907, 626], [1120, 534], [1280, 550], [1580, 390], [2800, 462]],
  [[-900, 524], [210, 555], [381, 516], [475, 581], [642, 561], [758, 635], [926, 666], [1090, 602], [1235, 615], [1460, 486], [1740, 500], [2800, 368]],
  [[-900, 552], [350, 581], [488, 606], [656, 699], [930, 734], [1116, 658], [1210, 640], [1388, 561], [1480, 572], [1610, 518], [2800, 451]],
  [[-900, 552], [216, 638], [437, 718], [590, 801], [765, 792], [960, 827], [1200, 735], [1380, 710], [1810, 528], [2800, 462]],
  [[-900, 442], [60, 493], [183, 565], [278, 593], [449, 750], [578, 894], [933, 956], [1180, 918], [1410, 734], [1590, 633], [1860, 464], [2800, 361]],
].map((anchors, layer) => {
  const vertices: string[] = [];
  for (let i = 1; i < anchors.length; i++) {
    const [x0, y0] = anchors[i - 1];
    const [x1, y1] = anchors[i];
    const n = Math.ceil((x1 - x0) / 5);
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const x = x0 + (x1 - x0) * t;
      const crags = fbm1(layer + 13, x / 91, 4) * 33 + fbm1(layer + 77, x / 13, 2) * 8;
      const y = y0 + (y1 - y0) * t + crags * landscape.ridgeDetail * Math.sin(t * Math.PI);
      vertices.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
    }
  }
  return `M${vertices.join('L')}L2800 2900H-900Z`;
});

interface LandscapeProps {
  mood: ActMoodSpec;
  time: number;
  camera?: CameraState;
  panX: number;
  showArmy: boolean;
  camW: number;
  density: number;
}

export function Landscape({mood, time, camera, panX, showArmy, camW, density}: LandscapeProps) {
  const uid = React.useId().replace(/[^\w-]/g, '');
  const mist = `mist-${uid}`;
  const shift = (depth: number) => camera ? parallaxOffset(camera, depth, camW / 2) : panX * depth;
  const drift = 62 * fbm1('sc-mist', time * volume.windSpeed * 3, 2);
  const haze = lerpHex(mood.fog, mood.bgHorizon, 0.54);
  return (
    <g>
      <defs>
        <radialGradient id={mist}>
          <stop stopColor={mood.fog} />
          <stop offset=".56" stopColor={haze} stopOpacity=".7" />
          <stop offset="1" stopColor={haze} stopOpacity="0" />
        </radialGradient>
      </defs>
      {ridges.map((path, i) => {
        const depth = landscape.depths[i];
        const tint = lerpHex(mood.bgMid, haze, [0.94, 0.58, 0.32, 0.17, 0.04][i]);
        const trans = Math.exp(-landscape.aerialPerspective * density * (1 - depth) ** 2 * 2.4);
        const fill = lerpHex(tint, mood.inkShadow, trans);
        const id = `ridge-${uid}-${i}`;
        return (
          <g key={i} transform={`translate(${shift(depth) + (camW - 1920) / 2} 0)`}>
            <defs>
              <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1920" y2="0">
                <stop stopColor={lerpHex(fill, mood.bgMid, 0.54)} />
                <stop offset=".46" stopColor={fill} />
                <stop offset="1" stopColor={lerpHex(fill, mood.bgMid, 0.58)} />
              </linearGradient>
            </defs>
            {i === 2 && <Beacon mood={mood} time={time} fill={fill} />}
            {i === 3 && showArmy && <Army mood={mood} time={time} />}
            <path d={path} fill={`url(#${id})`} opacity={i === 0 ? 0.68 : 1} />
            {i < 4 && (
              <g transform={`translate(${drift * (i + 1) * 0.5} ${[574, 647, 719, 818][i]})`}
                fill={`url(#${mist})`} opacity={landscape.mistOpacity * density}>
                <path d="M-120 50Q370 -90 680 -14T1510 -25L2050 74Q1090 139 740 95T-120 118Z" />
                <ellipse cx={1280 - i * 168} cy={42} rx={625} ry={28} />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
