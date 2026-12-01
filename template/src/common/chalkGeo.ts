const fract = (v: number): number => v - Math.floor(v);
export const geoHash = (n: number): number => fract(Math.sin(n * 127.1 + 311.7) * 43758.5453);
const geoJit = (s: number, a: number): number => (geoHash(s) - 0.5) * 2 * a;
const f1 = (v: number): string => (Math.round(v * 10) / 10).toFixed(1);

export const geoLine = (x1: number, y1: number, x2: number, y2: number, seed: number, wob = 5): string => {
  const s = seed;
  return (
    `M ${f1(x1 + geoJit(s, 2))} ${f1(y1 + geoJit(s + 1, 2))}` +
    ` Q ${f1((x1 + x2) / 2 + geoJit(s + 2, wob))} ${f1((y1 + y2) / 2 + geoJit(s + 3, wob))}` +
    ` ${f1(x2 + geoJit(s + 4, 2))} ${f1(y2 + geoJit(s + 5, 2))}`
  );
};

export const geoRect = (x: number, y: number, w: number, h: number, seed: number): string => {
  const s = seed;
  const corners: [number, number][] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
    [x + 4, y + 5],
  ];
  let d = `M ${f1(x + geoJit(s, 2))} ${f1(y + geoJit(s + 1, 2))}`;
  for (let i = 1; i < corners.length; i++) {
    const [ax, ay] = corners[i - 1];
    const [bx, by] = corners[i];
    d +=
      ` Q ${f1((ax + bx) / 2 + geoJit(s + i * 3, Math.min(4, w / 12)))} ${f1((ay + by) / 2 + geoJit(s + i * 3 + 1, Math.min(4, h / 12)))}` +
      ` ${f1(bx + geoJit(s + i * 5, 1.5))} ${f1(by + geoJit(s + i * 5 + 1, 1.5))}`;
  }
  return d;
};

export const geoCirc = (cx: number, cy: number, rx: number, ry: number, seed: number, turn = 1.12): string => {
  const s = seed;
  const n = 44;
  const t0 = -Math.PI * 0.6 + geoJit(s, 0.3);
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = t0 + (i / n) * turn * Math.PI * 2;
    const r = 1 + geoJit(s + i, 0.035) + 0.05 * (i / n);
    d += (i ? ' L ' : 'M ') + f1(cx + Math.cos(a) * rx * r) + ' ' + f1(cy + Math.sin(a) * ry * r);
  }
  return d;
};

export const geoArrow = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, head = 26): string => {
  const ang = Math.atan2(y2 - cy, x2 - cx);
  const a1 = ang + Math.PI * 0.82;
  const a2 = ang - Math.PI * 0.82;
  return (
    `M ${f1(x1)} ${f1(y1)} Q ${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}` +
    ` M ${f1(x2 + Math.cos(a1) * head)} ${f1(y2 + Math.sin(a1) * head)} L ${f1(x2)} ${f1(y2)}` +
    ` L ${f1(x2 + Math.cos(a2) * head)} ${f1(y2 + Math.sin(a2) * head)}`
  );
};

export const ChalkGeo = {line: geoLine, rect: geoRect, circ: geoCirc, arrow: geoArrow} as const;

const D_LEN_CACHE = new Map<string, number>();
export const dLen = (d: string): number => {
  const hit = D_LEN_CACHE.get(d);
  if (hit != null) return hit;
  const toks = d.match(/[MLQ]|-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/g) ?? [];
  let x = 0;
  let y = 0;
  let cmd = '';
  let len = 0;
  let i = 0;
  const num = (): number => Number(toks[i++]);
  while (i < toks.length) {
    const tk = toks[i];
    if (tk === 'M' || tk === 'L' || tk === 'Q') {
      cmd = tk;
      i++;
      continue;
    }
    if (cmd === 'M') {
      x = num();
      y = num();
      cmd = 'L';
    } else if (cmd === 'L') {
      const nx = num();
      const ny = num();
      len += Math.hypot(nx - x, ny - y);
      x = nx;
      y = ny;
    } else if (cmd === 'Q') {
      const qx = num();
      const qy = num();
      const nx = num();
      const ny = num();
      const px = x;
      const py = y;
      for (let k = 1; k <= 16; k++) {
        const u = k / 16;
        const iu = 1 - u;
        const ax = iu * iu * px + 2 * iu * u * qx + u * u * nx;
        const ay = iu * iu * py + 2 * iu * u * qy + u * u * ny;
        len += Math.hypot(ax - x, ay - y);
        x = ax;
        y = ay;
      }
    } else break;
  }
  D_LEN_CACHE.set(d, len);
  return len;
};

export const strHash = (s: string): string => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};
