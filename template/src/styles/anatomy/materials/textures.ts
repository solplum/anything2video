import {DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping} from 'three';
import {TUNABLES} from '../tunables';

const {bench, perlage, geneva, textures, ao} = TUNABLES;
const tau = 2 * Math.PI;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function smooth(a: number, b: number, value: number) {
  const t = clamp((value - a) / (b - a));
  return t * t * (3 - 2 * t);
}

type Pixel = (u: number, v: number) => [number, number, number, number?];

const BYTE_CACHE = new Map<string, Uint8Array>();

function buildDataTexture(data: Uint8Array, size: number, tile = false) {
  const map = new DataTexture(data, size, size);
  if (tile) map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export function texture(size: number, pixel: Pixel, tile = false) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 1] = pixel((x + 0.5) / size, v);
      const i = 4 * (y * size + x);
      data[i] = Math.round(clamp(r) * 255);
      data[i + 1] = Math.round(clamp(g) * 255);
      data[i + 2] = Math.round(clamp(b) * 255);
      data[i + 3] = Math.round(clamp(a) * 255);
    }
  }
  return buildDataTexture(data, size, tile);
}

function cachedTexture(key: string, size: number, fill: (data: Uint8Array, size: number) => void, tile = false) {
  let data = BYTE_CACHE.get(key);
  if (!data) {
    data = new Uint8Array(size * size * 4);
    fill(data, size);
    BYTE_CACHE.set(key, data);
  }
  return buildDataTexture(data, size, tile);
}

function grain(x: number, y: number) {
  let h = Math.imul(Math.floor(x), 1597334677) ^ Math.imul(Math.floor(y), 3812015801) ^ textures.seed;
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296 - 0.5;
}

function brush(u: number, v: number) {
  const row = v * textures.metalSize;
  return 0.52 * grain(0, row) + 0.32 * grain(6 * u, row) + 0.16 * grain(64 * u, row);
}

// ExtrudeGeometry caps have world-space UVs. Keep a whole, even number of rows per tile.
const cells = 2 * Math.round(1 / (4 * perlage.radius * (1 - perlage.overlap)));
const mill: Pixel = (u, v) => {
  const row = Math.floor((v + perlage.radius) * cells);
  // The last overlapping pass cuts away the previous pass.
  for (let j = row; j >= row - 1; j--) {
    const y = v - j / cells;
    const offset = (j & 1) * 0.5;
    const x = u - (Math.floor((u + perlage.radius) * cells - offset) + offset) / cells;
    const span = Math.sqrt(Math.max(0, perlage.radius ** 2 - y * y));
    const dx = x < -span ? x + 1 / cells : x;
    const r = Math.sqrt(dx * dx + y * y) / perlage.radius;
    if (r > 1) continue;
    const sweep = Math.sin(2 * Math.atan2(y, dx) + 1.5 * r);
    const groove = Math.sin(tau * perlage.grooves * r);
    return [0.46 + 0.26 * sweep + 0.14 * groove - 0.14 * r, 0.64 + 0.18 * sweep + 0.05 * groove, 0];
  }
  return [0.46, 0.66, 0];
};

const stripes: Pixel = (u, v) => {
  const x = (u * Math.round(1 / geneva.stripeWidth)) % 1;
  const wave = Math.cos(x * tau);
  const grind = Math.sin(tau * (v * geneva.microGrooves + 2 * (x - 0.5) ** 2));
  return [0.5 + 0.34 * wave + 0.08 * grind, 0.77 + 0.16 * wave + 0.06 * grind, 0];
};

