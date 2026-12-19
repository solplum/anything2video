import {vertex, fragment} from './shaders';
import type {noirAperture, sampleBlinds, sampleGateWeave} from '../stageGeometry';

export type OpticalFrame = {
  width: number;
  height: number;
  frame: number;
  picture: ReturnType<typeof noirAperture>;
  weave: ReturnType<typeof sampleGateWeave>;
  light: ReturnType<typeof sampleBlinds>;
  incoming?: ReturnType<typeof sampleBlinds>;
  edge?: number;
};

export function createProjector(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('noir-cinema requires WebGL2. Check the ANGLE renderer.');
  const program = gl.createProgram();
  if (!program) throw new Error('noir-cinema could not allocate the optical program');
  const vao = gl.createVertexArray();
  const dispose = () => {
    gl.useProgram(null);
    gl.deleteVertexArray(vao);
    gl.deleteProgram(program);
  };
  try {
    if (!vao) throw new Error('noir-cinema could not allocate the fullscreen triangle');
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('noir-cinema could not allocate shader');
      try {
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(`noir-cinema shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
        }
        gl.attachShader(program, shader);
      } finally {
        gl.deleteShader(shader);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`noir-cinema shader link failed: ${gl.getProgramInfoLog(program)}`);
    }
    const location = (name: string) => {
      const uniform = gl.getUniformLocation(program, name);
      if (!uniform) throw new Error(`noir-cinema missing uniform ${name}`);
      return uniform;
    };
    const resolution = location('resolution');
    const aperture = location('aperture');
    const shift = location('weave');
    const blind = location('blind');
    const wipe = location('wipe');
    const time = location('frame');
    for (const flag of [gl.DITHER, gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST]) gl.disable(flag);

    const draw = ({width, height, frame, picture, weave, light, incoming = light, edge = -100}: OpticalFrame) => {
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(resolution, width, height);
      gl.uniform4f(aperture, 0, picture.top, picture.width, picture.height);
      gl.uniform2f(shift, weave.x, weave.y);
      gl.uniform3f(blind, light.nx, light.ny, light.offset);
      gl.uniform4f(wipe, incoming.nx, incoming.ny, incoming.offset, edge);
      gl.uniform1f(time, frame);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const error = gl.getError();
      if (error !== gl.NO_ERROR || gl.isContextLost()) {
        throw new Error(`noir-cinema WebGL2 failed at frame ${frame} (GL error ${error})`);
      }
    };
    return {draw, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
