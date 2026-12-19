import {fbm1} from '../../../core';
import {TUNABLES} from '../tunables';
import type {PuppetLamp} from '../stage';

export interface StageLight {
  x: number;
  y: number;
  depth: number;
  intensity: number;
}

export function resolveStageLight(frame: number, width: number, height: number, lamp: PuppetLamp) {
  const {flame, stage} = TUNABLES;
  const slow = fbm1('oil-lamp-flame', frame / flame.flickerPeriod, 3);
  const flicker = slow * flame.slowAmplitude + flame.fastAmplitude * Math.sin(frame * 0.36);
  const light: StageLight = {
    x: (lamp.x + flame.driftX * fbm1('shadow-lamp-x', frame / flame.horizontalPeriod, 3)) * width,
    y: (lamp.y + flame.driftY * fbm1('shadow-lamp-y', frame / flame.verticalPeriod, 3)) * height,
    intensity: (lamp.intensity ?? 1) * (1 + flicker),
    depth: Math.min(width, height) * stage.lampDepthRatio,
  };
  return {light, radius: 1 + slow * flame.radiusBreath};
}
