import type {CameraState} from '../../../core';
import {TUNABLES as T} from '../tunables';

type Line = {d: string; width: number};
export type Terrain = {
  land: string;
  polygons: {d: string; elevation: number}[];
  ridges: Line[];
  rivers: Line[];
};

// Snap the padded viewport outwards on a world grid. Identical world points land on
// identical texels even when a cut, a rotation or a seek changes the covered tiles.
export function maskBounds(camera: CameraState, width: number, height: number, maxSize: number) {
  const {cx, cy, zoom, rot = 0} = camera;
  const angle = rot * Math.PI / 180;
  const c = Math.abs(Math.cos(angle));
  const s = Math.abs(Math.sin(angle));
  const rx = (width * c + height * s) / (2 * zoom);
  const ry = (height * c + width * s) / (2 * zoom);
  const tile = 512;
  const limit = Math.min(4096, maxSize) - 2 * tile;
  const scale = 2 ** Math.min(2, Math.floor(Math.log2(limit / (2 * Math.max(rx, ry)))));
  const floor = (v: number) => tile * Math.floor((v * scale - 24) / tile);
  const ceil = (v: number) => -floor(-v);
  const x = floor(cx - rx);
  const y = floor(cy - ry);
  return {x, y, scale, width: ceil(cx + rx) - x, height: ceil(cy + ry) - y};
}

type BBox = readonly [minX: number, minY: number, maxX: number, maxY: number];
type CompiledEntry = {path: Path2D; bbox: BBox};
type CompiledTerrain = {
  land: Path2D;
  polygons: Array<CompiledEntry & {elevation: number}>;
  ridges: Array<CompiledEntry & {width: number}>;
  rivers: Array<CompiledEntry & {width: number}>;
};

const compiledTerrains = new WeakMap<Terrain, CompiledTerrain>();

function pathBBox(d: string, pad = 0): BBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const nums = d.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi);
  if (!nums || nums.length < 2) return [-Infinity, -Infinity, Infinity, Infinity];
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = Number(nums[i]);
    const y = Number(nums[i + 1]);
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return [minX - pad, minY - pad, maxX + pad, maxY + pad];
}

function getCompiledTerrain(terrain: Terrain): CompiledTerrain {
  const cached = compiledTerrains.get(terrain);
  if (cached) return cached;
  const compiled: CompiledTerrain = {
    land: new Path2D(terrain.land),
    polygons: terrain.polygons.map(({d, elevation}) => ({path: new Path2D(d), bbox: pathBBox(d, 2), elevation})),
    ridges: terrain.ridges.map(({d, width}) => ({path: new Path2D(d), bbox: pathBBox(d, width * 2.5), width})),
    rivers: terrain.rivers.map(({d, width}) => ({path: new Path2D(d), bbox: pathBBox(d, width * 5.5), width})),
  };
  compiledTerrains.set(terrain, compiled);
  return compiled;
}

function intersects(b: BBox, wx0: number, wy0: number, wx1: number, wy1: number): boolean {
  return b[2] >= wx0 && b[0] <= wx1 && b[3] >= wy0 && b[1] <= wy1;
}

export function rasterize(terrain: Terrain, bounds: ReturnType<typeof maskBounds>) {
  const {width, height, x, y, scale} = bounds;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', {alpha: false, willReadFrequently: true});
  if (!ctx) throw new Error('Chronicle terrain mask requires a 2D canvas context');
  ctx.setTransform(scale, 0, 0, scale, -x, -y);
  ctx.lineJoin = ctx.lineCap = 'round';
  const compiled = getCompiledTerrain(terrain);
  const wx0 = x / scale;
  const wy0 = y / scale;
  const wx1 = (x + width) / scale;
  const wy1 = (y + height) / scale;

  // Screen blends independent channels on opaque black: land, relief, river valley.
  // Regional bands are ordered, so a lower band can replace a higher one.
  for (const {path, bbox, elevation} of compiled.polygons) {
    if (!intersects(bbox, wx0, wy0, wx1, wy1)) continue;
    ctx.fillStyle = `rgb(0,${Math.round(255 * elevation)},0)`;
    ctx.fill(path);
  }
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = '#00ff00';
  for (const {path, bbox, width: span} of compiled.ridges) {
    if (!intersects(bbox, wx0, wy0, wx1, wy1)) continue;
    for (let i = 12; i > 0; i--) {
      ctx.lineWidth = span * (i / 5);
      ctx.globalAlpha = T.relief.ridgeGain * (13 - i) / 52;
      ctx.stroke(path);
    }
  }
  ctx.strokeStyle = '#0000ff';
  for (const {path, bbox, width: span} of compiled.rivers) {
    if (!intersects(bbox, wx0, wy0, wx1, wy1)) continue;
    for (let i = 5; i > 0; i--) {
      ctx.lineWidth = span * i;
      ctx.globalAlpha = (6 - i) / 10;
      ctx.stroke(path);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff0000';
  ctx.fill(compiled.land);
  return canvas;
}
