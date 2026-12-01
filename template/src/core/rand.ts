export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashSeed(...parts: Array<string | number>): number {
  let h = 2166136261;
  for (const part of parts) {
    if (typeof part === 'number') {
      const n = Math.floor(part * 1000003) | 0;
      h ^= n & 0xff;
      h = Math.imul(h, 16777619);
      h ^= (n >> 8) & 0xff;
      h = Math.imul(h, 16777619);
      h ^= (n >> 16) & 0xff;
      h = Math.imul(h, 16777619);
      h ^= (n >> 24) & 0xff;
      h = Math.imul(h, 16777619);
    } else {
      for (let i = 0; i < part.length; i++) {
        h ^= part.charCodeAt(i);
        h = Math.imul(h, 16777619);
      }
    }
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return h >>> 0;
}

export function randBetween(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

export function jitter(seed: number, amp: number): number {
  const f = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  const frac = f - Math.floor(f);
  return (frac - 0.5) * 2 * amp;
}
