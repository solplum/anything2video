import React from 'react';
import {NOIR_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';
import {bays, poly, type Projection} from './corridorProjection';

const {farDepth, wallOpacity, ceilingOpacity} = TUNABLES.corridor;

function ExitDoor({portal}: Projection) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const door = portal(farDepth, 2.9, -4);
  const [x,y] = door[0];
  const w = door[1][0]-x;
  const h = door[3][1]-y;
  return (
    <>
      <defs>
        <radialGradient id={`reveal${id}`}>
          <stop stopColor={C.ivory} stopOpacity=".91" />
          <stop offset=".45" stopColor={C.silver} stopOpacity=".52" />
          <stop offset="1" stopColor={C.silver} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`glass${id}`} x2=".4" y2="1">
          <stop stopColor={C.silver} stopOpacity=".52" />
          <stop offset=".65" stopColor={C.ivory} stopOpacity=".88" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
      </defs>
      <polygon points={poly(portal(farDepth))} fill={C.shade} opacity=".36" />
      <ellipse cx={x+w/2} cy={y+h/2} rx={w*1.95} ry={h*1.36} fill={`url(#reveal${id})`} />
      <polygon points={poly(door)} fill={`url(#glass${id})`} stroke={C.charcoal} strokeWidth={w*.086} />
      <path d={`M${x+w*.07} ${y+h*.04}v${h*.93}h${w*.90}`} fill="none" stroke={C.ivory} strokeWidth={w*.045} />
      <path d={`M${x+w*.96} ${y+h*.04}l${-w*.23} ${h*.07}v${h*.84}l${w*.23} ${h*.02}Z`} fill={C.shade} />
      <ellipse cx={x+w*.78} cy={y+h*.61} rx={w*.024} ry={w*.026} fill={C.silver} />
    </>
  );
}

export function CorridorArchitecture(camera: Projection) {
  const {project, wall, plane} = camera;
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <>
      <defs>
        <radialGradient id={`lamp${id}`}>
          <stop stopColor={C.ivory} stopOpacity=".82" />
          <stop offset=".25" stopColor={C.silver} stopOpacity=".28" />
          <stop offset="1" stopColor={C.silver} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`panel${id}`} x2="0" y2="1">
          <stop stopColor={C.obsidian} stopOpacity=".84" />
          <stop offset=".43" stopColor={C.shade} stopOpacity=".46" />
          <stop offset="1" stopColor={C.obsidian} stopOpacity=".95" />
        </linearGradient>
      </defs>
      <polygon points={poly(plane(-4.6,-8.5,8.5))} fill={C.black} opacity={ceilingOpacity} />
      <ExitDoor {...camera} />
      {[-1,1].map((side) => {
        const x = side * 8.5;
        return (
          <g key={side}>
            <polygon points={poly(wall(x,-4.6,4))} fill={C.charcoal} opacity={side < 0 ? .57 : wallOpacity} />
            <polygon points={poly(wall(x,1.3,4))} fill={`url(#panel${id})`} />
            {[1.3,1.42,3.72].map((y) => (
              <polyline key={y} points={poly([project(x,y,farDepth),project(x,y,0)])}
                stroke={y === 1.3 ? C.silver : C.black} strokeOpacity=".46" strokeWidth={1.4} />
            ))}
            {bays.map(([back, front]) => {
              const center = (back+front)/2;
              return (
                <g key={back}>
                  <polygon points={poly(wall(x,-3.3,1.12,back,front))} fill={side < 0 ? C.obsidian : C.silver}
                    opacity={side < 0 ? .58 : .13} stroke={C.black} strokeWidth={2} />
                  {[-3.3,-2.25,1.12].map((y) => (
                    <polyline key={y} points={poly([project(x,y,back),project(x,y,front)])} stroke={C.black} strokeWidth={2} />
                  ))}
                  <polygon points={poly(wall(x,-3.3,1.12,center+.08,center-.08))} fill={C.black} />
                  <polygon points={poly(wall(x,-4.6,4,front+.35,front))} fill={C.obsidian} />
                  <polygon points={poly([project(x,-4.6,front),project(side*7.96,-4.6,front),
                    project(side*7.96,4,front),project(x,4,front)])} fill={`url(#panel${id})`} />
                  <polyline points={poly([project(side*7.96,-4.6,front),project(side*7.96,4,front)])}
                    stroke={C.silver} strokeOpacity={side < 0 ? .33 : .61} strokeWidth={1.2} />
                </g>
              );
            })}
          </g>
        );
      })}
      {bays.map(([back,front]) => {
        const z = (back+front)/2;
        const [cx,cy] = project(0,-3.75,z);
        const unit = project(1,0,z)[0]-cx;
        return (
          <g key={back}>
            <polygon points={poly(plane(-4.6,-8.5,8.5,front+.45,front))} fill={C.obsidian} />
            <polyline points={poly([project(-8.5,-4.6,front),project(8.5,-4.6,front)])}
              stroke={C.mid} strokeOpacity=".4" />
            <line x1={cx} x2={cx} y1={cy-unit*.85} y2={cy} stroke={C.black} strokeWidth={unit*.07} />
            <ellipse cx={cx} cy={cy} rx={unit*2.6} ry={unit*1.2} fill={`url(#lamp${id})`} />
            <path d={`M${cx-unit*.68} ${cy}q${unit*.68} ${-unit*.72} ${unit*1.36} 0Z`} fill={C.black} />
            <ellipse cx={cx} cy={cy} rx={unit*.64} ry={unit*.10} fill={C.ivory} />
          </g>
        );
      })}
    </>
  );
}
