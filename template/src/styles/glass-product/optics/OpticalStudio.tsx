import React from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {createStudio, type StudioFrame} from './studioProgram';

export function OpticalStudio({width, height, scale, top, ...state}: StudioFrame & {
  width: number;
  height: number;
  scale: number;
  top: number;
}) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const studio = React.useRef<ReturnType<typeof createStudio> | null>(null);

  React.useLayoutEffect(() => {
    const element = canvas.current!;
    const lost = () => cancelRender(new Error('Optical Studio lost its WebGL2 context'));
    element.addEventListener('webglcontextlost', lost);
    return () => {
      element.removeEventListener('webglcontextlost', lost);
      studio.current?.dispose();
      studio.current = null;
    };
  }, []);

  // Layout effects never run on the server. The first draw must precede capture.
  React.useLayoutEffect(() => {
    const handle = studio.current ? null : delayRender('Initialize glass-product Optical Studio');
    try {
      studio.current ??= createStudio(canvas.current!);
      studio.current.draw(state);
    } catch (error) {
      cancelRender(error);
    } finally {
      if (handle !== null) continueRender(handle);
    }
  });

  return (
    <canvas ref={canvas} width={width} height={height} aria-hidden="true" style={{
      position: 'absolute', top, left: 0, width: width / scale, height: height / scale,
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse at 18% 12%, #223657, transparent 54%), radial-gradient(ellipse at 88% 62%, #102e42, transparent 55%), #080e1a',
    }} />
  );
}
