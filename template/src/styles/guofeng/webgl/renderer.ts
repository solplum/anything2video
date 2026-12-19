import type {scrollCamera, scrollLayout} from '../layout';
import {fragmentSource, vertexSource} from './shader';

export type PaperFrame = {
  camera: ReturnType<typeof scrollCamera>;
  layout: ReturnType<typeof scrollLayout>;
  worldWidth: number;
  width: number;
  height: number;
  frame: number;
};

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error('Guofeng WebGL2 program allocation failed');
  const attach = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Guofeng WebGL2 shader allocation failed');
    try {
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const stage = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
        throw new Error(`Guofeng ${stage} shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
      }
      gl.attachShader(program, shader);
    } finally {
      gl.deleteShader(shader);
    }
  };
  try {
    attach(gl.VERTEX_SHADER, vertexSource);
    attach(gl.FRAGMENT_SHADER, fragmentSource);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Guofeng program link failed: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}

export function createPaperRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    preserveDrawingBuffer: true, premultipliedAlpha: false,
  });
  if (!gl) throw new Error('Guofeng Xuan paper requires WebGL2');
  const program = link(gl);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const resolution = uniform('resolution');
  const center = uniform('center');
  const inverse = uniform('inverseCamera');
  const bounds = uniform('paperBounds');
  const time = uniform('frame');
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  return {
    draw({camera, width, height, frame, worldWidth, layout}: PaperFrame) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform2f(center, camera.cx, camera.cy);
      gl.uniformMatrix2fv(inverse, false, camera.inverse);
      gl.uniform3f(bounds, worldWidth, layout.top, layout.bottom);
      gl.uniform1f(time, frame);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const error = gl.getError();
      if (gl.isContextLost() || error !== gl.NO_ERROR) {
        throw new Error(`Guofeng WebGL2 draw failed at frame ${frame} (GL ${error})`);
      }
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