const dial: Pixel = (u, v) => {
  const x = (2 * u - 1) * bench.radius;
  const y = (2 * v - 1) * bench.radius;
  const r = Math.sqrt(x * x + y * y);
  const ring = (radius: number) => 1 - smooth(0.003, 0.013, Math.abs(r - radius));
  let etch = 0.42 * ring(bench.dialRadius) + 0.32 * ring(bench.ticksRadius) + 0.2 * ring(bench.outerRadius);
  if (r > bench.ticksRadius - 0.26 && r < bench.ticksRadius) {
    const degree = Math.atan2(y, x) * 360 / tau;
    const tick = Math.round(degree);
    const cardinal = tick % 90 === 0;
    const major = tick % 5 === 0;
    const length = cardinal ? 0.245 : major ? 0.15 : 0.06;
    if (r > bench.ticksRadius - length) {
      const edge = Math.abs(degree - tick) * r * tau / 360;
      etch += (cardinal ? 0.85 : major ? 0.54 : 0.26) * (1 - smooth(0.002, major ? 0.014 : 0.009, edge));
    }
  }
  if (r > bench.ticksRadius && r < bench.outerRadius && r % 0.12 < 0.07) {
    etch += 0.27 * (1 - smooth(0.002, 0.011, Math.min(Math.abs(x), Math.abs(y))));
  }
  const contact = smooth(2.6, 3.09, r);
  const value = (0.09 + 0.09 * contact + 0.035 * brush(u, v) + etch) * (1 - 0.4 * smooth(3.95, 4.55, r));
  return [value, value, value];
};

function fillFromPixel(data: Uint8Array, size: number, pixel: Pixel) {
  for (let y = 0; y < size; y++) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 1] = pixel((x + 0.5) / size, v);
      const i = 4 * (y * size + x);
      data[i] = Math.round(clamp(r) * 255);
      data[i + 1] = Math.round(clamp(g) * 255);
      data[i + 2] = Math.round(clamp(b) * 255);
      data[i + 3] = Math.round(clamp(a) * 255);
    }
  }
}

