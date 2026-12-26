import React, {useLayoutEffect, useRef} from 'react';
import {Subtitles, useFilm} from '../../../core';
import {fullScreen, grainFragment, light, seeds} from './light';

type Values = number | readonly number[];
type Uniforms = Record<string, Values>;
type Grid = readonly [columns: number, rows: number];
export interface ParticleLayer {
  vertex: string;
  fragment: string;
  uniforms: Uniforms;
  grid?: Grid;
  instances?: number;
  grains?: number;
}

export function particleCloud(count: number, body: string, uniforms: Uniforms): ParticleLayer {
  return {grains: count, vertex: seeds + body, fragment: grainFragment, uniforms};
}

export interface ParticleShot {
  /** Focus in world coordinates, zoom, and roll in radians. */
  camera: readonly [x: number, y: number, zoom: number, roll: number];
  layers: ParticleLayer[];
}

const integrate = `
uniform sampler2D image;
uniform float weight;
in vec2 uv;
out vec4 color;
void main(){ color=texture(image,uv)*weight; }
`;

const develop = `
uniform sampler2D image;
in vec2 uv;
out vec4 color;
vec3 diffuse(float level){
  // Offset taps suppress the square footprint of the coarsest bloom levels.
  vec2 d=exp2(level)*.51/size;
  return .25*(textureLod(image,uv+d,level).rgb+textureLod(image,uv-d,level).rgb+
              textureLod(image,uv+vec2(d.x,-d.y),level).rgb+textureLod(image,uv+vec2(-d.x,d.y),level).rgb);
}
void main(){
  vec3 x=textureLod(image,uv,0.).rgb;
  x+=.046*diffuse(1.)+.025*diffuse(2.)+.024*diffuse(3.)+.024*diffuse(4.)+.023*diffuse(5.);
  x*=1.-.62*dot(uv-.5,uv-.5);
  vec3 tone=sqrt(x/(1.+x))*(1.055-.055/(1.+8.*x));
  uint i=uint(gl_FragCoord.x)+uint(gl_FragCoord.y)*uint(size.x);
  color=vec4(tone+(rand(i)-.5)*1.7/255.,1.);
}
`;

