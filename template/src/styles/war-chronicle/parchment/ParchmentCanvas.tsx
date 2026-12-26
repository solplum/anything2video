import React from 'react';
import type {CameraState} from '../../../core';
import {drawParchment} from './renderer';
import type {Terrain} from './terrainMask';

type Props = {width: number; height: number; frame: number; camera: CameraState; terrain: Terrain};

export function ParchmentCanvas({width, height, frame, camera, terrain}: Props) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  React.useLayoutEffect(() => {
    drawParchment(canvas.current!, frame, camera, terrain);
  }, [frame, camera, terrain, width, height]);
  return <canvas ref={canvas} aria-hidden="true" width={width} height={height}
    style={{display: 'block', position: 'absolute', inset: 0, pointerEvents: 'none'}} />;
}
