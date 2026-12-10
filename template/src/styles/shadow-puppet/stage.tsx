import React from 'react';
import {fbm1, useFilm} from '../../core';
import {SHADOW_COLORS} from './palette';

export interface PuppetLamp {
  x: number;
  y: number;
  intensity?: number;
}

export const DEFAULT_PUPPET_LAMP = {x: 0.46, y: 0.42, intensity: 1};

const PuppetLight = React.createContext<{x: number; y: number; depth: number; intensity: number} | null>(null);

export function usePuppetLight() {
  const light = React.useContext(PuppetLight);
  if (!light) throw new Error('ArticulatedPuppet requires PuppetScreenStage or LampShiftTransition');
  return light;
}

const SCREEN_GRAIN = [
  'repeating-linear-gradient(4deg, #51300e14 0 1px, transparent 1px 4px)',
  'repeating-linear-gradient(93deg, #fff3c924 0 1px, transparent 2px 7px)',
  'repeating-linear-gradient(137deg, #7541120c 0 1px, transparent 1px 11px)',
].join(', ');

export const PuppetScreenStage: React.FC<{
  children: React.ReactNode;
  lamp?: PuppetLamp;
}> = ({children, lamp = DEFAULT_PUPPET_LAMP}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const side = Math.round(Math.min(width, height) * 0.045);
  const top = side * 0.8;
  const stageHeight = safeBottom;
  const x = (lamp.x + 0.009 * fbm1('shadow-lamp-x', frame / 26, 3)) * width;
  const y = (lamp.y + 0.011 * fbm1('shadow-lamp-y', frame / 22, 3)) * stageHeight;
  const flicker = 0.06 * fbm1('oil-lamp-flame', frame / 9, 3) + 0.025 * Math.sin(frame * 0.36);
  const intensity = (lamp.intensity ?? 1) * (1 + flicker);
  const light = {x, y, intensity, depth: Math.min(width, stageHeight) * 0.76};
  const lx = x - side;
  const ly = y - top;
  const innerH = stageHeight - 2 * top;

  return (
    <div style={{position: 'absolute', inset: 0, background: SHADOW_COLORS.wood, overflow: 'hidden'}}>
      {/* Backlit oiled mulberry screen ("亮子") */}
      <div
        style={{
          position: 'absolute',
          left: side,
          right: side,
          top,
          height: innerH,
          overflow: 'hidden',
          backgroundColor: '#68421f',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: Math.max(0, Math.min(1, intensity * 0.95)),
            background: `radial-gradient(ellipse at ${lx}px ${ly}px, ${SHADOW_COLORS.lampCore} 0%, #fae09e 16%, ${SHADOW_COLORS.paper} 32%, #d48636 62%, ${SHADOW_COLORS.amber} 78%, ${SHADOW_COLORS.screenEdge} 100%)`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: SCREEN_GRAIN,
            boxShadow: 'inset 0 0 108px 26px #2a0e04a0',
          }}
        />
        <div style={{position: 'absolute', left: -side, top: -top, width, height: stageHeight}}>
          <PuppetLight.Provider value={light}>{children}</PuppetLight.Provider>
        </div>
      </div>

      {/* Carved Rosewood Proscenium Frame, Brocade Curtains & Silk Tassels */}
      <svg
        width={width}
        height={stageHeight}
        viewBox={`0 0 ${width} ${stageHeight}`}
        aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
      >
        {/* Outer dark wooden frame cutout */}
        <path
          d={`M0 0H${width}V${stageHeight}H0Z M${side} ${top}H${width - side}V${stageHeight - top}H${side}Z`}
          fill={SHADOW_COLORS.wood}
          fillRule="evenodd"
        />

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
              fill="#621a14"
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
          fill="#261209"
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
              fill={SHADOW_COLORS.brass}
              stroke={SHADOW_COLORS.wood}
              strokeWidth={1.5}
              opacity={0.85}
            />
            <circle cx={6} cy={6} r={2} fill={SHADOW_COLORS.wood} />
          </g>
        ))}
      </svg>
    </div>
  );
};
