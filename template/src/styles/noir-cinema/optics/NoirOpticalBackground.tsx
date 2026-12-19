import React from 'react';
import {cancelRender} from 'remotion';
import {createProjector, type OpticalFrame} from './webgl';

export function NoirOpticalBackground(props: OpticalFrame) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const projector = React.useRef<ReturnType<typeof createProjector> | null>(null);
  React.useLayoutEffect(() => {
    const element = canvas.current!;
    const renderer = createProjector(element);
    projector.current = renderer;
    const lost = () => cancelRender(new Error('noir-cinema WebGL2 context lost'));
    element.addEventListener('webglcontextlost', lost);
    return () => {
      element.removeEventListener('webglcontextlost', lost);
      renderer.dispose();
      projector.current = null;
    };
  }, []);
  React.useLayoutEffect(() => projector.current!.draw(props), [props]);

  const staticBackground = typeof HTMLCanvasElement === 'undefined'
    ? 'radial-gradient(ellipse at 65% 32%, #9b9a97, #323232 43%, #0b0b0c 90%)' : undefined;
  return (
    <canvas ref={canvas} aria-hidden="true" width={props.width} height={props.height}
      style={{position: 'absolute', inset: 0, pointerEvents: 'none', backgroundImage: staticBackground,
        backgroundRepeat: 'no-repeat', backgroundPosition: `0 ${props.picture.top}px`,
        backgroundSize: `100% ${props.picture.height}px`}} />
  );
}
