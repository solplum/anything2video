import React from 'react';
import {resolveActMood, useFilm, type CameraState} from '../../../core';
import type {ActMoodSpec} from '../../../core/narrative';
import {draw, type Uniforms} from './renderer';

const TUNABLES = {driftPerFrame: 0.024, defaultMood: resolveActMood(1, [{frame: 1, mood: 'deep-space'}])};

interface SpaceProps {
  camera?: CameraState;
  mood: ActMoodSpec;
  driftSpeed: number;
}

export const SpaceContext = React.createContext<SpaceProps>({mood: TUNABLES.defaultMood, driftSpeed: 1});

function linear(hex: string): [number, number, number] {
  const channel = (start: number) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return [channel(1), channel(3), channel(5)];
}

export function skyUniforms(width: number, height: number, frame: number, {camera, mood, driftSpeed}: SpaceProps): Uniforms {
  return {
    screen: [width, height],
    pan: (camera?.cx ?? 960) - 960,
    drift: (frame - 1) * driftSpeed * TUNABLES.driftPerFrame,
    fog: linear(mood.fog),
    horizon: linear(mood.bgHorizon),
    rim: linear(mood.rimLight),
  };
}

export const SpaceBackground: React.FC<SpaceProps> = ({camera, mood, driftSpeed}) => {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const {frame, width, height} = useFilm();
  React.useLayoutEffect(() => {
    draw(ref.current!, 'space', skyUniforms(width, height, frame, {camera, mood, driftSpeed}));
  }, [frame, width, height, camera, camera?.cx, mood, driftSpeed]);
  return <canvas ref={ref} width={width} height={height} style={{display: 'block', width: '100%', height: '100%'}} />;
};
