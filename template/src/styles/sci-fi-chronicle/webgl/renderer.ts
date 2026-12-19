import {cancelRender} from 'remotion';
import {mulberry32} from '../../../core';
import {fragment, vertex, type Material} from './glsl/program';
import {TUNABLES as FIELD} from './glsl/sphere';

const TUNABLES = {seed: 2035};

type Pass = Material | 'space';
export type Uniforms = Record<string, number | [number, number] | [number, number, number]>;

function link(gl: WebGL2RenderingContext, pass: Pass) {
  const program = gl.createProgram();
  if (!program) throw new Error(`Cannot allocate ${pass} program`);
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment(pass)]] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error(`Cannot allocate ${pass} shader`);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(`${pass} shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`${pass} program link failed: ${gl.getProgramInfoLog(program)}`);
  }
  return program;
}

function createRenderer() {
  const buffer = document.createElement('canvas');
  const gl = buffer.getContext('webgl2', {
    alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('sci-fi-chronicle requires WebGL2');
  gl.disable(gl.DITHER);
  const programs = new Map<Pass, WebGLProgram>();
  const size = FIELD.noiseSize;
  const rng = mulberry32(TUNABLES.seed);
  const voxels = new Uint8Array(size ** 3 * 3);
  for (let i = 0; i < voxels.length; i++) voxels[i] = rng() * 256;
  const texture = gl.createTexture();
  if (!texture) throw new Error('Cannot allocate noise volume');
  gl.bindTexture(gl.TEXTURE_3D, texture);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGB8, size, size, size, 0, gl.RGB, gl.UNSIGNED_BYTE, voxels);

  return (target: HTMLCanvasElement, pass: Pass, uniforms: Uniforms, composite: GlobalCompositeOperation = 'copy') => {
    const {width, height} = target;
    // Keep the high-water dimensions so interleaving large and small orbs never reallocates the buffer.
    if (width > buffer.width) buffer.width = width;
    if (height > buffer.height) buffer.height = height;
    gl.viewport(0, 0, width, height);
    const program = programs.get(pass) ?? link(gl, pass);
    programs.set(pass, program);
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, 'resolution'), width, height);
    for (const [name, value] of Object.entries(uniforms)) {
      const loc = gl.getUniformLocation(program, name);
      if (typeof value === 'number') gl.uniform1f(loc, value);
      else if (value.length === 2) gl.uniform2fv(loc, value);
      else gl.uniform3fv(loc, value);
    }
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const ctx = target.getContext('2d', {willReadFrequently: false});
    if (!ctx) throw new Error('Cannot allocate 2D destination');
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = composite;
    ctx.drawImage(buffer, 0, buffer.height - height, width, height, 0, 0, width, height);
    const error = gl.getError();
    if (error !== gl.NO_ERROR || gl.isContextLost() || ctx.isContextLost()) {
      throw new Error(`sci-fi-chronicle ${pass} draw failed (GL ${error}, ${width}×${height})`);
    }
  };
}

let renderer: ReturnType<typeof createRenderer> | undefined;

// Synchronous layout effects finish the copy before paint. No asynchronous assets or render handles.
export function draw(
  target: HTMLCanvasElement,
  pass: Pass,
  uniforms: Uniforms,
  composite: GlobalCompositeOperation = 'copy',
) {
  try {
    renderer ??= createRenderer();
    renderer(target, pass, uniforms, composite);
  } catch (error) {
    cancelRender(error instanceof Error ? error : new Error(String(error)));
    throw error;
  }
}
