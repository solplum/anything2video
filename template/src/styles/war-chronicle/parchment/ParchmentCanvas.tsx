import React from 'react';
import type {CameraState} from '../../../core';
import {createRenderer} from './renderer';
import type {Terrain} from './terrainMask';

type Props = {width: number; height: number; frame: number; camera: CameraState; terrain: Terrain};

export function ParchmentCanvas({width, height, frame, camera, terrain}: Props) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const renderer = React.useRef<ReturnType<typeof createRenderer> | null>(null);
  const [lost, setLost] = React.useState(false);
  React.useLayoutEffect(() => {
    const element = canvas.current!;
    const onLoss = () => setLost(true);
    renderer.current = createRenderer(element);
    element.addEventListener('webglcontextlost', onLoss);
    return () => {
      element.removeEventListener('webglcontextlost', onLoss);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);
  React.useLayoutEffect(() => {
    renderer.current!.draw(frame, camera, terrain);
  }, [frame, camera, terrain, width, height]);
  if (lost) throw new Error('ChronicleMapStage lost its WebGL2 context');
  return <canvas ref={canvas} aria-hidden="true" width={width} height={height}
    style={{display: 'block', position: 'absolute', inset: 0, pointerEvents: 'none'}} />;
}
