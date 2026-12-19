import type {ActMoodSpec} from '../../../core';
import type {Optics} from '../tunables';
import type {projectSky} from './projection';
import {vertex, fragment} from './shaders';

export interface SkyFrame {
  width: number;
  height: number;
  time: number;
  emberFrame: number;
  mood: ActMoodSpec;
  optics: Optics;
  projection: ReturnType<typeof projectSky>;
}

function linear(hex: string) {
  return [1, 3, 5].map((i) => {
    const x = parseInt(hex.slice(i, i + 2), 16) / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
}

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error('SilhouetteStage cannot allocate WebGL2 program');
  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('SilhouetteStage cannot allocate shader');
      try {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(`SilhouetteStage shader compile failed: ${gl.getShaderInfoLog(shader)}`);
        }
        gl.attachShader(program, shader);
      } finally {
        gl.deleteShader(shader);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`SilhouetteStage shader link failed: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('SilhouetteStage requires WebGL2');
  const program = link(gl);
  const location = (name: string) => gl.getUniformLocation(program, name);
  const view = location('uView');
  const clock = location('uClock');
  const light = location('uLight');
  const air = location('uAir');
  const palette = (['bgTop', 'bgMid', 'bgHorizon', 'fog', 'rimLight', 'accentSoft'] as const)
    .map((key) => ({key, uniform: location(key)}));

  return {
    draw({width, height, time, emberFrame, mood, optics, projection: p}: SkyFrame) {
      if (gl.isContextLost() || gl.drawingBufferWidth !== width || gl.drawingBufferHeight !== height) {
        throw new Error(`SilhouetteStage WebGL2 drawing buffer unavailable at ${width}x${height}`);
      }
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.disable(gl.DITHER);
      gl.uniform4f(view, p.x, height - p.y, p.focal, p.angle);
      gl.uniform3f(clock, time, emberFrame / 30, p.cloudOffset);
      gl.uniform4f(light, Math.tan(optics.elevation * Math.PI / 180), optics.mieG, optics.beams, optics.exposure);
      gl.uniform2f(air, optics.fog, optics.activity);
      for (const {key, uniform} of palette) gl.uniform3fv(uniform, linear(mood[key]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error(`SilhouetteStage WebGL2 draw failed (${error})`);
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
