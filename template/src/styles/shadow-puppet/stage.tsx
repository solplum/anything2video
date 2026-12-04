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

const grain = [
  'repeating-linear-gradient(5deg, #51300e12 0 1px, transparent 1px 5px)',
  'repeating-linear-gradient(98deg, #fff0bd20 0 1px, transparent 2px 9px)',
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

  return (
    <div style={{position: 'absolute', inset: 0, background: SHADOW_COLORS.wood, overflow: 'hidden'}}>
      <div style={{
        position: 'absolute', left: side, right: side, top, height: stageHeight - 2 * top,
        overflow: 'hidden', backgroundColor: '#68421f',
      }}>
        <div style={{
          position: 'absolute', inset: 0, opacity: Math.max(0, Math.min(1, intensity * 0.94)),
          background: `radial-gradient(ellipse at ${x - side}px ${y - top}px, #fff4ce 0%, ${SHADOW_COLORS.paper} 28%, ${SHADOW_COLORS.amber} 76%, #5c310d 100%)`,
        }} />
        <div style={{
          position: 'absolute', inset: 0, background: grain,
          boxShadow: 'inset 0 0 92px 24px #3c170888',
        }} />
        <div style={{position: 'absolute', left: -side, top: -top, width, height: stageHeight}}>
          <PuppetLight.Provider value={light}>{children}</PuppetLight.Provider>
        </div>
      </div>
      <svg width={width} height={stageHeight} viewBox={`0 0 ${width} ${stageHeight}`} aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        <path d={`M0 0H${width}V${stageHeight}H0Z M${side} ${top}H${width - side}V${stageHeight - top}H${side}Z`}
          fill={SHADOW_COLORS.wood} fillRule="evenodd" />
        {/* Carved wooden theater lattice cornice along upper beam */}
        <path d={`M${side * 2.4} ${top}H${width - side * 2.4}V${top + 28}Q${width * 0.5} ${top + 52} ${side * 2.4} ${top + 28}Z`}
          fill="#2d150b" opacity={0.46} />
        <path d={`M${side * 0.79} ${top * 0.7}H${width - side * 0.79}V${stageHeight - top * 0.7}H${side * 0.79}Z`}
          fill="none" stroke="#9b6035" strokeWidth={3} />
        <path d={`M${side * 0.44} ${top * 0.35}H${width - side * 0.44}V${stageHeight - top * 0.35}H${side * 0.44}Z`}
          fill="none" stroke="#59351d" strokeWidth={5} />
        {[false, true].map((mirror) => (
          <g key={Number(mirror)} transform={mirror ? `translate(${width} 0) scale(-1 1)` : undefined}>
            <path d={`M${side} ${top}h${2.2 * side}Q${0.86 * side} ${stageHeight * 0.39} ${1.65 * side} ${stageHeight * 0.8}
              Q${1.8 * side} ${stageHeight * 0.88} ${2.18 * side} ${stageHeight - top}H${side}Z`}
              fill="#521914" />
            {[0.23, 0.64, 1].map((fold) => (
              <path key={fold} d={`M${side * (1 + 1.9 * fold)} ${top}Q${side * 0.91} ${stageHeight * 0.48}
                ${side * (1 + 0.95 * fold)} ${stageHeight - top}`}
                fill="none" stroke="#9a4533" strokeWidth={1.6} opacity={0.48} />
            ))}
          </g>
        ))}
      </svg>
    </div>
  );
};
