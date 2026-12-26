import React from 'react';
import {clamp01, hashSeed, useFilm} from '../../core';
import {planeTransform, type MultiplaneCameraState} from './camera';
import {ARCHIVAL_COLORS as C} from './palette';

export type MultiplaneStageProps = {cam?: MultiplaneCameraState; children: React.ReactNode};
export type DepthPlaneProps = {depth?: number; opacity?: number; warmth?: number; children: React.ReactNode};

const StageCamera = React.createContext<MultiplaneCameraState | null>(null);

export function DustMotes({width, height, count, seed, intensity = 1}: {
  width: number; height: number; count: number; seed: string | number; intensity?: number;
}) {
  const {frame} = useFilm();
  const dust = (i: number, axis: string) => hashSeed(seed, i, axis) / 0x100000000;
  return (
    <svg key={frame} aria-hidden="true" width={width} height={height} style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {Array.from({length: count}, (_, i) => {
        const phase = dust(i, 'phase') * 2 * Math.PI;
        const drift = frame * (0.009 + dust(i, 'speed') * 0.012) + phase;
        const x = width * dust(i, 'x') + Math.sin(drift) * (11 + dust(i, 'sway') * 23);
        const y = height * dust(i, 'y') + Math.cos(drift * 0.78 + phase) * 19;
        const r = 0.7 + dust(i, 'radius') * 1.85;
        const alpha = (0.08 + dust(i, 'alpha') * 0.36) * (0.68 + 0.32 * Math.sin(drift * 1.3)) * intensity;
        return <g key={i} opacity={alpha}>
          <circle cx={x} cy={y} r={r * 2.4} fill={C.gold} opacity={0.24} />
          <circle cx={x} cy={y} r={r} fill={C.parchment} />
        </g>;
      })}
    </svg>
  );
}

export function MultiplaneStage({cam, children}: MultiplaneStageProps) {
  const {width, height, safeBottom} = useFilm();
  const camera = cam ?? {cx: width / 2, cy: height / 2, zoom: 1};
  return (
    <StageCamera.Provider value={camera}>
      <div style={{
        position: 'absolute', left: 0, top: 0, width, height: safeBottom, overflow: 'hidden',
        background: `radial-gradient(ellipse at 35% 8%, #59402a, ${C.sepiaDark} 46%, ${C.void} 92%)`,
      }}>
        {children}
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: [
            `radial-gradient(ellipse 49% 87% at 27% -3%, ${C.tungsten}, transparent 90%)`,
            'radial-gradient(ellipse 27% 73% at 76% 1%, #e3b16c27, transparent 95%)',
          ].join(', '),
        }} />
        <DustMotes width={width} height={safeBottom} count={42} seed="vitrine" />
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(ellipse at 48% 42%, transparent 51%, #100c09a6 100%)',
          boxShadow: `inset 0 0 0 2px ${C.obsidian}, inset 0 0 0 3px #c99b4926`,
        }} />
      </div>
    </StageCamera.Provider>
  );
}

export function DepthPlane({depth = 1, opacity = 1, warmth = 0, children}: DepthPlaneProps) {
  const {width, height, safeBottom} = useFilm();
  const cam = React.useContext(StageCamera);
  if (!cam) throw new Error('DepthPlane must be rendered inside MultiplaneStage');
  const {translateX, translateY, scale} = planeTransform(cam, depth, width, height);
  return (
    <div style={{
      position: 'absolute', left: 0, top: 0, width, height: safeBottom, opacity,
      transformOrigin: '0 0', transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
    }}>
      {children}
      {warmth > 0 && <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', opacity: clamp01(warmth),
        background: `radial-gradient(ellipse at 38% 28%, ${C.tungsten}, transparent 80%)`,
      }} />}
    </div>
  );
}
