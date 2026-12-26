import {mulberry32} from '../../core/rand';
import {MINERAL_THEMES, MINERAL_TOKENS, hexRgba, mixHex, mixPalettes, type MineralThemeId} from './palette';

export interface MineralBackdropOpts {
  readonly theme: MineralThemeId;
  readonly seed: number;
  readonly width: number;
  readonly height: number;
  readonly blendToTheme?: MineralThemeId;
  readonly blendT?: number;
  readonly sunXRatio?: number;
  readonly sunYRatio?: number;
  readonly sunRadius?: number;
  readonly showMountains?: boolean;
  readonly showClouds?: boolean;
  readonly godRays?: boolean;
  readonly overscanRatio?: number;
}

const backdropCache = new Map<string, HTMLCanvasElement>();
const cloudCache = new Map<string, HTMLCanvasElement>();
const ridgeCache = new Map<string, HTMLCanvasElement>();
let grainPatternCanvas: HTMLCanvasElement | null = null;

function createOffscreenCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

function drawStylizedPine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  h: number,
  col: string,
  seed: number
): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(x, y);
  const s = h / 135;
  ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.moveTo(-6, 5);
  ctx.lineTo(-2, -27);
  ctx.lineTo(-12, -62);
  ctx.lineTo(4, -90);
  ctx.lineTo(8, -118);
  ctx.lineTo(8, -91);
  ctx.lineTo(-6, -58);
  ctx.lineTo(4, -27);
  ctx.lineTo(4, 5);
  ctx.closePath();
  ctx.fill();

  for (let j = 0; j < 7; j++) {
    const yy = -45 - 11 * j;
    const xx = (j % 2 ? 1 : -1) * (1 - j / 7) * (27 + rng() * 32);
    const start = j < 3 ? -9 : 4;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(1, 3.7 - j * 0.38);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(start, yy + 11);
    ctx.quadraticCurveTo(xx * 0.73, yy + 9, xx, yy - 9);
    ctx.stroke();

    for (let l = 0; l < 5; l++) {
      const cy = yy - 10 - rng() * 10;
      const cx = xx + (rng() * 2 - 1) * 18;
      const r = 7 + rng() * 13;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy);
      ctx.quadraticCurveTo(cx - r * 0.4, cy - 8, cx, cy - 7);
      ctx.quadraticCurveTo(cx + r * 0.6, cy - 7, cx + r, cy + 1);
      ctx.lineTo(cx, cy + 3);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function getRidgeStrip(
  seed: number,
  col: string,
  goldCol: string,
  baseY: number,
  amp: number,
  span: number,
  serrated: boolean,
  trees: number,
  detail: boolean,
  stripW: number,
  stripH: number
): HTMLCanvasElement {
  const key = `${seed}|${col}|${goldCol}|${Math.round(baseY)}|${Math.round(amp)}|${span}|${serrated ? 1 : 0}|${trees}|${detail ? 1 : 0}|${stripW}x${stripH}`;
  const cached = ridgeCache.get(key);
  if (cached) return cached;

  if (ridgeCache.size > 128) ridgeCache.clear();
  const canvas = createOffscreenCanvas(stripW, stripH);
  const ctx = canvas.getContext('2d')!;
  const rng = mulberry32(14361 + seed);
  const phases = Array.from({length: 10}, () => rng() * Math.PI * 2);
  const freqs = [span, span * 2 + 1, span * 4 + 3, span * 9 + 1, span * 19, span * 39, span * 78, span * 166];

  const ridgeY = (x: number): number => {
    const a = (x * Math.PI * 2) / stripW;
    let peak = 0;
    for (let j = 0; j < freqs.length; j++) {
      peak += Math.sin(a * freqs[j] + phases[j]) * Math.pow(0.5, j * 0.83);
    }
    const v = 0.52 + 0.24 * peak;
    return baseY - amp * (serrated ? Math.pow(Math.max(0.05, v), 1.52) * 1.22 : v);
  };

  const pts: Array<[number, number]> = [];
  for (let x = 0; x <= stripW; x += 4) {
    pts.push([x, ridgeY(x)]);
  }

  const grad = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 65);
  grad.addColorStop(0, mixHex(col, goldCol, 0.22));
  grad.addColorStop(0.52, col);
  grad.addColorStop(1, mixHex(col, '#2B6160', 0.28));

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.lineTo(stripW, stripH);
  ctx.lineTo(0, stripH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  if (detail) {
    ctx.save();
    // Fresh offscreen canvas has alpha=0 above the ridge and alpha=1 inside the filled mountain polygon,
    // so source-atop masks identically to ctx.clip() without triangulating 3,000+ clipped draw calls.
    ctx.globalCompositeOperation = 'source-atop';
    const light = mixHex(col, '#FFDB92', 0.45);
    const facetCount = serrated ? 160 : 65;
    for (let j = 0; j < facetCount; j++) {
      const x = rng() * (stripW + 40) - 20;
      const y = ridgeY(x) - rng() * 24;
      const hh = amp * (0.09 + rng() * 0.56);
      const dx = (-0.4 + rng() * 0.56) * hh;
      const w = 12 + rng() * 68;
      ctx.fillStyle = hexRgba(j % 3 ? light : MINERAL_TOKENS.indigo, 0.05 + rng() * 0.16);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.59, y + hh * 0.08);
      ctx.lineTo(x + dx + w * 0.78, y + hh * 0.64);
      ctx.lineTo(x + dx, y + hh);
      ctx.lineTo(x + dx * 0.62 - w * 0.22, y + hh * 0.6);
      ctx.closePath();
      ctx.fill();

      // Dry brush 皴法 strokes
      for (let l = 0; l < 4; l++) {
        const u = x + (-0.2 + rng() * 1.1) * w;
        ctx.strokeStyle = hexRgba(l % 3 ? light : MINERAL_TOKENS.indigo, 0.08 + rng() * 0.34);
        ctx.lineWidth = 0.6 + rng() * 2.1;
        ctx.beginPath();
        ctx.moveTo(u, y);
        ctx.lineTo(u + dx * 0.28 + (rng() * 13 - 6), y + hh * 0.29);
        ctx.lineTo(u + dx * 0.6 + 4, y + hh * 0.53);
        ctx.lineTo(u + dx * 0.5 - 10, y + hh * 0.78);
        ctx.stroke();
      }
    }
    // Mineral granulation speckles batched into 4 fills (exact same RNG sequence)
    ctx.fillStyle = hexRgba(light, 0.2);
    for (let b = 0; b < 4; b++) {
      ctx.beginPath();
      for (let k = 0; k < 550; k++) {
        const x = rng() * stripW;
        const y = ridgeY(x) + Math.pow(rng(), 2) * amp * 0.58;
        const rx = 0.6 + rng() * 2.5;
        const ry = 0.8 + rng() * 2.1;
        ctx.moveTo(x + rx, y);
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  // Lit mineral gold ridge outline
  ctx.strokeStyle = hexRgba(mixHex(col, goldCol, 0.74), 0.85);
  ctx.lineWidth = detail ? 1.8 : 1.05;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();

  if (trees > 0) {
    for (let j = 0; j < trees; j++) {
      const x = 18 + rng() * (stripW - 36);
      drawStylizedPine(ctx, x, ridgeY(x) + 7, 8 + trees * 0.44 * rng(), col, j + seed * 31);
    }
  }

  ridgeCache.set(key, canvas);
  return canvas;
}

function drawBillowingCloudBank(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
  darkCol: string,
  lightCol: string,
  rimCol: string,
  seed: number
): void {
  const rng = mulberry32(seed);
  ctx.save();
  ctx.translate(cx, cy);

  // Soft watercolor radial puffs that decay to zero opacity strictly inside each puff radius (no hard edges or wire strokes)
  const puffs = 11;
  for (let i = 0; i < puffs; i++) {
    const u = i / (puffs - 1) - 0.5;
    const arch = Math.cos(u * Math.PI * 0.85);
    const px = u * w * 0.88 + (rng() - 0.5) * w * 0.08;
    const py = -h * (0.05 + 0.42 * arch) + (rng() - 0.5) * h * 0.24;
    const rx = w * (0.16 + rng() * 0.12);
    const ry = h * (0.34 + rng() * 0.26);
    const scaleY = ry / rx;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, scaleY);
    const puffGrad = ctx.createRadialGradient(0, -rx * 0.15, rx * 0.06, 0, 0, rx * 0.96);
    const tint = i % 3 === 0 ? lightCol : darkCol;
    puffGrad.addColorStop(0, hexRgba(tint, 0.42));
    puffGrad.addColorStop(0.55, hexRgba(darkCol, 0.22));
    puffGrad.addColorStop(0.88, hexRgba(darkCol, 0.05));
    puffGrad.addColorStop(1, hexRgba(darkCol, 0));
    ctx.fillStyle = puffGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Soft backlit mineral mist along upper cloud crest (no crisp outline wire)
  for (let k = 0; k < 3; k++) {
    const mx = (rng() - 0.5) * w * 0.52;
    const my = -h * (0.24 + rng() * 0.26);
    const mr = w * (0.12 + rng() * 0.1);
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(1, 0.42);
    const rimGrad = ctx.createRadialGradient(0, 0, mr * 0.05, 0, 0, mr);
    rimGrad.addColorStop(0, hexRgba(rimCol, 0.18));
    rimGrad.addColorStop(0.6, hexRgba(lightCol, 0.08));
    rimGrad.addColorStop(1, hexRgba(rimCol, 0));
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(0, 0, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function getCloudStrip(
  seed: number,
  darkCol: string,
  lightCol: string,
  rimCol: string,
  stripW: number,
  stripH: number
): HTMLCanvasElement {
  const key = `${seed}|${darkCol}|${lightCol}|${rimCol}|${stripW}x${stripH}`;
  const cached = cloudCache.get(key);
  if (cached) return cached;
  if (cloudCache.size > 64) cloudCache.clear();

  const c = createOffscreenCanvas(stripW, stripH);
  const sctx = c.getContext('2d')!;
  const rng = mulberry32(seed + 911);
  for (let i = 0; i < 14; i++) {
    const cx = ((i + 0.5) / 14) * stripW;
    const cy = stripH * (0.09 + rng() * 0.34);
    const cw = stripW * (0.14 + rng() * 0.11);
    const ch = stripH * (0.09 + rng() * 0.08);
    for (const wrapX of [-stripW, 0, stripW] as const) {
      if (cx + wrapX + cw < -40 || cx + wrapX - cw > stripW + 40) continue;
      drawBillowingCloudBank(sctx, cx + wrapX, cy, cw, ch, darkCol, lightCol, rimCol, seed + i * 73);
    }
  }
  cloudCache.set(key, c);
  return c;
}

/** Draw deterministic layered mineral sky, sun/moon disc, god-rays, and scrolling billowing clouds. */
export function drawMineralBackdrop(
  ctx: CanvasRenderingContext2D,
  opts: MineralBackdropOpts,
  scrollX = 0,
  cameraZoom = 1
): void {
  const {
    theme,
    seed,
    width,
    height,
    blendToTheme,
    blendT = 0,
    sunXRatio = 0.56,
    sunYRatio = 0.36,
    sunRadius = Math.min(width, height) * 0.13,
    showMountains = true,
    showClouds = true,
    godRays = true,
    overscanRatio = 0.08,
  } = opts;
  // Quantize smoothly to 32 steps during palette transitions to stay visually continuous without exploding cache cardinality.
  const blendStep = blendToTheme && blendT > 0.01 ? Math.round(blendT * 32) / 32 : 0;
  const pal = blendToTheme && blendStep > 0 ? mixPalettes(MINERAL_THEMES[theme], MINERAL_THEMES[blendToTheme], blendStep) : MINERAL_THEMES[theme];
  const pad = Math.round(Math.max(width, height) * Math.max(0, overscanRatio));
  const plateW = width + pad * 2;
  const plateH = height + pad * 2;
  const staticKey = `${theme}|${blendToTheme ?? ''}|${blendStep.toFixed(3)}|${seed}|${plateW}x${plateH}|${sunXRatio}|${sunYRatio}|${sunRadius}|${godRays ? 1 : 0}`;

  let skyPlate = backdropCache.get(staticKey);
  if (!skyPlate) {
    if (backdropCache.size > 64) backdropCache.clear();
    skyPlate = createOffscreenCanvas(plateW, plateH);
    const sctx = skyPlate.getContext('2d')!;
    const skyGrad = sctx.createLinearGradient(0, pad, 0, pad + height * 0.92);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(0.58, pal.skyMid);
    skyGrad.addColorStop(1, pal.skyBase);
    sctx.fillStyle = skyGrad;
    sctx.fillRect(0, 0, plateW, plateH);

    const sx = pad + width * sunXRatio;
    const sy = pad + height * sunYRatio;
    if (sunRadius > 1) {
      const halo = sctx.createRadialGradient(sx, sy, sunRadius * 0.15, sx, sy, sunRadius * 3.1);
      halo.addColorStop(0, hexRgba(pal.sunGlow, 0.54));
      halo.addColorStop(0.4, hexRgba(pal.sunGlow, 0.19));
      halo.addColorStop(1, hexRgba(pal.sunGlow, 0));
      sctx.fillStyle = halo;
      sctx.fillRect(sx - sunRadius * 3.2, sy - sunRadius * 3.2, sunRadius * 6.4, sunRadius * 6.4);

      for (const [rr, op] of [
        [1.04, 0.55],
        [1.14, 0.34],
        [1.36, 0.22],
        [1.72, 0.13],
      ] as const) {
        sctx.strokeStyle = hexRgba(pal.gold, op);
        sctx.lineWidth = 1.5;
        sctx.beginPath();
        sctx.arc(sx, sy, sunRadius * rr, 0, Math.PI * 2);
        sctx.stroke();
      }

      const discGrad = sctx.createLinearGradient(sx, sy - sunRadius, sx, sy + sunRadius);
      discGrad.addColorStop(0, pal.sunCore);
      discGrad.addColorStop(0.65, pal.sunGlow);
      discGrad.addColorStop(1, mixHex(pal.sunGlow, pal.accent, 0.45));
      sctx.fillStyle = discGrad;
      sctx.beginPath();
      sctx.arc(sx, sy, sunRadius, 0, Math.PI * 2);
      sctx.fill();
    }

    if (godRays) {
      const rng = mulberry32(seed + 409);
      sctx.save();
      // Broad atmospheric twilight bloom diffusing radially from sun across surrounding sky & distant peaks
      const atmRadius = Math.max(width, height) * 0.78;
      const atmGrad = sctx.createRadialGradient(sx, sy, sunRadius * 0.35, sx, sy, atmRadius);
      atmGrad.addColorStop(0, hexRgba(pal.sunCore, 0.24));
      atmGrad.addColorStop(0.28, hexRgba(pal.sunGlow, 0.14));
      atmGrad.addColorStop(0.62, hexRgba(pal.cloudRim, 0.055));
      atmGrad.addColorStop(1, hexRgba(pal.sunGlow, 0));
      sctx.fillStyle = atmGrad;
      sctx.fillRect(0, 0, plateW, plateH);

      // Soft layered horizontal & gently inclined mountain twilight mist veils (霞霭云气, zero laser spokes)
      for (let i = 0; i < 6; i++) {
        const ox = sx + (rng() - 0.5) * width * 0.42;
        const oy = sy + (i - 1.6) * sunRadius * 0.62 + (rng() - 0.5) * 32;
        const rx = Math.max(240, width * (0.26 + rng() * 0.22));
        const ry = Math.max(48, sunRadius * (0.48 + rng() * 0.38));
        const tilt = (rng() - 0.5) * 0.12;
        sctx.save();
        sctx.translate(ox, oy);
        sctx.rotate(tilt);
        sctx.scale(1, ry / rx);
        const veilGrad = sctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
        const peak = 0.11 - i * 0.011;
        const tint = i % 2 === 0 ? pal.sunGlow : pal.cloudRim;
        veilGrad.addColorStop(0, hexRgba(pal.sunCore, Math.max(0.03, peak)));
        veilGrad.addColorStop(0.45, hexRgba(tint, Math.max(0.018, peak * 0.56)));
        veilGrad.addColorStop(0.82, hexRgba(pal.cloudLight, Math.max(0.006, peak * 0.2)));
        veilGrad.addColorStop(1, hexRgba(tint, 0));
        sctx.fillStyle = veilGrad;
        sctx.beginPath();
        sctx.arc(0, 0, rx, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();
      }
      sctx.restore();
    }

    // Painterly diagonal atmosphere mist streaks across upper sky
    const rng2 = mulberry32(seed + 1307);
    for (let i = 0; i < 48; i++) {
      const x = rng2() * plateW;
      const y = rng2() * plateH * 0.72;
      const len = 95 + rng2() * 260;
      sctx.strokeStyle = hexRgba(pal.cloudLight, 0.035 + rng2() * 0.05);
      sctx.lineWidth = 1.4 + rng2() * 3.2;
      sctx.beginPath();
      sctx.moveTo(x, y);
      sctx.lineTo(x + len, y + (rng2() - 0.5) * 24);
      sctx.stroke();
    }

    backdropCache.set(staticKey, skyPlate);
  }

  ctx.save();
  if (Math.abs(cameraZoom - 1) > 0.0005) {
    ctx.translate(width * 0.5, height * 0.5);
    ctx.scale(cameraZoom, cameraZoom);
    ctx.translate(-width * 0.5, -height * 0.5);
  }
  ctx.drawImage(skyPlate, -pad, -pad);

  if (showClouds) {
    const cloudW = Math.max(2400, Math.round(plateW * 1.45));
    const cStrip = getCloudStrip(seed, pal.cloudDark, pal.cloudLight, pal.cloudRim, cloudW, plateH);
    const cOff = -(((scrollX * 0.36 + seed * 103) % cloudW + cloudW) % cloudW) - pad;
    ctx.drawImage(cStrip, cOff, -pad);
    if (cOff + cloudW < width + pad + 4) {
      ctx.drawImage(cStrip, cOff + cloudW, -pad);
    }
  }

  if (showMountains) {
    const stripW = Math.max(2400, Math.round(width * 1.55));
    const scaleY = height / 1080;
    const levels: ReadonlyArray<readonly [string, number, number, number, number, number]> = [
      [pal.ridgeColors[0], 680 * scaleY, 390 * scaleY, 3, 0.12, 0],
      [pal.ridgeColors[1], 748 * scaleY, 315 * scaleY, 4, 0.25, 0],
      [pal.ridgeColors[2], 822 * scaleY, 260 * scaleY, 3, 0.45, 34],
      [pal.ridgeColors[3], 915 * scaleY, 195 * scaleY, 3, 0.8, 56],
    ];
    for (let i = 0; i < levels.length; i++) {
      const [col, base, amp, span, parallax, trees] = levels[i];
      const strip = getRidgeStrip(seed * 7 + i, col, pal.gold, base, amp, span, i < 3, trees, i > 0, stripW, height);
      const offset = -(((scrollX * parallax + seed * 161 + i * 341) % stripW + stripW) % stripW);
      ctx.drawImage(strip, offset, 0);
      if (offset + stripW < width + 4) {
        ctx.drawImage(strip, offset + stripW, 0);
      }
    }
  }
  ctx.restore();
}

/** Deterministic tiled paper/mineral canvas grain (no external raster files). */
export function drawMineralPaperGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  alpha = 0.08
): void {
  if (alpha <= 0.001) return;
  if (!grainPatternCanvas) {
    const tile = createOffscreenCanvas(256, 256);
    const tctx = tile.getContext('2d')!;
    const rng = mulberry32(84217);
    for (let i = 0; i < 3400; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const warm = rng() > 0.48;
      tctx.fillStyle = warm ? 'rgba(255,240,206,0.16)' : 'rgba(7,19,32,0.18)';
      tctx.fillRect(x, y, 1 + rng() * 1.6, 1 + rng() * 1.2);
    }
    // Fine horizontal xuan-paper fibers
    for (let i = 0; i < 160; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      tctx.strokeStyle = i % 2 ? 'rgba(255,240,206,0.09)' : 'rgba(7,19,32,0.11)';
      tctx.lineWidth = 0.7;
      tctx.beginPath();
      tctx.moveTo(x, y);
      tctx.lineTo(x + 8 + rng() * 18, y + (rng() - 0.5) * 4);
      tctx.stroke();
    }
    grainPatternCanvas = tile;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  const pat = ctx.createPattern(grainPatternCanvas, 'repeat');
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
