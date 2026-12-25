import React from 'react';
import {EASE, seg, useFilm} from '../../../core';
import {scrollLayout} from '../layout';
import {GUOFENG_COLORS as c} from '../palette';

/** Native move 1: Handscroll carved rosewood dowel, jade finial & brocade unrolling */
export const ScrollUnroll: React.FC<{
  worldWidth?: number;
  scrollHeight?: number;
  openStart: number;
  openEnd: number;
  closeStart?: number;
  closeEnd?: number;
  children: React.ReactNode;
}> = ({worldWidth = 5400, scrollHeight, openStart, openEnd, closeStart, closeEnd, children}) => {
  const {frame, safeBottom} = useFilm();
  const instanceId = React.useId().replace(/:/g, '');
  const openRaw = seg(frame, openStart, openEnd);
  const openP = 0.78 * openRaw + 0.22 * EASE.standard(openRaw);
  const closeRaw = closeStart !== undefined && closeEnd !== undefined ? seg(frame, closeStart, closeEnd) : 0;
  const closeP = 0.78 * closeRaw + 0.22 * EASE.standard(closeRaw);
  const visibleFactor = Math.max(0.08, openP * (1 - 0.72 * closeP));
  const spanW = worldWidth * visibleFactor;
  const leftEdge = Math.max(0, 80 * (1 - openP));
  const rightEdge = Math.min(worldWidth, leftEdge + spanW);
  const {top, bottom, outer, safeBottom: end} = scrollLayout(scrollHeight ?? safeBottom);
  const wood = `wood-${instanceId}`;
  const fold = `fold-${instanceId}`;
  const capY = end - outer - 23;
  const shaft = (x: number, direction: number) => (
    <g transform={`translate(${x} 0) scale(${direction} 1)`} aria-hidden="true">
      <rect x="-50" y={outer} width="56" height={end - 2 * outer} fill={`url(#${fold})`} />
      <rect x="0" y={outer} width="42" height={end - 2 * outer} fill={c.silkBorder} stroke={c.silkTrim} />
      <rect x="-10" y={outer} width="41" height={end - 2 * outer} rx="7"
        fill={`url(#${wood})`} stroke={c.woodDark} strokeWidth="2" />
      <path d={`M1 ${outer} Q7 ${end / 2} 1 ${capY} M20 ${outer} Q16 ${end * 0.4} 21 ${capY}`}
        fill="none" stroke={c.goldBright} opacity="0.24" />
      {[outer, capY].map(y => (
        <g key={y} transform={`translate(-14 ${y})`}>
          <rect width="49" height="23" rx="5" fill={c.celadon} stroke={c.woodDark} strokeWidth="2" />
          <path d="M3 4H46M3 19H46" stroke={c.goldBright} strokeWidth="1.6" />
          <path d="M7 9Q23 5 42 10Q28 16 10 13Z" stroke={c.inkHeavy} fill="none" opacity="0.46" />
        </g>
      ))}
    </g>
  );
  return (
    <g>
      <defs>
        <clipPath id={`scroll-clip-${instanceId}`}>
          <rect x={leftEdge} y={top} width={rightEdge - leftEdge} height={bottom - top} />
        </clipPath>
        <linearGradient id={wood}>
          <stop stopColor={c.woodDark} />
          <stop offset=".34" stopColor="#926347" />
          <stop offset=".48" stopColor={c.woodRoller} />
          <stop offset="1" stopColor={c.woodDark} />
        </linearGradient>
        <linearGradient id={fold}>
          <stop stopColor={c.woodDark} stopOpacity="0" />
          <stop offset=".44" stopColor={c.paperWarm} stopOpacity="0.55" />
          <stop offset=".8" stopColor={c.woodDark} stopOpacity="0.33" />
          <stop offset="1" stopColor={c.woodDark} stopOpacity="0.5" />
        </linearGradient>
      </defs>
      {/* The SVG clip cannot reach the sibling canvas. Hide the unopened paper and silk together. */}
      <path fill="var(--guofeng-desk, #e2d5bc)"
        d={`M-92 0H${leftEdge}V${end}H-92Z M${rightEdge} 0H${worldWidth + 92}V${end}H${rightEdge}Z`} />
      <g clipPath={`url(#scroll-clip-${instanceId})`}>{children}</g>
      {shaft(leftEdge, -1)}
      {shaft(rightEdge, 1)}
    </g>
  );
};
