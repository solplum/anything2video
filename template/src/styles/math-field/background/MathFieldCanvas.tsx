import React from 'react';
import {useFilm, type CameraState} from '../../../core';
import {createRenderer} from './renderer';

const subscribe = () => () => {};
const client = () => true;
const server = () => false;

export function MathFieldCanvas({camera, stageWidth, stageHeight}: {
  camera: CameraState;
  stageWidth: number;
  stageHeight: number;
}) {
  const {width, height, frame, fps, safeBottom} = useFilm();
  const mounted = React.useSyncExternalStore(subscribe, client, server);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const renderer = React.useRef<ReturnType<typeof createRenderer> | null>(null);
  const [lost, setLost] = React.useState(false);

  React.useLayoutEffect(() => {
    if (!mounted) return;
    const node = canvas.current!;
    const onLoss = () => setLost(true);
    const instance = createRenderer(node);
    renderer.current = instance;
    node.addEventListener('webglcontextlost', onLoss);
    return () => {
      node.removeEventListener('webglcontextlost', onLoss);
      instance.dispose();
      renderer.current = null;
    };
  }, [mounted]);

  React.useLayoutEffect(() => {
    if (!mounted) return;
    renderer.current!.draw((frame - 1) / fps, safeBottom / height, camera, stageWidth, stageHeight);
  }, [mounted, frame, fps, width, height, safeBottom, camera, stageWidth, stageHeight]);

  if (lost) throw new Error('math-field: WebGL2 context lost');
  return mounted ? (
    <canvas ref={canvas} aria-hidden="true" width={width} height={height}
      style={{position: 'absolute', inset: 0, pointerEvents: 'none', isolation: 'isolate'}} />
  ) : null;
}
