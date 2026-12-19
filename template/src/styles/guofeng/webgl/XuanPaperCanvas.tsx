import React from 'react';
import {cancelRender, continueRender, delayRender} from 'remotion';
import {createPaperRenderer, type PaperFrame} from './renderer';

export const XuanPaperCanvas: React.FC<PaperFrame> = props => {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const renderer = React.useRef<ReturnType<typeof createPaperRenderer> | null>(null);

  React.useLayoutEffect(() => {
    const node = canvas.current!;
    const lost = () => cancelRender(new Error('Guofeng WebGL2 context lost'));
    node.addEventListener('webglcontextlost', lost);
    return () => {
      node.removeEventListener('webglcontextlost', lost);
      renderer.current?.dispose();
      renderer.current = null;
    };
  }, []);

  React.useLayoutEffect(() => {
    const handle = renderer.current ? null : delayRender('Guofeng Xuan paper first frame');
    try {
      renderer.current ??= createPaperRenderer(canvas.current!);
      renderer.current.draw(props);
      if (handle !== null) continueRender(handle);
    } catch (error) {
      cancelRender(error);
    }
  }, [props]);

  return <canvas ref={canvas} aria-hidden="true" width={props.width} height={props.height}
    style={{position: 'absolute', inset: 0, display: 'block', pointerEvents: 'none'}} />;
};
