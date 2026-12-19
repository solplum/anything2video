import {TUNABLES} from '../tunables';
import {fragmentShader, vertexShader} from './studioShader';

export type StudioFrame = {
  frame: number;
  safeBottom: number;
  dx: number;
  dy: number;
  driftX: number;
  driftY: number;
  depthZoom: number;
};

function linkProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error('Optical Studio could not allocate a WebGL2 program');
  try {
    for (const [type, source, label] of [
      [gl.VERTEX_SHADER, vertexShader, 'vertex'],
      [gl.FRAGMENT_SHADER, fragmentShader, 'fragment'],
    ] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error(`Optical Studio could not allocate the ${label} shader`);
      try {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(`Optical Studio ${label} shader failed: ${gl.getShaderInfoLog(shader)}`);
        }
        gl.attachShader(program, shader);
      } finally {
        gl.deleteShader(shader);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Optical Studio linking failed: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}

export function createStudio(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('glass-product Optical Studio requires WebGL2');
  const program = linkProgram(gl);
  const resolution = gl.getUniformLocation(program, 'uResolution');
  const seconds = gl.getUniformLocation(program, 'uSeconds');
  const safe = gl.getUniformLocation(program, 'uSafeBottom');
  const light = gl.getUniformLocation(program, 'uLightOffset');
  const grid = gl.getUniformLocation(program, 'uGridOffset');
  const zoom = gl.getUniformLocation(program, 'uGridZoom');
  const {lightParallax, gridParallax} = TUNABLES.studio;
  gl.disable(gl.DITHER);
  gl.useProgram(program);
  return {
    draw({frame, safeBottom, dx, dy, driftX, driftY, depthZoom}: StudioFrame) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(resolution, canvas.width, canvas.height);
      gl.uniform1f(seconds, (frame - 1) / 30);
      gl.uniform1f(safe, safeBottom);
      gl.uniform2f(light, -dx * lightParallax + driftX, -dy * lightParallax + driftY);
      gl.uniform2f(grid, -dx * gridParallax + driftX * 0.35, -dy * gridParallax + driftY * 0.35);
      gl.uniform1f(zoom, 1 + (depthZoom - 1) * 0.35);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const error = gl.getError();
      if (error !== gl.NO_ERROR || gl.isContextLost()) {
        throw new Error(`Optical Studio WebGL2 draw failed at frame ${frame} (GL ${error})`);
      }
    },
    dispose() {
      gl.useProgram(null);
      gl.deleteProgram(program);
    },
  };
}
