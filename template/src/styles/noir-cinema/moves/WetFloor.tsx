import React from 'react';
import {hashSeed} from '../../../core';
import {NOIR_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';
import {bays, poly, type Projection} from './corridorProjection';

const {farDepth, reflectionOpacity} = TUNABLES.corridor;

export function WetFloor({project, plane}: Projection) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <>
      <defs>
        <linearGradient id={`slate${id}`} x2="0" y2="1">
          <stop stopColor={C.mid} stopOpacity=".34" />
          <stop offset=".32" stopColor={C.charcoal} stopOpacity=".65" />
          <stop offset="1" stopColor={C.black} stopOpacity=".91" />
        </linearGradient>
        <linearGradient id={`spill${id}`} x2="0" y2="1">
          <stop stopColor={C.ivory} stopOpacity=".92" />
          <stop offset=".24" stopColor={C.silver} stopOpacity=".56" />
          <stop offset="1" stopColor={C.mid} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`glint${id}`}>
          <stop stopColor={C.ivory} stopOpacity=".86" />
          <stop offset=".46" stopColor={C.silver} stopOpacity=".32" />
          <stop offset="1" stopColor={C.silver} stopOpacity="0" />
        </radialGradient>
      </defs>
      <polygon points={poly(plane(4,-8.5,8.5))} fill={`url(#slate${id})`} />
      <polygon points={poly(plane(4,-2.9,2.9))} fill={`url(#spill${id})`} opacity={reflectionOpacity} />
      {bays.map(([back, front]) => {
        const z = (back + front)/2;
        return (
          <g key={back}>
            <polygon points={poly(plane(4, 5.8, 8.4, back, front))} fill={`url(#glint${id})`} opacity=".22" />
            <polygon points={poly(plane(4, -0.68, 0.68, z+1, z-2.4))} fill={`url(#glint${id})`} opacity=".56" />
          </g>
        );
      })}
      {Array.from({length: 142}, (_, i) => {
        const s = hashSeed('wet-slate', i);
        const z = farDepth * ((s & 65535)/65536) + 0.01;
        const width = 0.12 + (s >>> 24)/205;
        const x = ((s >>> 16) % 100)/100 * 5 - 2.5 + (i%4 === 0 ? 4.8 : 0);
        return <polygon key={i} points={poly(plane(4, x-width/2, x+width/2, z, z-0.05-(i%7)*0.013))}
          fill={i%3 ? `url(#glint${id})` : C.black} opacity={0.10 + (s%32)/100} />;
      })}
      {[-6,-4,-2,0,2,4,6].map((x) => (
        <polyline key={x} points={poly([project(x,4,farDepth),project(x,4,0)])} stroke={C.obsidian} opacity=".68" />
      ))}
      {Array.from({length: 14}, (_, i) => {
        const z = (i+1)*2.5;
        return <polyline key={z} points={poly([project(-8.5,4,z),project(8.5,4,z)])}
          stroke={C.obsidian} strokeWidth={1.5-i*0.08} opacity=".73" />;
      })}
    </>
  );
}
