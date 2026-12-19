import type {CameraState} from '../../../core';
import {fragmentShader, vertexShader} from './shader';

function compile(gl: WebGL2RenderingContext, program: WebGLProgram, kind: number, source: string) {
  const shader = gl.createShader(kind);
  if (!shader) throw new Error('math-field: WebGL2 shader allocation failed');
  try {
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`math-field: WebGL2 shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.attachShader(program, shader);
  } finally {
    // Attached shaders stay alive until their program is released.
    gl.deleteShader(shader);
  }
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false,
    preserveDrawingBuffer: true, premultipliedAlpha: false,
  });
  if (!gl) throw new Error('math-field: WebGL2 initialization failed');
  const program = gl.createProgram();
  if (!program) throw new Error('math-field: WebGL2 program allocation failed');
  try {
    compile(gl, program, gl.VERTEX_SHADER, vertexShader);
    compile(gl, program, gl.FRAGMENT_SHADER, fragmentShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`math-field: WebGL2 link failed: ${gl.getProgramInfoLog(program)}`);
    }
    const uniform = (name: string) => {
      const location = gl.getUniformLocation(program, name);
      if (!location) throw new Error(`math-field: missing shader uniform ${name}`);
      return location;
    };
    const resolution = uniform('resolution');
    const seconds = uniform('seconds');
    const camera = uniform('camera');
    const safe = uniform('safe');
    gl.disable(gl.DITHER);
    gl.useProgram(program);

    return {
      draw(time: number, safeRatio: number, cam: CameraState, w: number, h: number) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(resolution, canvas.width, canvas.height);
        gl.uniform1f(seconds, time);
        gl.uniform1f(safe, safeRatio);
        gl.uniform4f(camera, (2 * cam.cx - w) / h, (h - 2 * cam.cy) / h, cam.zoom, (cam.rot ?? 0) * Math.PI / 180);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const error = gl.getError();
        if (error !== gl.NO_ERROR || gl.isContextLost()) throw new Error(`math-field: WebGL2 draw failed (${error})`);
      },
      dispose() {
        gl.useProgram(null);
        gl.deleteProgram(program);
      },
    };
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}
