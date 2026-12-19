import {createContext} from 'react';
import {aspectFromDimensions, easeInOutCubic, fbm1, hashSeed, seg} from '../../core';
import {TUNABLES as T} from './tunables';

export function noirAperture(width: number, height: number) {
  const {safeBottom} = aspectFromDimensions(width, height);
  if (height > width) {
    const pictureHeight = Math.round(safeBottom * 0.56);
    return {width, height: pictureHeight, top: 88};
  }
  const pictureHeight = width / 2.39;
  return {width, height: pictureHeight, top: (safeBottom - pictureHeight) / 2};
}

export const StageContext = createContext<ReturnType<typeof noirAperture> | null>(null);

export function sampleGateWeave(frame: number, strength: number) {
  const {quantization, jitter, verticalRatio} = T.gate;
  const axis = (key: string, amount: number) => {
    const drift = fbm1(key, frame / 47) * 0.58 + fbm1(key, frame / 9) * (0.42 - jitter);
    const error = (hashSeed(key, frame) / 0x7fffffff - 1) * jitter;
    return Math.round((drift + error) * amount * quantization) / quantization;
  };
  return {x: axis('gate-x', strength), y: axis('gate-y', strength * verticalRatio)};
}

export function cutProgress(frame: number, start: number, end: number) {
  const t = seg(frame, start, end);
  return 0.2 * t + 0.8 * easeInOutCubic(t);
}

type LightCue = {startFrame: number; endFrame: number; angle?: number};
export function sampleBlinds(frame: number, cue?: LightCue) {
  const t = cue ? seg(frame, cue.startFrame, cue.endFrame) : 0.5;
  const offset = -90 + 175 * (0.25 * t + 0.75 * easeInOutCubic(t)) + 8 * Math.sin(frame / 76);
  const angle = ((cue?.angle ?? T.blinds.angleDeg) + fbm1('noir-blind-ang', frame * 0.025) * 1.4) * Math.PI / 180;
  return {offset, nx: -Math.sin(angle), ny: Math.cos(angle)};
}
