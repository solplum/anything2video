import React from 'react';
import {useFilm} from '../../../core';
import {MATH_COLORS} from '../palette';
import {TUNABLES} from '../tunables';

export interface MathPlotRect {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

export type Point = readonly [number, number];

export function usePlot({x, y, width, height}: MathPlotRect) {
  const {width: screenWidth, safeBottom} = useFilm();
  const w = width ?? screenWidth * 0.84;
  const h = height ?? safeBottom * 0.66;
  return {x: x ?? (screenWidth - w) / 2, y: y ?? (safeBottom - h) / 2, w, h};
}

export function Plot({x, y, w, h, children}: ReturnType<typeof usePlot> & {children: React.ReactNode}) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"
      style={{position: 'absolute', left: x, top: y, overflow: 'hidden'}}>
      {children}
    </svg>
  );
}

export const samples = (count: number, lo: number, hi: number) =>
  Array.from({length: count}, (_, i) => lo + (hi - lo) * i / (count - 1));

export const pathFor = (points: readonly Point[]) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`).join(' ');

export function Fiber({d, color}: {d: string; color: string}) {
  const ink = TUNABLES.curve;
  return (
    <g stroke={color} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} strokeWidth={ink.halo} opacity={0.055} />
      <path d={d} strokeWidth={ink.shoulder} opacity={0.16} />
      <path d={d} strokeWidth={ink.width} />
      <path d={d} strokeWidth={ink.core} stroke={MATH_COLORS.text} opacity={0.65} />
    </g>
  );
}

export function Focus({at: [x, y], color}: {at: Point; color: string}) {
  const {halo, ring, radius} = TUNABLES.focus;
  return (
    <g fill={color}>
      <circle cx={x} cy={y} r={halo} opacity={0.13} />
      <circle cx={x} cy={y} r={ring} fill="none" stroke={color} opacity={0.8} />
      <circle cx={x} cy={y} r={radius} stroke={MATH_COLORS.text} strokeWidth={1.3} />
    </g>
  );
}

export function wedge([x, y]: Point, [ux, uy]: Point, length: number) {
  const bx = x - ux * length;
  const by = y - uy * length;
  const half = length * 0.52;
  return pathFor([[x, y], [bx - uy * half, by + ux * half], [bx + uy * half, by - ux * half]]) + 'Z';
}