function createLens(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {antialias: false, alpha: false, preserveDrawingBuffer: true});
  if (!gl || !gl.getExtension('EXT_color_buffer_float')) {
    throw new Error('particle-echo requires WebGL 2 with floating-point render targets. Enable ANGLE.');
  }
  const {width, height} = canvas;
  gl.viewport(0, 0, width, height);
  gl.disable(gl.DITHER);
  const programs = new Map<string, WebGLProgram>();
  const meshes = new Map<string, WebGLBuffer>();
  const allocate = (levels: number, depth = false) => {
    const image = gl.createTexture();
    const frame = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, image);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, width, height);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, image, 0);
    const z = depth ? gl.createRenderbuffer() : null;
    if (z) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, z);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    }
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
      throw new Error('Incomplete particle-echo framebuffer');
    return {image, frame, z};
  };
  const sample = allocate(1, true);
  const film = allocate(6);

  const program = (vertex: string, fragment: string) => {
    const key = vertex + '\n' + fragment;
    const cached = programs.get(key);
    if (cached) return cached;
    const result = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, '#version 300 es\n' + light + src);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        throw new Error('particle-echo shader: ' + gl.getShaderInfoLog(shader));
      }
      gl.attachShader(result, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(result);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS))
      throw new Error('particle-echo link: ' + gl.getProgramInfoLog(result));
    programs.set(key, result);
    return result;
  };

  const bindGrid = ([x, y]: Grid) => {
    const key = x + 'x' + y;
    const cached = meshes.get(key);
    if (cached) return gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cached);
    const indices = new Uint32Array(x * y * 6);
    let p = 0;
    for (let i = 0; i < y; i++)
      for (let j = 0; j < x; j++) {
        const a = i * (x + 1) + j,
          b = a + x + 1;
        indices[p++] = a;
        indices[p++] = b;
        indices[p++] = a + 1;
        indices[p++] = a + 1;
        indices[p++] = b;
        indices[p++] = b + 1;
      }
    const buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    meshes.set(key, buffer);
  };

  const render = ({vertex, fragment, uniforms, grid, instances = 1, grains}: ParticleLayer) => {
    const p = program(vertex, fragment);
    gl.useProgram(p);
    gl.uniform2f(gl.getUniformLocation(p, 'size'), width, height);
    for (const [key, value] of Object.entries(uniforms)) {
      const location = gl.getUniformLocation(p, key);
      if (typeof value === 'number') gl.uniform1f(location, value);
      else if (value.length === 2) gl.uniform2f(location, value[0], value[1]);
      else if (value.length === 3) gl.uniform3f(location, value[0], value[1], value[2]);
      else if (value.length === 4) gl.uniform4f(location, value[0], value[1], value[2], value[3]);
      else throw new Error('Invalid particle-echo uniform ' + key);
    }
    if (grid) {
      bindGrid(grid);
      gl.uniform2i(gl.getUniformLocation(p, 'grid'), grid[0], grid[1]);
      gl.drawElementsInstanced(gl.TRIANGLES, grid[0] * grid[1] * 6, gl.UNSIGNED_INT, 0, instances);
    } else if (grains !== undefined) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.drawArrays(gl.POINTS, 0, grains);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };

  gl.blendFunc(gl.ONE, gl.ONE);
  return {
    draw(shots: ParticleShot[]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, film.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const shot of shots) {
        const [x, y, zoom, roll] = shot.camera;
        const lens = [x, y, zoom * Math.cos(roll), zoom * Math.sin(roll)];
        gl.bindFramebuffer(gl.FRAMEBUFFER, sample.frame);
        gl.enable(gl.DEPTH_TEST);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        for (const layer of shot.layers) render({...layer, uniforms: {...layer.uniforms, lens}});
        gl.disable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, film.frame);
        gl.bindTexture(gl.TEXTURE_2D, sample.image);
        gl.enable(gl.BLEND);
        render({vertex: fullScreen, fragment: integrate, uniforms: {weight: 1 / shots.length}});
        gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, film.image);
      gl.generateMipmap(gl.TEXTURE_2D);
      render({vertex: fullScreen, fragment: develop, uniforms: {}});
      const error = gl.getError();
      if (error !== gl.NO_ERROR) throw new Error('particle-echo draw failed, WebGL error ' + error);
    },
    dispose() {
      for (const p of programs.values()) gl.deleteProgram(p);
      for (const b of meshes.values()) gl.deleteBuffer(b);
      for (const {z, image, frame} of [sample, film]) {
        gl.deleteTexture(image);
        gl.deleteFramebuffer(frame);
        if (z) gl.deleteRenderbuffer(z);
      }
    },
  };
}

export interface ParticleStageProps {
  /** A pure shot evaluated at a fractional 1-based frame. No previous frame is read. */
  shot: (frame: number) => ParticleShot;
  samples?: number;
  shutter?: number;
}

export const ParticleStage: React.FC<ParticleStageProps> = ({shot, samples = 1, shutter = 0.28}) => {
  const {frame, width, safeBottom} = useFilm();
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<ReturnType<typeof createLens> | null>(null);
  useLayoutEffect(() => {
    const eye = createLens(canvas.current!);
    renderer.current = eye;
    return () => eye.dispose();
  }, [width, safeBottom]);
  useLayoutEffect(() => {
    if (!Number.isInteger(samples) || samples < 1 || !Number.isFinite(shutter) || shutter < 0 || shutter > 1) {
      throw new Error('particle-echo expects a positive sample count and a shutter interval in [0,1]');
    }
    const exposure = Array.from({length: samples}, (_, i) =>
      shot(Math.max(1, frame + shutter * ((i + 0.5) / samples - 0.5))),
    );
    renderer.current!.draw(exposure);
  }, [frame, shot, samples, shutter, width, safeBottom]);
  return <canvas ref={canvas} width={width} height={safeBottom} style={{display: 'block'}} />;
};

export const ECHO_COLORS = {
  void: '#000000',
  bandBg: '#030406',
  text: '#e5eaf2',
  silver: '#d0e6ff',
  ivory: '#fffcf1',
  frost: '#75a7f2',
  gold: '#ff9e3c',
  amber: '#ff550c',
  accentGold: '#ffc472',
  accentIce: '#d2eafa',
  borderBronze: '#574633',
} as const;

export const EchoSubtitles = () => (
  <Subtitles
    theme={{
      bandBg: ECHO_COLORS.bandBg,
      textColor: ECHO_COLORS.text,
      accentColor: ECHO_COLORS.accentGold,
      accent2Color: ECHO_COLORS.accentIce,
      borderTop: `1px solid ${ECHO_COLORS.borderBronze}`,
    }}
  />
);
