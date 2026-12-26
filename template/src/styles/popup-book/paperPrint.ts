import {hashSeed, mulberry32} from '../../core';
import {hexToRgb, mixHex, POPUP_PALETTE, rgbaHex, rgbToHex, shadePaper} from './palette';

export type Point2D = readonly [number, number];

export interface CardBox {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly w: number;
  readonly h: number;
}

export interface PaperSheetOptions {
  readonly size?: number;
  readonly color?: string;
  readonly seed?: string | number;
  readonly fibres?: number;
  readonly mottle?: number;
  readonly grain?: number;
  readonly tooth?: number;
  readonly inclusions?: number;
  readonly direction?: number;
}

export interface AppliqueOptions {
  readonly depth?: number;
  readonly light?: readonly [number, number];
  readonly shadowColor?: string;
  readonly shadowAlpha?: number;
  readonly lipAlpha?: number;
  readonly lipColor?: string;
  readonly shadeAlpha?: number;
  readonly cutLip?: number;
  readonly felt?: number;
}

export interface PaintCardContext {
  readonly box: CardBox;
  readonly w: number;
  readonly h: number;
  readonly pxPerUnit: number;
  readonly ctx: CanvasRenderingContext2D;
  fill(color: string, shadeDelta?: number): void;
  draw(fn: (ctx: CanvasRenderingContext2D, box: CardBox) => void): void;
  layer(fn: (ctx: CanvasRenderingContext2D, box: CardBox) => void, opts?: AppliqueOptions): void;
}

export interface PrintCardOptions {
  readonly paint?: (p: PaintCardContext) => void;
  readonly baseColor?: string;
  readonly pxPerUnit?: number;
  readonly seed?: string | number;
  readonly sheet?: HTMLCanvasElement | null;
  readonly folds?: ReadonlyArray<'bottom' | 'top' | 'left' | 'right'>;
  readonly edgeWidth?: number;
  readonly edgeColor?: string;
  readonly rimLight?: readonly [number, number];
  readonly contactAmount?: number;
  readonly contactHeight?: number;
  readonly contactColor?: string;
  readonly holes?: ReadonlyArray<ReadonlyArray<Point2D>>;
}

export interface PrintedCardResult {
  readonly canvas: HTMLCanvasElement;
  readonly box: CardBox;
  readonly meanColor: string;
}

const SHEET_CACHE = new Map<string, HTMLCanvasElement>();
let FELT_CACHE: HTMLCanvasElement | null = null;

function createCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function computePointsBox(pts: ReadonlyArray<Point2D>): CardBox {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return {x0, y0, x1, y1, w: Math.max(1e-4, x1 - x0), h: Math.max(1e-4, y1 - y0)};
}

