import React from 'react';
import {useFilm} from '../../core';
import {SHADOW_COLORS} from './palette';
import {resolveStageLight, type StageLight} from './stage/light';
import {OilLampCanvas} from './stage/OilLampCanvas';
import {StageFrame} from './stage/StageFrame';
import {TUNABLES} from './tunables';

export interface PuppetLamp {
  x: number;
  y: number;
  intensity?: number;
}

export const DEFAULT_PUPPET_LAMP = {x: 0.46, y: 0.42, intensity: 1};

const PuppetLight = React.createContext<StageLight | null>(null);

export function usePuppetLight() {
  const light = React.useContext(PuppetLight);
  if (!light) throw new Error('ArticulatedPuppet requires PuppetScreenStage or LampShiftTransition');
  return light;
}

export const PuppetScreenStage: React.FC<{
  children: React.ReactNode;
  lamp?: PuppetLamp;
}> = ({children, lamp = DEFAULT_PUPPET_LAMP}) => {
  const {frame, width, height, safeBottom} = useFilm();
  const side = Math.round(Math.min(width, height) * TUNABLES.stage.sideRatio);
  const top = side * TUNABLES.stage.topRatio;
  const {light, radius} = resolveStageLight(frame, width, safeBottom, lamp);

  return (
    <div style={{position: 'absolute', inset: 0, isolation: 'isolate', background: SHADOW_COLORS.wood, overflow: 'hidden'}}>
      <div style={{position: 'absolute', width, height: safeBottom, overflow: 'hidden'}}>
        <OilLampCanvas width={width} height={safeBottom} side={side} top={top} light={light} radius={radius} />
        <div key={frame} style={{position: 'absolute', inset: 0, isolation: 'isolate'}}>
          <PuppetLight.Provider value={light}>{children}</PuppetLight.Provider>
        </div>
      </div>
      <StageFrame width={width} stageHeight={safeBottom} side={side} top={top} />
    </div>
  );
};
