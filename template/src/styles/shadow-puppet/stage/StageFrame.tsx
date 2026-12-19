import React from 'react';
import {SHADOW_COLORS} from '../palette';

type FrameProps = {width: number; stageHeight: number; side: number; top: number};

export const StageFrame = React.memo(function StageFrame({width, stageHeight, side, top}: FrameProps) {
  const uid = React.useId().replace(/:/g, '');
  const wood = `${uid}-wood`;
  const grain = `${uid}-grain`;
  const silk = `${uid}-silk`;
  const brass = `${uid}-brass`;
  const frame = `M0 0H${width}V${stageHeight}H0Z M${side} ${top}H${width - side}V${stageHeight - top}H${side}Z`;
  return (
    <svg
      width={width}
      height={stageHeight}
      viewBox={`0 0 ${width} ${stageHeight}`}
      aria-hidden="true"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      <defs>
        <linearGradient id={wood} x2="0" y2="100%">
          <stop stopColor="#562617" />
          <stop offset="0.16" stopColor={SHADOW_COLORS.wood} />
          <stop offset="0.82" stopColor="#321810" />
          <stop offset="1" stopColor="#6f3521" />
        </linearGradient>
        <pattern id={grain} width="164" height="12" patternUnits="userSpaceOnUse">
          <path d="M0 4 Q46 0 82 5 T164 4 M0 9 Q65 13 104 8 T164 9" fill="none" stroke="#efa566" opacity="0.13" />
        </pattern>
        <linearGradient id={silk}>
          <stop stopColor={SHADOW_COLORS.curtainDeep} />
          <stop offset="0.26" stopColor="#90291d" />
          <stop offset="0.48" stopColor={SHADOW_COLORS.curtainDeep} />
          <stop offset="0.72" stopColor={SHADOW_COLORS.curtainMid} />
          <stop offset="1" stopColor="#390e0a" />
        </linearGradient>
        <linearGradient id={brass} x2="30%" y2="100%">
          <stop stopColor="#925122" />
          <stop offset="0.37" stopColor={SHADOW_COLORS.brassHighlight} />
          <stop offset="0.68" stopColor={SHADOW_COLORS.brass} />
          <stop offset="1" stopColor="#88481f" />
        </linearGradient>
      </defs>
      <path d={frame} fill={`url(#${wood})`} fillRule="evenodd" />
      <path d={frame} fill={`url(#${grain})`} fillRule="evenodd" />
      <path d={frame} stroke="#c68244" strokeWidth={2} fill="none" />

      {/* Left & Right draped brocade stage curtains with golden embroidered edge */}
      {[false, true].map((mirror) => (
        <g key={Number(mirror)} transform={mirror ? `translate(${width} 0) scale(-1 1)` : undefined}>
          <path
            d={`M${side} ${top} h${2.5 * side}
                Q${1.2 * side} ${stageHeight * 0.32} ${1.78 * side} ${stageHeight * 0.62}
                Q${1.3 * side} ${stageHeight * 0.8} ${2.32 * side} ${stageHeight - top} H${side} Z`}
            fill={SHADOW_COLORS.curtainDeep}
          />
          <path
            d={`M${side} ${top} h${1.85 * side}
                Q${0.92 * side} ${stageHeight * 0.36} ${1.44 * side} ${stageHeight * 0.64}
                Q${1.05 * side} ${stageHeight * 0.82} ${1.86 * side} ${stageHeight - top} H${side} Z`}
            fill={`url(#${silk})`}
          />
          {[0.25, 0.56, 0.85].map((fold) => (
            <path
              key={fold}
              d={`M${side * (1 + 2.05 * fold)} ${top} Q${side * (0.85 + 0.2 * fold)} ${stageHeight * 0.48} ${side * (1 + 1.12 * fold)} ${stageHeight - top}`}
              fill="none"
              stroke="#853425"
              strokeWidth={1.6}
            />
          ))}
          {/* Gold brocade curtain trim along inner drape */}
          <path
            d={`M${side * 3.5} ${top} Q${1.2 * side} ${stageHeight * 0.32} ${1.78 * side} ${stageHeight * 0.62}
                Q${1.3 * side} ${stageHeight * 0.8} ${2.32 * side} ${stageHeight - top}`}
            fill="none"
            stroke={SHADOW_COLORS.brass}
            strokeWidth={2.4}
          />
        </g>
      ))}

      {/* Carved wooden theater lattice cornice ("戏台檐楣") along upper beam */}
      <path
        d={`M${side} ${top} H${width - side} V${top + 32}
            Q${width * 0.78} ${top + 50} ${width * 0.5} ${top + 34}
            Q${width * 0.22} ${top + 50} ${side} ${top + 32} Z`}
        fill={`url(#${wood})`}
      />
      <path
        d={`M${side * 1.4} ${top + 14} H${width - side * 1.4}`}
        fill="none"
        stroke={SHADOW_COLORS.brass}
        strokeWidth={1.6}
        strokeDasharray="14 10"
      />
      {/* Decorative cornice fretwork studs */}
      {Array.from({length: 13}, (_, k) => {
        const bx = side * 2.2 + ((width - side * 4.4) * k) / 12;
        return <circle key={k} cx={bx} cy={top + 14} r={3.2} fill={SHADOW_COLORS.brass} />;
      })}

      {/* Static red-gold silk stage tassels in outer frame (sway moved out so frame SVG stays immutable) */}
      {[side * 2.95, width - side * 2.95].map((tx, idx) => (
        <g key={idx} transform={`translate(${tx} ${top + 28})`}>
          <line x1={0} y1={0} x2={0} y2={48} stroke={SHADOW_COLORS.crimson} strokeWidth={2.4} />
          <circle cx={0} cy={48} r={5.5} fill={SHADOW_COLORS.brass} stroke={SHADOW_COLORS.wood} strokeWidth={1.5} />
          <path d="M-5 53 L5 53 L8 88 L0 93 L-8 88 Z" fill={SHADOW_COLORS.crimson} stroke={SHADOW_COLORS.wood} strokeWidth={1.2} />
          <line x1={-2} y1={56} x2={-3} y2={85} stroke={SHADOW_COLORS.brassHighlight} strokeWidth={1} />
          <line x1={2} y1={56} x2={3} y2={85} stroke={SHADOW_COLORS.brassHighlight} strokeWidth={1} />
        </g>
      ))}

      {/* Mitered inner & outer rosewood frame moldings */}
      <path
        d={`M${side * 0.84} ${top * 0.74} H${width - side * 0.84} V${stageHeight - top * 0.74} H${side * 0.84} Z`}
        fill="none"
        stroke="#a46636"
        strokeWidth={3}
      />
      <path
        d={`M${side * 0.44} ${top * 0.35} H${width - side * 0.44} V${stageHeight - top * 0.35} H${side * 0.44} Z`}
        fill="none"
        stroke="#59351d"
        strokeWidth={5}
      />

      {/* Brass corner brackets ("包角") */}
      {[
        [side * 0.44, top * 0.35, 1, 1],
        [width - side * 0.44, top * 0.35, -1, 1],
        [side * 0.44, stageHeight - top * 0.35, 1, -1],
        [width - side * 0.44, stageHeight - top * 0.35, -1, -1],
      ].map(([bx, by, sx, sy], idx) => (
        <g key={idx} transform={`translate(${bx} ${by}) scale(${sx} ${sy})`}>
          <path
            d="M0 0 H34 V10 H10 V34 H0 Z"
            fill={`url(#${brass})`}
            stroke={SHADOW_COLORS.wood}
            strokeWidth={1.5}
            opacity={0.85}
          />
          <circle cx={6} cy={6} r={2} fill={SHADOW_COLORS.wood} />
        </g>
      ))}
    </svg>
  );
});