export function tileValueNoise(size: number, cells: number, rng: () => number): Float32Array {
  const lat = new Float32Array(cells * cells);
  for (let i = 0; i < lat.length; i++) lat[i] = rng();
  const out = new Float32Array(size * size);
  const s = cells / size;
  for (let y = 0; y < size; y++) {
    const fy = y * s;
    const y0 = Math.floor(fy);
    const ty = fy - y0;
    const sy = ty * ty * (3 - 2 * ty);
    const r0 = (y0 % cells) * cells;
    const r1 = ((y0 + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx = x * s;
      const x0 = Math.floor(fx);
      const tx = fx - x0;
      const sx = tx * tx * (3 - 2 * tx);
      const c0 = x0 % cells;
      const c1 = (x0 + 1) % cells;
      const a = lat[r0 + c0] + (lat[r0 + c1] - lat[r0 + c0]) * sx;
      const b = lat[r1 + c0] + (lat[r1 + c1] - lat[r1 + c0]) * sx;
      out[y * size + x] = a + (b - a) * sy;
    }
  }
  return out;
}

export function createPaperSheetCanvas(opts: PaperSheetOptions = {}): HTMLCanvasElement | null {
  const {
    size = 512,
    color = POPUP_PALETTE.parchment,
    seed = 7,
    fibres = 1,
    mottle = 0.07,
    grain = 0.042,
    tooth = 0.075,
    inclusions = 1,
    direction = 0.35,
  } = opts;
  const cacheKey = `${size}:${color}:${seed}:${fibres}:${mottle}:${grain}:${tooth}:${inclusions}:${direction}`;
  const cached = SHEET_CACHE.get(cacheKey);
  if (cached) return cached;

  const canvas = createCanvas(size, size);
  if (!canvas) return null;
  const g = canvas.getContext('2d', {willReadFrequently: true})!;
  const rng = mulberry32(hashSeed('popup-sheet', String(seed), color));

  g.fillStyle = color;
  g.fillRect(0, 0, size, size);

  const lo = tileValueNoise(size, 6, rng);
  const mid = tileValueNoise(size, 24, rng);
  const th = tileValueNoise(size, Math.max(8, Math.round(size / 5)), rng);
  const img = g.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0, p = 0; i < lo.length; i++, p += 4) {
    const m =
      1 +
      mottle * ((lo[i] - 0.5) * 1.4 + (mid[i] - 0.5) * 0.6) +
      tooth * (th[i] - 0.5) * 2 +
      grain * (rng() - 0.5) * 2;
    d[p] = Math.max(0, Math.min(255, d[p] * m));
    d[p + 1] = Math.max(0, Math.min(255, d[p + 1] * m));
    d[p + 2] = Math.max(0, Math.min(255, d[p + 2] * m * 0.995));
  }
  g.putImageData(img, 0, 0);

  const fibreCount = Math.round(((size * size) / 260) * fibres);
  const lightFibre = rgbaHex(mixHex(color, '#ffffff', 0.72), 0.24);
  const darkFibre = rgbaHex(shadePaper(color, -0.45), 0.14);
  g.lineCap = 'round';
  for (let i = 0; i < fibreCount; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const ang = rng() < direction ? 0.15 * (rng() - 0.5) : rng() * Math.PI;
    const len = 3 + rng() * rng() * 28;
    const bend = (rng() - 0.5) * len * 0.5;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;
    g.strokeStyle = rng() < 0.72 ? lightFibre : darkFibre;
    g.lineWidth = 0.65 + rng() * 0.95;
    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + len < 0 || x + ox - len > size || y + oy + len < 0 || y + oy - len > size) continue;
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(
          x + ox + dx * 0.5 - (dy / Math.max(1e-4, len)) * bend,
          y + oy + dy * 0.5 + (dx / Math.max(1e-4, len)) * bend,
          x + ox + dx,
          y + oy + dy
        );
        g.stroke();
      }
    }
  }

  const speckCount = Math.round(((size * size) / 9000) * inclusions);
  for (let i = 0; i < speckCount; i++) {
    g.fillStyle =
      rng() < 0.62 ? rgbaHex(shadePaper(color, -0.58), 0.24 + rng() * 0.28) : rgbaHex('#ffffff', 0.34);
    g.beginPath();
    g.ellipse(rng() * size, rng() * size, 0.4 + rng() * 0.9, 0.3 + rng() * 0.6, rng() * 3, 0, Math.PI * 2);
    g.fill();
  }

  SHEET_CACHE.set(cacheKey, canvas);
  return canvas;
}

const NORMAL_CACHE = new WeakMap<HTMLCanvasElement, Map<number, HTMLCanvasElement>>();

export function createPaperNormalCanvas(sheet: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement | null {
  let byStrength = NORMAL_CACHE.get(sheet);
  const hit = byStrength?.get(strength);
  if (hit) return hit;
  const w = sheet.width;
  const h = sheet.height;
  const out = createCanvas(w, h);
  if (!out) return null;
  const src = sheet.getContext('2d')!.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0, p = 0; i < lum.length; i++, p += 4) {
    lum[i] = (src[p] * 0.299 + src[p + 1] * 0.587 + src[p + 2] * 0.114) / 255;
  }
  const g = out.getContext('2d', {willReadFrequently: true})!;
  const img = g.createImageData(w, h);
  const d = img.data;
  const at = (x: number, y: number) => lum[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx =
        at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const dy =
        at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1));
      let nx = -dx * strength;
      let ny = dy * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;
      const p = (y * w + x) * 4;
      d[p] = (nx * 0.5 + 0.5) * 255;
      d[p + 1] = (ny * 0.5 + 0.5) * 255;
      d[p + 2] = (nz * 0.5 + 0.5) * 255;
      d[p + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  if (!byStrength) NORMAL_CACHE.set(sheet, byStrength = new Map());
  byStrength.set(strength, out);
  return out;
}

