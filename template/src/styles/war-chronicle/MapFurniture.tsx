import React from 'react';
import {CHRONICLE_COLORS as C} from './palette';
import type {ChronicleCityMarker} from './stage';
import {TUNABLES} from './tunables';

const {frameOuterInset, frameInnerInset, compassRadius} = TUNABLES.furniture;

export function CitySeal({x, y, kind = 'city', radius = 7}: ChronicleCityMarker) {
  return <g transform={`translate(${x} ${y}) scale(${radius / 7})`} stroke={C.ink} strokeWidth={1.25} fill={C.paper}>
    {kind === 'fort' ? <>
      <path d="M-9-9l5 1 1 2h6l1-2 5-1-1 5-2 1v6l2 1 1 5-5-1-1-2h-6l-1 2-5 1 1-5 2-1v-6l-2-1Z" />
      <rect x="-4" y="-4" width="8" height="8" fill="none" strokeWidth=".8" />
    </> : kind === 'port' ? <>
      <path d="M0-10 9 0 0 10-9 0Z" stroke={C.indigo} />
      <path d="M0-5V4M-3-2H3M-4 0Q0 8 4 0" fill="none" stroke={C.indigo} />
    </> : <>
      <circle r="7" /><circle r="5" strokeWidth=".65" />
    </>}
    {kind !== 'port' && <circle r="2.3" fill={C.ink} stroke="none" />}
  </g>;
}

export function CompassRose({x, y, rotation}: {x: number; y: number; rotation: number}) {
  return <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${compassRadius / 43})`}
    stroke={C.ridgeInk} fill="none">
    <circle r="43" fill={C.paper} fillOpacity=".68" strokeWidth="1.4" />
    <circle r="40" stroke={C.bronze} strokeWidth="2" />
    <circle r="33" strokeWidth=".7" /><circle r="30" strokeDasharray="1 2" />
    {Array.from({length: 16}, (_, i) => <path key={i} transform={`rotate(${i * 22.5})`}
      d="M0-39V-33M4-38V-36M8-37V-35M12-36V-34" strokeWidth=".9" />)}
    {Array.from({length: 8}, (_, i) => {
      const length = i % 2 ? 26 : i ? 36 : 48;
      return <g key={i} transform={`rotate(${i * 45})`}>
        <path d={`M0 ${-length}L5-6 0 0-5-6Z`} fill={C.paper} />
        <path d={`M0 ${-length}V0L-5-6Z`} fill={!i ? C.crimson : i % 2 ? C.bronze : C.ink} stroke="none" />
      </g>;
    })}
    <circle r="5" fill={C.bronze} /><circle r="1.8" fill={C.paper} />
  </g>;
}

export function PlateFrame({width, height}: {width: number; height: number}) {
  return <g aria-hidden="true" fill="none" stroke={C.ridgeInk}>
    {[frameOuterInset, frameInnerInset].map((d, i) => <rect key={d} x={d} y={d}
      width={width - 2 * d} height={height - 2 * d} strokeWidth={i ? 0.75 : 1.8} opacity=".63" />)}
    {[[25, 25, 1, 1], [width - 25, 25, -1, 1], [25, height - 25, 1, -1],
      [width - 25, height - 25, -1, -1]].map(([x, y, sx, sy]) =>
      <path key={`${x},${y}`} transform={`translate(${x} ${y}) scale(${sx} ${sy})`}
        d="M0 44V0h44M5 26V5h21M10 10l8 4-4 4Z" />)}
  </g>;
}