export const factories = {
  brushed: () => cachedTexture('brushed', textures.metalSize, (data, size) => {
    for (let y = 0; y < size; y++) {
      const row = ((y + 0.5) / size) * textures.metalSize;
      const baseGrain = 0.52 * grain(0, row);
      for (let x = 0; x < size; x++) {
        const u = (x + 0.5) / size;
        const line = baseGrain + 0.32 * grain(6 * u, row) + 0.16 * grain(64 * u, row);
        const i = 4 * (y * size + x);
        data[i] = Math.round(clamp(0.5 + line) * 255);
        data[i + 1] = Math.round(clamp(0.81 + 0.36 * line) * 255);
        data[i + 2] = 0;
        data[i + 3] = 255;
      }
    }
  }, true),
  turned: () => cachedTexture('turned', textures.ornamentSize, (data, size) => {
    for (let y = 0; y < size; y++) {
      const dy = 2 * ((y + 0.5) / size) - 1;
      for (let x = 0; x < size; x++) {
        const dx = 2 * ((x + 0.5) / size) - 1;
        const r = Math.sqrt(dx * dx + dy * dy);
        const groove = Math.sin(tau * r * 96);
        const arc = Math.cos(2 * Math.atan2(dy, dx));
        const i = 4 * (y * size + x);
        data[i] = Math.round(clamp(0.5 + 0.18 * groove + 0.12 * arc) * 255);
        data[i + 1] = Math.round(clamp(0.78 + 0.12 * arc + 0.08 * groove) * 255);
        data[i + 2] = 0;
        data[i + 3] = 255;
      }
    }
  }),
  perlage: () => cachedTexture('perlage', textures.ornamentSize, (data, size) => {
    for (let py = 0; py < size; py++) {
      const v = (py + 0.5) / size;
      const row = Math.floor((v + perlage.radius) * cells);
      for (let px = 0; px < size; px++) {
        const u = (px + 0.5) / size;
        let rVal = 0.46;
        let gVal = 0.66;
        for (let j = row; j >= row - 1; j--) {
          const y = v - j / cells;
          const offset = (j & 1) * 0.5;
          const x = u - (Math.floor((u + perlage.radius) * cells - offset) + offset) / cells;
          const span = Math.sqrt(Math.max(0, perlage.radius ** 2 - y * y));
          const dx = x < -span ? x + 1 / cells : x;
          const r = Math.sqrt(dx * dx + y * y) / perlage.radius;
          if (r > 1) continue;
          const sweep = Math.sin(2 * Math.atan2(y, dx) + 1.5 * r);
          const groove = Math.sin(tau * perlage.grooves * r);
          rVal = 0.46 + 0.26 * sweep + 0.14 * groove - 0.14 * r;
          gVal = 0.64 + 0.18 * sweep + 0.05 * groove;
          break;
        }
        const i = 4 * (py * size + px);
        data[i] = Math.round(clamp(rVal) * 255);
        data[i + 1] = Math.round(clamp(gVal) * 255);
        data[i + 2] = 0;
        data[i + 3] = 255;
      }
    }
  }, true),
  geneva: () => cachedTexture('geneva', textures.ornamentSize, (data, size) => {
    const stripeCount = Math.round(1 / geneva.stripeWidth);
    const vScale = geneva.microGrooves;
    for (let py = 0; py < size; py++) {
      const vGroove = ((py + 0.5) / size) * vScale;
      for (let px = 0; px < size; px++) {
        const u = (px + 0.5) / size;
        const x = (u * stripeCount) % 1;
        const wave = Math.cos(x * tau);
        const xm = x - 0.5;
        const grind = Math.sin(tau * (vGroove + 2 * xm * xm));
        const i = 4 * (py * size + px);
        data[i] = Math.round(clamp(0.5 + 0.34 * wave + 0.08 * grind) * 255);
        data[i + 1] = Math.round(clamp(0.77 + 0.16 * wave + 0.06 * grind) * 255);
        data[i + 2] = 0;
        data[i + 3] = 255;
      }
    }
  }, true),
  dial: () => cachedTexture('dial', bench.textureSize, (data, size) => {
    const ring = (r: number, radius: number) => 1 - smooth(0.003, 0.013, Math.abs(r - radius));
    const ticksR = bench.ticksRadius;
    const outerR = bench.outerRadius;
    const dialR = bench.dialRadius;
    const benchR = bench.radius;
    const metalSize = textures.metalSize;
    for (let py = 0; py < size; py++) {
      const v = (py + 0.5) / size;
      const y = (2 * v - 1) * benchR;
      const y2 = y * y;
      const absY = Math.abs(y);
      const row = v * metalSize;
      const baseGrain = 0.52 * grain(0, row);
      for (let px = 0; px < size; px++) {
        const u = (px + 0.5) / size;
        const x = (2 * u - 1) * benchR;
        const r = Math.sqrt(x * x + y2);
        let etch = 0.42 * ring(r, dialR) + 0.32 * ring(r, ticksR) + 0.2 * ring(r, outerR);
        if (r > ticksR - 0.26 && r < ticksR) {
          const degree = (Math.atan2(y, x) * 360) / tau;
          const tick = Math.round(degree);
          const cardinal = tick % 90 === 0;
          const major = tick % 5 === 0;
          const length = cardinal ? 0.245 : major ? 0.15 : 0.06;
          if (r > ticksR - length) {
            const edge = (Math.abs(degree - tick) * r * tau) / 360;
            etch += (cardinal ? 0.85 : major ? 0.54 : 0.26) * (1 - smooth(0.002, major ? 0.014 : 0.009, edge));
          }
        }
        if (r > ticksR && r < outerR && r % 0.12 < 0.07) {
          etch += 0.27 * (1 - smooth(0.002, 0.011, Math.min(Math.abs(x), absY)));
        }
        const contact = smooth(2.6, 3.09, r);
        const br = baseGrain + 0.32 * grain(6 * u, row) + 0.16 * grain(64 * u, row);
        const val = Math.round(clamp((0.09 + 0.09 * contact + 0.035 * br + etch) * (1 - 0.4 * smooth(3.95, 4.55, r))) * 255);
        const i = 4 * (py * size + px);
        data[i] = val;
        data[i + 1] = val;
        data[i + 2] = val;
        data[i + 3] = 255;
      }
    }
  }),
  ao: () => cachedTexture('ao', textures.aoSize, (data, size) => fillFromPixel(data, size, (u, v) => {
    const d = 4 * ((u - 0.5) ** 2 + (v - 0.5) ** 2);
    return [1, 1, 1, ao.coreOpacity * Math.exp(-9 * d) + ao.outerOpacity * (1 - smooth(0, 1, d))];
  })),
};