function getFeltPatternCanvas(): HTMLCanvasElement | null {
  if (FELT_CACHE) return FELT_CACHE;
  const S = 256;
  const c = createCanvas(S, S);
  if (!c) return null;
  const r = mulberry32(hashSeed('popup-felt', 91));
  const a = tileValueNoise(S, 9, r);
  const b = tileValueNoise(S, 24, r);
  const g = c.getContext('2d')!;
  const img = g.createImageData(S, S);
  const d = img.data;
  for (let i = 0, p = 0; i < a.length; i++, p += 4) {
    const v = a[i] * 0.6 + b[i] * 0.4 - 0.5;
    const k = Math.min(1, Math.abs(v) * 2.4);
    d[p] = d[p + 1] = d[p + 2] = v > 0 ? 30 : 255;
    d[p + 3] = Math.round(k * 38);
  }
  g.putImageData(img, 0, 0);
  g.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = r() * S;
    const y = r() * S;
    const ang = r() * Math.PI;
    const len = 3 + r() * 10;
    g.strokeStyle = r() < 0.55 ? 'rgba(255,250,238,0.2)' : 'rgba(40,22,6,0.14)';
    g.lineWidth = 0.7 + r() * 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    g.stroke();
  }
  FELT_CACHE = c;
  return FELT_CACHE;
}

function makeScratch(w: number, h: number): HTMLCanvasElement {
  const c = createCanvas(w, h)!;
  return c;
}

