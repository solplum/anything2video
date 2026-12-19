import React from 'react';
import {fbm1, SPRING, springTo, useFilm} from '../../../core';
import {TUNABLES} from '../tunables';

export interface MemoryGlowFigureProps {
  readonly x: number;
  readonly y: number;
  readonly startFrame: number;
  readonly endFrame: number;
  readonly glowColor?: string;
}

export const MemoryGlowFigure: React.FC<MemoryGlowFigureProps> = ({
  x,
  y,
  startFrame,
  endFrame,
  glowColor = '#FFCA6B',
}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/[^\w-]/g, '');
  const auraId = `sc-mem-aura-${uid}`;
  const figId = `sc-mem-fig-${uid}`;
  if (frame < startFrame || frame > endFrame) return null;
  const {auraOpacity, shimmerAmount, fadeOutFrames} = TUNABLES.memory;
  const fadeIn = springTo(frame, startFrame, 0, 1, SPRING.gentle);
  const fadeOut = Math.min(1, (endFrame - frame) / Math.min(fadeOutFrames, Math.max(1, (endFrame - startFrame) / 3)));
  const t = (frame - startFrame) / 30;
  const shimmer = 0.89 + shimmerAmount * fbm1('sc-mem-shimmer', t * 1.5, 2);
  const wind = fbm1('sc-robe', t * 0.93, 3) * 22;
  const breath = Math.sin(t * 2.7) * 3;
  return (
    <g transform={`translate(${x - (1 - fadeIn) * 110} ${y})`} opacity={fadeIn * fadeOut * shimmer}>
      <defs>
        <radialGradient id={auraId}>
          <stop stopColor={glowColor} />
          <stop offset=".55" stopColor={glowColor} stopOpacity=".45" />
          <stop offset="1" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={figId} gradientUnits="userSpaceOnUse" x1="0" y1="-320" x2="0" y2="0">
          <stop stopColor="#FFF7DF" />
          <stop offset=".64" stopColor="#FFE19C" stopOpacity=".78" />
          <stop offset="1" stopColor={glowColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cy={-155} rx={244} ry={317} fill={`url(#${auraId})`} opacity={auraOpacity} />
      <ellipse cx={-21} cy={-228} rx={126} ry={165} fill={`url(#${auraId})`} />
      <g transform={`translate(0 ${breath})`} fill={`url(#${figId})`}>
        <path d={`M-14 -264Q-59 -254 -41 -211L-31 -173Q-34 -76 ${-85 + wind} 0H${48 + wind}
          Q25 -108 31 -174L43 -232Q44 -253 13 -264Z`} />
        <path d={`M-33 -255Q-57 -252 -61 -210L${-78 + wind} -115L-49 -125L-35 -203Z`} />
        <path transform={`rotate(${breath * 1.8} 32 -245)`}
          d="M28 -257Q51 -253 58 -206L82 -224L92 -208L84 -166L57 -156L34 -208Z" />
        <path d="M81 -219L96 -242L103 -240L92 -208Z" fill="#fff3d6" />
        <path transform={`rotate(${breath} 0 -262)`} fill="#fff8e5"
          d="M-13 -254L-14 -273Q-36 -290 -21 -313Q-33 -335 -15 -336Q-4 -338 -4 -324
            Q23 -325 24 -299L29 -293L24 -291Q23 -271 11 -273L15 -256Z" />
        <path d="M-18 -311Q-51 -299 -69 -311Q-56 -294 -17 -302Z" />
        <path d="M-20 -259L5 -212L26 -257L8 -228Z" fill={glowColor} opacity=".6" />
      </g>
      {Array.from({length: 11}, (_, i) => {
        const u = (i * 0.37 + t * 0.26) % 1;
        return <circle key={i} cx={Math.sin(8 * i + u) * 106} cy={-24 - u * 306} r={1 + i % 3}
          opacity={Math.sin(u * Math.PI) * 0.72} fill="#FFF2B4" />;
      })}
    </g>
  );
};
