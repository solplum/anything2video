import {DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, SRGBColorSpace} from 'three';

const SIZE = 256;
const SURFACES = {
  clay:    {seed: 17, repeat: 1.00, contrast: 16, bump: 0.24},
  plaster: {seed: 41, repeat: 0.95, contrast: 27, bump: 0.44},
  asphalt: {seed: 83, repeat: 0.68, contrast: 60, bump: 0.65},
  wood:    {seed: 53, repeat: 0.56, contrast: 42, bump: 0.23},
};

export type SurfaceKind = keyof typeof SURFACES;

function hash(x: number, y: number, seed: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 0xffffffff;
}

// Wrap lattice indices, not the interpolated result, so gradients meet at every tile edge.
function noise(u: number, v: number, nx: number, ny: number, seed: number) {
  const x = u * nx;
  const y = v * ny;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const sx = a * a * (3 - 2 * a);
  const sy = b * b * (3 - 2 * b);
  const row = (k: number) => hash(i, k, seed) * (1 - sx) + hash((i + 1) % nx, k, seed) * sx;
  return row(j) * (1 - sy) + row((j + 1) % ny) * sy;
}

function tile(data: Uint8Array, repeat: number, srgb = false) {
  const texture = new DataTexture(data, SIZE, SIZE, RGBAFormat);
  if (srgb) texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.setScalar(repeat);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

const SURFACE_BYTES_CACHE = new Map<SurfaceKind, {albedo: Uint8Array; relief: Uint8Array}>();

export function createSurface(kind: SurfaceKind) {
  const {seed, repeat, contrast, bump} = SURFACES[kind];
  let cached = SURFACE_BYTES_CACHE.get(kind);
  if (!cached) {
    const albedo = new Uint8Array(SIZE * SIZE * 4);
    const relief = new Uint8Array(albedo.length);
    for (let y = 0; y < SIZE; y++) {
      const v = y / SIZE;
      for (let x = 0; x < SIZE; x++) {
        const u = x / SIZE;
        const wash = noise(u, v, 5, 5, seed) - 0.5;
        const grain = noise(u, v, 82, 82, seed + 1) - 0.5;
        const grit = noise(u, v, 192, 192, seed + 2) - 0.5;
        let h = wash * 0.45 + grain * 0.55 + grit * 0.65;
        if (kind === 'wood') {
          const wave = noise(u, v, 3, 6, seed + 3);
          const rings = Math.sin(2 * Math.PI * (v * 16 + wave * 0.85 + wash * 0.36));
          h = 0.22 * rings + 0.9 * (noise(u, v, 10, 144, seed) - 0.5) + grit * 0.25;
        } else if (kind === 'asphalt') {
          h = grain + grit * 0.85 + wash * 0.32;
        } else if (kind === 'plaster') {
          h += 0.32 * (noise(u, v, 28, 28, seed + 3) - 0.5) - Math.max(0, -grit - 0.24);
        }
        const offset = (y * SIZE + x) * 4;
        const tint = Math.min(255, Math.round(255 - contrast * (0.55 - h)));
        albedo[offset] = tint;
        albedo[offset + 1] = tint;
        albedo[offset + 2] = kind === 'wood' ? tint - 8 : tint;
        albedo[offset + 3] = 255;
        // Three reads bump from red and roughness from green in linear space.
        relief[offset] = Math.round(128 + 112 * h);
        relief[offset + 1] = Math.round(232 - 21 * h);
        relief[offset + 2] = 0;
        relief[offset + 3] = 255;
      }
    }
    cached = {albedo, relief};
    SURFACE_BYTES_CACHE.set(kind, cached);
  }
  const bumpMap = tile(cached.relief, repeat);
  return {map: tile(cached.albedo, repeat, true), bumpMap, roughnessMap: bumpMap, bumpScale: bump};
}
