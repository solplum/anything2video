import React from 'react';
import {TUNABLES as T} from '../tunables';
import {fragment, vertex} from './shaders';
import type {GalleryScene} from './scene';

const tints = {
  prologue: [.82, .74, .59],
  'ochre-petroglyph': [.68, .32, .14],
  'song-bridge': [.63, .72, .68],
  'shadow-stage': [.91, .51, .15],
  'ukiyo-rain': [.22, .39, .58],
  'noir-stairs': [.39, .38, .36],
  'pixel-quest': [.13, .52, .68],
  'vector-code': [.08, .37, .49],
  'press-podium': [.16, .23, .42],
};

function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, preserveDrawingBuffer: true});
  if (!gl) throw new Error('epoch-gallery requires WebGL2');
  const program = gl.createProgram();
  if (!program) throw new Error('epoch-gallery could not allocate a WebGL program');
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('epoch-gallery could not allocate a shader');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      const error = !gl.getShaderParameter(shader, gl.COMPILE_STATUS);
      if (!error) gl.attachShader(program, shader);
      const log = error && gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      if (error) throw new Error(`epoch-gallery shader compilation failed: ${log}`);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`epoch-gallery program link failed: ${gl.getProgramInfoLog(program)}`);
    }
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  const L = T.lighting;
  gl.uniform2f(uniform('lamp'), L.lampOffset, T.railY + L.lampDrop);
  gl.uniform3f(uniform('light'), L.wash, L.air, L.bounce);
  gl.uniform3f(uniform('finish'), L.vignette, L.dust, L.dither);
  gl.uniform1f(uniform('floorY'), T.floorY);
  return {
    draw({frame, camera, finale, focus, exhibits, width, height}: GalleryScene) {
      if (gl.isContextLost()) throw new Error('epoch-gallery lost its WebGL2 context');
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniform('resolution'), width, height);
      gl.uniform3f(uniform('camera'), camera.cx, camera.cy, camera.zoom);
      gl.uniform1f(uniform('seconds'), (frame - 1) / 30);
      gl.uniform1f(uniform('focus'), focus);
      gl.uniform1i(uniform('overview'), Number(finale));
      gl.uniform4fv(uniform('panels[0]'), exhibits.flatMap(({x, y, w, h}) => [x + w/2, y + h/2, w/2, h/2]));
      gl.uniform3fv(uniform('tint[0]'), exhibits.flatMap(({era}) => tints[era]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}

const subscribe = () => () => {};
export function GalleryEnvironment({scene}: {scene: GalleryScene}) {
  const client = React.useSyncExternalStore(subscribe, () => true, () => false);
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const renderer = React.useRef<ReturnType<typeof createRenderer> | null>(null);
  React.useLayoutEffect(() => {
    if (!canvas.current) return;
    const instance = createRenderer(canvas.current);
    renderer.current = instance;
    return () => {
      instance.dispose();
      renderer.current = null;
    };
  }, [client]);
  React.useLayoutEffect(() => {
    renderer.current?.draw(scene);
  }, [client, scene]);

  const style = {position: 'absolute', inset: 0, zIndex: 0} as const;
  if (!client) return <div style={{...style, background: 'radial-gradient(ellipse at 50% 35%, #51483b, #100f0e)'}} />;
  return <canvas ref={canvas} width={scene.width} height={scene.height} style={style} />;
}