function tracePolyWorld(ctx: CanvasRenderingContext2D, pts: ReadonlyArray<Point2D>): void {
  if (!pts.length) return;
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

function drawCutEdgeRim(
  ctx: CanvasRenderingContext2D,
  pts: ReadonlyArray<Point2D>,
  holes: ReadonlyArray<ReadonlyArray<Point2D>> | undefined,
  box: CardBox,
  pxPerUnit: number,
  edgeWidth: number,
  edgeColor: string,
  folds: ReadonlyArray<'bottom' | 'top' | 'left' | 'right'>,
  rimLight: readonly [number, number]
): void {
  if (edgeWidth <= 0 || pts.length < 3) return;
  const ll = Math.hypot(rimLight[0], rimLight[1]) || 1;
  const lx = rimLight[0] / ll;
  const ly = rimLight[1] / ll;
  const eps = 1e-4 * Math.max(box.w, box.h);
  const on = (v: number, target: number) => Math.abs(v - target) < eps;
  const isFoldSegment = (x0: number, y0: number, x1: number, y1: number): boolean =>
    folds.some(
      (f) =>
        (f === 'bottom' && on(y0, box.y0) && on(y1, box.y0)) ||
        (f === 'top' && on(y0, box.y1) && on(y1, box.y1)) ||
        (f === 'left' && on(x0, box.x0) && on(x1, box.x0)) ||
        (f === 'right' && on(x0, box.x1) && on(x1, box.x1))
    );

  // Compute signed area in y-up space to choose outward normal consistently.
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[(i + 1) % pts.length];
    area2 += ax * by - bx * ay;
  }
  const ccwSign = area2 >= 0 ? 1 : -1;

  const loops: Array<{loop: ReadonlyArray<Point2D>; sign: number}> = [{loop: pts, sign: ccwSign}];
  if (holes) {
    for (const h of holes) {
      let ha = 0;
      for (let i = 0; i < h.length; i++) {
        const [ax, ay] = h[i];
        const [bx, by] = h[(i + 1) % h.length];
        ha += ax * by - bx * ay;
      }
      // Hole outward normal points inward into the hole.
      loops.push({loop: h, sign: ha >= 0 ? -1 : 1});
    }
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const darkPx = Math.max(1.5 / pxPerUnit, edgeWidth * 0.38);
  const [cr, cg, cb] = hexToRgb(edgeColor);

  for (const {loop, sign} of loops) {
    for (let i = 0; i < loop.length; i++) {
      const [x0, y0] = loop[i];
      const [x1, y1] = loop[(i + 1) % loop.length];
      if (isFoldSegment(x0, y0, x1, y1)) continue;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const segLen = Math.hypot(dx, dy);
      if (segLen < 1e-5) continue;
      const nx = (dy / segLen) * sign;
      const ny = (-dx / segLen) * sign;
      const facing = nx * lx + ny * ly;

      // Pale highlight on edges facing key light, sitting slightly inside the cut silhouette.
      if (facing > 0.08) {
        const alpha = Math.min(0.86, 0.24 + facing * 0.62);
        const hiW = edgeWidth * (0.35 + facing * 0.65);
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${alpha.toFixed(3)})`;
        ctx.lineWidth = hiW;
        ctx.beginPath();
        ctx.moveTo(x0 - nx * hiW * 0.38, y0 - ny * hiW * 0.38);
        ctx.lineTo(x1 - nx * hiW * 0.38, y1 - ny * hiW * 0.38);
        ctx.stroke();
      }

      // Thin dark ink cut edge line defining physical card cut.
      ctx.strokeStyle = 'rgba(34, 21, 13, 0.62)';
      ctx.lineWidth = darkPx;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function printCardTexture(pts: ReadonlyArray<Point2D>, opts: PrintCardOptions = {}): PrintedCardResult | null {
  const {
    paint,
    baseColor = POPUP_PALETTE.parchment,
    pxPerUnit = 72,
    seed = 1,
    sheet,
    folds = ['bottom'],
    edgeWidth = 0.055,
    edgeColor = POPUP_PALETTE.paperCore,
    rimLight = [-0.55, 0.83],
    contactAmount = 0.13,
    contactHeight = 0.38,
    contactColor = '#3c220e',
    holes,
  } = opts;

  const box = computePointsBox(pts);
  const cw = Math.min(1024, Math.max(64, Math.round(box.w * pxPerUnit)));
  const ch = Math.min(1024, Math.max(64, Math.round(box.h * pxPerUnit)));
  const canvas = createCanvas(cw, ch);
  if (!canvas) return null;

  const ctx = canvas.getContext('2d', {willReadFrequently: true})!;
  const rng = mulberry32(hashSeed('print-card', String(seed), cw, ch));

  const setupWorldTransform = (g: CanvasRenderingContext2D) => {
    g.setTransform(cw / box.w, 0, 0, -ch / box.h, (-box.x0 * cw) / box.w, (box.y1 * ch) / box.h);
  };

  // Fill full canvas with bleed color so UV bilinear sampling at polygon borders never hits transparent pixels.
  ctx.fillStyle = edgeColor === POPUP_PALETTE.paperCore ? baseColor : edgeColor;
  ctx.fillRect(0, 0, cw, ch);

  const pCtx: PaintCardContext = {
    box,
    w: box.w,
    h: box.h,
    pxPerUnit,
    ctx,
    fill(color: string, shadeDelta = 0.04) {
      ctx.save();
      setupWorldTransform(ctx);
      const gr = ctx.createLinearGradient(0, box.y1, 0, box.y0);
      gr.addColorStop(0, shadePaper(color, shadeDelta));
      gr.addColorStop(1, shadePaper(color, -shadeDelta));
      ctx.fillStyle = gr;
      ctx.fillRect(box.x0 - 0.1, box.y0 - 0.1, box.w + 0.2, box.h + 0.2);
      ctx.restore();
    },
    draw(fn) {
      ctx.save();
      setupWorldTransform(ctx);
      fn(ctx, box);
      ctx.restore();
    },
    layer(fn, lOpts = {}) {
      const {
        depth = Math.max(2, Math.round(pxPerUnit * 0.055)),
        light = rimLight,
        shadowColor = '#341e0e',
        shadowAlpha = 0.24,
        lipAlpha = 0.34,
        lipColor = '#fff6e4',
        shadeAlpha = 0.16,
        cutLip = Math.max(1.2, Math.round(depth * 0.42)),
        felt = 0.45,
      } = lOpts;
      const layerCanvas = makeScratch(cw, ch);
      const lg = layerCanvas.getContext('2d')!;
      lg.save();
      setupWorldTransform(lg);
      fn(lg, box);
      lg.restore();

      const feltCanvas = felt > 0 ? getFeltPatternCanvas() : null;
      if (feltCanvas) {
        const pat = lg.createPattern(feltCanvas, 'repeat');
        if (pat) {
          if (pat.setTransform) {
            pat.setTransform(new DOMMatrix().translateSelf(Math.floor(rng() * 256), Math.floor(rng() * 256)));
          }
          lg.save();
          lg.setTransform(1, 0, 0, 1, 0, 0);
          lg.globalCompositeOperation = 'source-atop';
          lg.globalAlpha = Math.min(1, felt);
          lg.fillStyle = pat;
          lg.fillRect(0, 0, cw, ch);
          lg.restore();
        }
      }

      const ll = Math.hypot(light[0], light[1]) || 1;
      const lx = light[0] / ll;
      const ly = -light[1] / ll; // pixel y goes down

      const makeBand = (dx: number, dy: number, col: string) => {
        const e = makeScratch(cw, ch);
        const eg = e.getContext('2d')!;
        eg.drawImage(layerCanvas, 0, 0);
        eg.globalCompositeOperation = 'destination-out';
        eg.drawImage(layerCanvas, dx, dy);
        eg.globalCompositeOperation = 'source-in';
        eg.fillStyle = col;
        eg.fillRect(0, 0, cw, ch);
        return e;
      };

      // 1. Cast warm shadow onto underlying card away from light.
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.shadowColor = rgbaHex(shadowColor, shadowAlpha);
      ctx.shadowBlur = Math.max(2, depth * 1.1);
      ctx.shadowOffsetX = -lx * depth;
      ctx.shadowOffsetY = -ly * depth;
      ctx.drawImage(layerCanvas, 0, 0);
      ctx.restore();

      // 2. Thin pale lit lip along light-facing edges + dark shade opposite.
      const lipBand = makeBand(lx * cutLip, ly * cutLip, lipColor);
      const shadeBand = makeBand(-lx * cutLip, -ly * cutLip, shadowColor);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = lipAlpha;
      ctx.drawImage(lipBand, 0, 0);
      ctx.globalAlpha = shadeAlpha;
      ctx.drawImage(shadeBand, 0, 0);
      ctx.restore();
    },
  };

  if (paint) {
    paint(pCtx);
  } else {
    pCtx.fill(baseColor);
  }

  // Contact darkening toward fold line so standing cards visibly ground onto the page.
  if (contactAmount > 0 && contactHeight > 0) {
    ctx.save();
    setupWorldTransform(ctx);
    const [cr, cg, cb] = hexToRgb(contactColor);
    const gr = ctx.createLinearGradient(0, box.y0, 0, box.y0 + contactHeight);
    gr.addColorStop(0, `rgba(${cr},${cg},${cb},${contactAmount})`);
    gr.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(box.x0 - 0.1, box.y0 - 0.05, box.w + 0.2, contactHeight + 0.05);
    ctx.restore();
  }

  // Cut-edge rim inside the silhouette (never on folded hinges).
  ctx.save();
  setupWorldTransform(ctx);
  drawCutEdgeRim(ctx, pts, holes, box, pxPerUnit, edgeWidth, edgeColor, folds, rimLight);
  ctx.restore();

  // Multiply paper tooth/fibers over the whole card face so inks soak into cardstock.
  const paperSheet = sheet ?? createPaperSheetCanvas({color: '#ffffff', seed: 19, fibres: 0.7, mottle: 0.05, grain: 0.035});
  if (paperSheet) {
    const pat = ctx.createPattern(paperSheet, 'repeat');
    if (pat) {
      if (pat.setTransform) {
        pat.setTransform(new DOMMatrix().translateSelf(Math.floor(rng() * 512), Math.floor(rng() * 512)));
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = pat;
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }
  }

  // Compute mean RGB for edgeColorFor matching side thickness color.
  const imgData = ctx.getImageData(0, 0, cw, ch).data;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (let i = 0; i < imgData.length; i += 16) {
    if (imgData[i + 3] > 180) {
      sumR += imgData[i];
      sumG += imgData[i + 1];
      sumB += imgData[i + 2];
      count++;
    }
  }
  const meanColor =
    count > 0 ? rgbToHex(sumR / count, sumG / count, sumB / count) : baseColor;

  return {canvas, box, meanColor};
}
