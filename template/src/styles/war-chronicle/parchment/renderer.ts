import type {CameraState} from '../../../core';
import {CHRONICLE_COLORS as C} from '../palette';
import {TUNABLES} from '../tunables';
import {fragment, vertex} from './shader';
import {maskBounds, rasterize, type Terrain} from './terrainMask';

const {paper, lamp, relief} = TUNABLES;

function link(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) throw new Error('Chronicle WebGL2 program allocation failed');
  try {
    for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(kind);
      if (!shader) throw new Error('Chronicle shader allocation failed');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error(`Chronicle shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
      }
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`Chronicle shader link failed: ${gl.getProgramInfoLog(program)}`);
    }
    return program;
  } catch (error) {
    gl.deleteProgram(program);
    throw error;
  }
}

function createSharedRenderer() {
  const buffer = document.createElement('canvas');
  const gl = buffer.getContext('webgl2', {
    alpha: false, antialias: false, stencil: false, depth: false, preserveDrawingBuffer: true,
  });
  if (!gl) throw new Error('ChronicleMapStage requires WebGL2');
  const program = link(gl);
  const texture = gl.createTexture();
  if (!texture) {
    gl.deleteProgram(program);
    throw new Error('Chronicle terrain texture allocation failed');
  }
  gl.useProgram(program);
  gl.disable(gl.DITHER);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const maxSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const color = (name: string, hex: string) => {
    const v = parseInt(hex.slice(1), 16);
    gl.uniform3f(uniform(name), (v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255);
  };
  color('landColor', C.lowland);
  color('seaColor', C.ocean);
  color('highland', C.highland);
  gl.uniform1i(uniform('terrain'), 0);
  gl.uniform1ui(uniform('seed'), paper.seed);
  gl.uniform4f(uniform('paper'), paper.cloudScale, paper.cloudAmount, paper.fiberScale, paper.fiberAmount);
  gl.uniform3f(uniform('patina'), paper.oxidation, paper.grain, paper.dither);
  gl.uniform4f(uniform('relief'), relief.strength, relief.valleyGain, relief.contourCount, relief.contourOpacity);
  const focus = uniform('camera');
  const lighting = uniform('lamp');
  const haze = uniform('smoke');
  const resolution = uniform('resolution');
  const mask = uniform('mask');
  let lastTerrain: Terrain | undefined;
  let lastBounds = '';

  return {
    isLost: () => gl.isContextLost(),
    draw(target: HTMLCanvasElement, frame: number, camera: CameraState, terrain: Terrain) {
      const {width, height} = target;
      if (width <= 0 || height <= 0) return;
      if (buffer.width !== width) buffer.width = width;
      if (buffer.height !== height) buffer.height = height;
      const bounds = maskBounds(camera, width, height, maxSize);
      const key = JSON.stringify(bounds);
      if (terrain !== lastTerrain || key !== lastBounds) {
        const source = rasterize(terrain, bounds);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform3f(mask, bounds.x, bounds.y, bounds.scale);
        lastTerrain = terrain;
        lastBounds = key;
      }
      const [a, b] = lamp.flickerPeriods;
      const flicker = (Math.sin(frame * 2 * Math.PI / a) + Math.sin(frame * 2 * Math.PI / b)) / 2;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform4f(focus, camera.cx, camera.cy, 1 / camera.zoom, -(camera.rot ?? 0) * Math.PI / 180);
      gl.uniform4f(lighting, ...lamp.center, lamp.intensity + lamp.flickerAmplitude * flicker, lamp.vignette);
      gl.uniform2f(haze, frame / 680, lamp.haze);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
      const error = gl.getError();
      if (error !== gl.NO_ERROR || gl.isContextLost()) {
        throw new Error(`Chronicle WebGL2 draw failed at frame ${frame} (GL ${error})`);
      }
      const ctx = target.getContext('2d', {alpha: false, willReadFrequently: true});
      if (!ctx) throw new Error('ChronicleMapStage requires a 2D destination canvas');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(buffer, 0, 0);
    },
  };
}

let sharedRenderer: ReturnType<typeof createSharedRenderer> | undefined;

export function drawParchment(target: HTMLCanvasElement, frame: number, camera: CameraState, terrain: Terrain) {
  if (sharedRenderer?.isLost()) {
    sharedRenderer = undefined;
    throw new Error('ChronicleMapStage lost its WebGL2 context');
  }
  sharedRenderer ??= createSharedRenderer();
  sharedRenderer.draw(target, frame, camera, terrain);
}
