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

export function rasterize(terrain: Terrain, bounds: ReturnType<typeof maskBounds>) {
  const {width, height, x, y, scale} = bounds;
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', {alpha: false, willReadFrequently: true});
  if (!ctx) throw new Error('Chronicle terrain mask requires a 2D canvas context');
  ctx.setTransform(scale, 0, 0, scale, -x, -y);
  ctx.lineJoin = ctx.lineCap = 'round';

  // Screen blends independent channels on opaque black: land, relief, river valley.
  // Regional bands are ordered, so a lower band can replace a higher one.
  for (const {d, elevation} of terrain.polygons) {
    ctx.fillStyle = `rgb(0,${Math.round(255 * elevation)},0)`;
    ctx.fill(new Path2D(d));
  }
  ctx.globalCompositeOperation = 'screen';
  ctx.strokeStyle = '#00ff00';
  for (const {d, width: span} of terrain.ridges) {
    const path = new Path2D(d);
    for (let i = 12; i > 0; i--) {
      ctx.lineWidth = span * (i / 5);
      ctx.globalAlpha = T.relief.ridgeGain * (13 - i) / 52;
      ctx.stroke(path);
    }
  }
  ctx.strokeStyle = '#0000ff';
  for (const {d, width: span} of terrain.rivers) {
    const path = new Path2D(d);
    for (let i = 5; i > 0; i--) {
      ctx.lineWidth = span * i;
      ctx.globalAlpha = (6 - i) / 10;
      ctx.stroke(path);
    }
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ff0000';
  ctx.fill(new Path2D(terrain.land));
  return canvas;
}
