import React from 'react';
import {SCIFI_COLORS} from '../palette';

const TUNABLES = {nozzleX: -12, nozzleY: 3, glowWidth: 5.8};

type Pose = {x: number; y: number; angle: number};
interface ShipProps {
  pose: Pose;
  history: Pose[];
  scale: number;
  faction: 'human' | 'enemy';
}

export const Ship: React.FC<ShipProps> = ({pose, history, scale, faction}) => {
  const id = 'sf-ion-' + React.useId().replace(/:/g, '');
  const ally = faction === 'human';
  const hull = ally ? SCIFI_COLORS.fleetGold : SCIFI_COLORS.magmaCore;
  const edge = ally ? SCIFI_COLORS.fleetRim : '#FFB599';
  const exhaust = ally ? SCIFI_COLORS.ionTrail : '#FF6041';
  const tail = history[0];
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={tail.x} y1={tail.y} x2={pose.x} y2={pose.y}>
          <stop offset="0" stopColor={exhaust} stopOpacity="0" />
          <stop offset=".68" stopColor={exhaust} stopOpacity=".66" />
          <stop offset="1" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>
      {[-1, 1].map((side) => {
        const x = TUNABLES.nozzleX * scale;
        const y = TUNABLES.nozzleY * scale * side;
        const path = history.map((p, i) => {
          const c = Math.cos(p.angle), s = Math.sin(p.angle);
          return `${i ? 'L' : 'M'}${p.x + x*c - y*s} ${p.y + x*s + y*c}`;
        }).join(' ');
        return (
          <g key={side} stroke={`url(#${id})`} fill="none">
            <path d={path} strokeWidth={TUNABLES.glowWidth * scale} opacity={0.23} />
            <path d={path} strokeWidth={1.45 * scale} />
          </g>
        );
      })}
      <g transform={`translate(${pose.x} ${pose.y}) rotate(${pose.angle * 180 / Math.PI}) scale(${scale})`}>
        <path d="M19 0 L5 -4 -11 -11 -8 -5 -13 -5 -13 5 -8 5 -11 11 5 4 Z" fill="#1A202E" stroke={edge} />
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(1 ${side})`}>
            <path d="M10 1 L-10 10 -6 4 -11 4 -9 1 Z" fill={hull} />
            <path d="M-12 2 H-6 L-3 4 H-12 Z" fill="#534338" />
            <path d="M-12 1.5 V4.5 L-20 3 Z" fill={exhaust} />
            <circle cx="-12" cy={TUNABLES.nozzleY} r="1.52" fill="white" />
          </g>
        ))}
        <path d="M-10 -1.1 L7 -2 19 0 7 2 -10 1.1 Z" fill={edge} />
        <path d="M0 0 L6 -1.5 11 0 5 1.5 Z" fill="#273A4E" />
        <path d="M-9 0 H-1" stroke="#FFFFFF" />
      </g>
    </g>
  );
};
