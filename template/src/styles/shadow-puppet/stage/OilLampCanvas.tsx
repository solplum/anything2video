import React from 'react';
import {SHADOW_COLORS} from '../palette';
import type {StageLight} from './light';
import {fragmentSource, vertexSource} from './oilLampShader';

type ScreenProps = {
  width: number;
  height: number;
  side: number;
  top: number;
  light: StageLight;
  radius: number;
};

function createScreen(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: true,
    premultipliedAlpha: false,
  });
  if (!gl) throw new Error('Shadow puppet screen requires WebGL2');
  const program = gl.createProgram();
  if (!program) throw new Error('Could not allocate oil lamp WebGL2 program');

  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexSource], [gl.FRAGMENT_SHADER, fragmentSource]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Could not allocate oil lamp shader');
      try {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          const name = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
          throw new Error(`Oil lamp ${name} shader failed: ${gl.getShaderInfoLog(shader)}`);
        }
        gl.attachShader(program, shader);
      } finally {
        // Attached shaders live until their program is released.
        gl.deleteShader(shader);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Oil lamp program failed to link: ${gl.getProgramInfoLog(program)}`);
    }
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }

  gl.disable(gl.DITHER);
  gl.useProgram(program);
  const resolution = gl.getUniformLocation(program, 'resolution');
  const border = gl.getUniformLocation(program, 'border');
  const lamp = gl.getUniformLocation(program, 'lamp');
  return {
    draw({width, height, side, top, light, radius}: ScreenProps) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform2f(border, side, top);
      gl.uniform4f(lamp, light.x, light.y, light.intensity, radius);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const error = gl.getError();
      if (error !== gl.NO_ERROR || gl.isContextLost()) {
        throw new Error(`Oil lamp WebGL2 draw failed (error ${error}, context lost: ${gl.isContextLost()})`);
      }
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}

function WebGLScreen(props: ScreenProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const screen = React.useRef<ReturnType<typeof createScreen> | null>(null);
  const [lost, setLost] = React.useState(false);
  React.useLayoutEffect(() => {
    const node = canvas.current!;
    const renderer = createScreen(node);
    screen.current = renderer;
    const onLoss = () => setLost(true);
    node.addEventListener('webglcontextlost', onLoss);
    return () => {
      node.removeEventListener('webglcontextlost', onLoss);
      renderer.dispose();
      screen.current = null;
    };
  }, []);
  React.useLayoutEffect(() => {
    screen.current!.draw(props);
  });
  if (lost) throw new Error('Oil lamp WebGL2 context lost');

  return (
    <canvas ref={canvas} width={props.width} height={props.height} aria-hidden="true"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}} />
  );
}

const subscribe = () => () => {};

// React supplies the server snapshot during SSR and hydration without probing browser globals.
export function OilLampCanvas(props: ScreenProps) {
  const server = React.useSyncExternalStore(subscribe, () => false, () => true);
  if (!server) return <WebGLScreen {...props} />;

  const {light} = props;
  const background = [
    'repeating-linear-gradient(4deg, #51300e14 0 1px, transparent 1px 4px)',
    'repeating-linear-gradient(93deg, #fff3c924 0 1px, transparent 2px 7px)',
    `radial-gradient(ellipse at ${light.x}px ${light.y}px, ${SHADOW_COLORS.lampCore}, ${SHADOW_COLORS.paper} 32%, ${SHADOW_COLORS.amber} 78%, ${SHADOW_COLORS.screenEdge})`,
  ].join(', ');
  return <div aria-hidden="true" style={{position: 'absolute', inset: 0, background}} />;
}
