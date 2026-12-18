import {mulberry32} from '../../core/rand';
import {clamp01} from '../../core/time';
import {MINERAL_TOKENS, hexRgba} from './palette';

let radialBlurCanvas: HTMLCanvasElement | null = null;
let radialMaskCanvas: HTMLCanvasElement | null = null;

function ensureHalfBuffer(target: 'src' | 'mask', w: number, h: number): HTMLCanvasElement {
  const hw = Math.max(1, Math.round(w * 0.5));
  const hh = Math.max(1, Math.round(h * 0.5));
  let cur = target === 'src' ? radialBlurCanvas : radialMaskCanvas;
  if (!cur || cur.width !== hw || cur.height !== hh) {
    cur = document.createElement('canvas');
    cur.width = hw;
    cur.height = hh;
    if (target === 'src') radialBlurCanvas = cur;
    else radialMaskCanvas = cur;
  }
  return cur;
}

/** High-speed diagonal wind, rain, or airflow streaks with cubic depth distribution. */
export function drawWindStreaks(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
  opts: {
    readonly speed?: number;
    readonly angleRad?: number;
    readonly count?: number;
    readonly color?: string;
    readonly alpha?: number;
    readonly seed?: number;
  } = {}
): void {
  const {
    speed = 1.4,
    angleRad = 0,
    count = 68,
    color = '#CEF9ED',
    alpha = 0.48,
    seed = 7601,
  } = opts;
  if (alpha <= 0.005) return;

  const t = frame / 30;
  const rng = mulberry32(seed);
  const vx = Math.cos(angleRad);
  const vy = Math.sin(angleRad);
  const spanX = width + 980;
  const spanY = height + 720;

  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const v = Math.pow(rng(), 3);
    const h = 0.52 + 1.31 * v;
    const rx = rng();
    const ry = rng();
    const ra = rng();
    const xx = (((rx * spanX - speed * vx * h * t * 1140) % spanX) + spanX) % spanX - 480;
    const yy = (((ry * spanY - speed * vy * h * t * 1140) % spanY) + spanY) % spanY - 320;
    const len = (22 + 230 * v) * speed;
    ctx.strokeStyle = hexRgba(color, alpha * (0.14 + ra * 0.54));
    ctx.lineWidth = 0.65 + v * 2.1;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + len * vx, yy + len * vy);
    ctx.stroke();
  }
  ctx.restore();
}

/** Analytical gravity-curved ballistic ember/spark/droplet burst (`x0 + vx*t`, `y0 + vy*t + g*t^2`). */
export function drawBallisticBurst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsedSec: number,
  opts: {
    readonly strength?: number;
    readonly color?: string;
    readonly count?: number;
    readonly seed?: number;
    readonly gravity?: number;
    readonly baseAngle?: number;
    readonly fanRad?: number;
  } = {}
): void {
  const {
    strength = 1,
    color = '#FFCF7F',
    count = 90,
    seed = 212,
    gravity = 960,
    baseAngle = -Math.PI * 0.5,
    fanRad = 1.54,
  } = opts;
  if (elapsedSec < 0 || elapsedSec > 2.4 || strength <= 0) return;

  const rng = mulberry32(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const th = baseAngle + (rng() * 2 - 1) * fanRad;
    const speed = (165 + rng() * 1020) * strength;
    const r = 0.7 + rng() * 4.8;
    const life = 0.32 + rng() * 1.12;
    const z = elapsedSec / life;
    if (z >= 1) continue;
    const dx = Math.cos(th) * speed;
    const dy = Math.sin(th) * speed;
    const xx = x + dx * elapsedSec;
    const yy = y + dy * elapsedSec + gravity * elapsedSec * elapsedSec;
    ctx.strokeStyle = hexRgba(color, 1 - z * z);
    ctx.lineWidth = r * (1 - 0.65 * z);
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx + dx * 0.028, yy + (dy + 2 * gravity * elapsedSec) * 0.028);
    ctx.stroke();
  }
  ctx.restore();
}

/** Twin curling ribbon splashes + radial droplet eruption for water impact frames. */
export function drawSurfExplosion(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsedSec: number,
  strength = 1
): void {
  if (elapsedSec < 0 || elapsedSec > 1.4 || strength <= 0) return;

  ctx.save();
  for (const side of [-1, 1] as const) {
    const rng = mulberry32(270 + side * 13);
    for (let i = 0; i < 24; i++) {
      const dx = side * (58 + rng() * 520);
      const dy = -(64 + rng() * 900);
      const life = 0.3 + rng() * 0.84;
      if (elapsedSec >= life) continue;

      const fade = 1 - elapsedSec / life;
      const pts: Array<[number, number]> = [];
      for (let k = 0; k <= 8; k++) {
        const p = (0.46 + (0.54 * k) / 8) * elapsedSec;
        pts.push([x + strength * dx * p + 9 * Math.sin(p * 23 + i), y + strength * (dy * p + 840 * p * p)]);
      }
      ctx.strokeStyle = hexRgba(i % 3 ? '#66CBD1' : '#E4FFF6', 0.82 * fade);
      ctx.lineWidth = Math.max(1.5, strength * fade * 14);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
      ctx.stroke();
    }
    drawBallisticBurst(ctx, x, y, elapsedSec, {
      strength,
      color: '#F2FFFA',
      count: 46,
      seed: 138 + side,
      gravity: 990,
      baseAngle: -Math.PI * 0.5 + side * 0.68,
      fanRad: 0.78,
    });
  }
  ctx.restore();
}

/** Expanding oval surface ripples on water impact. */
export function drawWaterRipples(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  elapsedSec: number,
  strength = 1,
  color = '#EAFFEF'
): void {
  if (elapsedSec < 0 || elapsedSec > 2.0) return;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const a = clamp01((elapsedSec - 0.056 * i) / 1.45);
    if (a <= 0.006 || a >= 0.997) continue;
    const r = (1 - Math.pow(1 - a, 2)) * strength * 760;
    ctx.strokeStyle = hexRgba(color, 0.8 * (1 - a));
    ctx.lineWidth = 7 * (1 - a) + 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.138, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Forked storm lightning bolt with crisp exponential decay. */
export function drawLightning(
  ctx: CanvasRenderingContext2D,
  elapsedSec: number,
  x: number,
  y: number,
  heightSpan: number,
  seed = 41
): void {
  if (elapsedSec < 0) return;
  const a = Math.exp(-elapsedSec * 7);
  if (a < 0.005) return;

  const rng = mulberry32(seed);
  const pts: Array<[number, number]> = [[x, y]];
  let cx = x;
  let cy = y;
  const branches: Array<Array<[number, number]>> = [];

  for (let i = 0; i < 24; i++) {
    cx += -72 + rng() * 114;
    cy += (0.45 + rng() * 0.79) * (heightSpan / 22);
    pts.push([cx, cy]);
    if (i % 4 === 1) {
      const sub: Array<[number, number]> = [[cx, cy]];
      for (let j = 0; j < 6; j++) {
        const last = sub[sub.length - 1];
        sub.push([last[0] + (-31 + rng() * 93), last[1] + (-10 + rng() * 58)]);
      }
      branches.push(sub);
    }
  }

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const sub of branches) {
    ctx.strokeStyle = hexRgba(MINERAL_TOKENS.celadon, a);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sub[0][0], sub[0][1]);
    for (let j = 1; j < sub.length; j++) ctx.lineTo(sub[j][0], sub[j][1]);
    ctx.stroke();
  }
  for (const [w, op] of [
    [54, 0.11],
    [20, 0.18],
    [8, 0.56],
    [3.8, 1],
  ] as const) {
    ctx.strokeStyle = hexRgba('#EAFFFF', op * a);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0], pts[j][1]);
    ctx.stroke();
  }
  ctx.restore();
}

/** Localized structured impact flash + horizontal anamorphic pearl flare (never blank whiteout). */
export function drawImpactFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  intensity: number,
  color = '#FFAE4D'
): void {
  const a = clamp01(intensity);
  if (a < 0.005 || radius < 1) return;

  ctx.save();
  const outer = ctx.createRadialGradient(x, y, radius * 0.05, x, y, radius);
  outer.addColorStop(0, hexRgba(MINERAL_TOKENS.pearl, a * 0.85));
  outer.addColorStop(0.32, hexRgba(color, a * 0.56));
  outer.addColorStop(1, hexRgba(color, 0));
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal anamorphic streak
  ctx.translate(x, y);
  ctx.scale(1, 0.044);
  const streak = ctx.createRadialGradient(0, 0, 10, 0, 0, radius * 1.75);
  streak.addColorStop(0, hexRgba(MINERAL_TOKENS.pearl, 0.72 * a));
  streak.addColorStop(1, hexRgba(MINERAL_TOKENS.pearl, 0));
  ctx.fillStyle = streak;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Falling autumn/crimson petals or glowing forge embers with sinusoidal tumble. */
export function drawDriftingLeavesOrEmbers(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number,
  opts: {
    readonly count?: number;
    readonly color?: string;
    readonly speed?: number;
    readonly size?: number;
    readonly alpha?: number;
    readonly seed?: number;
  } = {}
): void {
  const {
    count = 54,
    color = '#FF3C22',
    speed = 1.1,
    size = 1,
    alpha = 0.86,
    seed = 9803,
  } = opts;
  if (alpha <= 0.005) return;
  const dt = (frame / 30) * speed;
  const rng = mulberry32(seed);
  const spanX = width + 520;
  const spanY = height + 420;

  ctx.save();
  for (let j = 0; j < count; j++) {
    const v = Math.pow(rng(), 3);
    const h = 0.37 + v * 1.26;
    const rx = rng();
    const ry = rng();
    const xx = (((rx * spanX - h * dt * 560 + 24 * Math.cos(5 * dt + j)) % spanX) + spanX) % spanX - 240;
    const yy = (((ry * spanY + h * dt * 185 + 44 * Math.sin(3 * dt + j)) % spanY) + spanY) % spanY - 190;
    ctx.save();
    ctx.translate(xx, yy);
    ctx.rotate(((137 * dt + j * 31) * Math.PI) / 180);
    ctx.scale(size * h, h * size * Math.cos(5 * dt + j));
    ctx.fillStyle = hexRgba(j % 3 ? color : '#FF9C5E', alpha);
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.bezierCurveTo(-13, -2, -8, -12, 18, 0);
    ctx.bezierCurveTo(6, 5, -9, 10, -22, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/**
 * 5-tap half-resolution radial speed-blur overlay protecting the focal center
 * (replaces expensive full-screen GLSL radial blur in pure deterministic Canvas 2D).
 */
export function applyRadialSpeedBlur(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  focusX: number,
  focusY: number,
  strength: number,
  width: number,
  height: number
): void {
  const s = clamp01(strength);
  if (s <= 0.025) return;
  const srcBuf = ensureHalfBuffer('src', width, height);
  const sctx = srcBuf.getContext('2d')!;
  const maskBuf = ensureHalfBuffer('mask', width, height);
  const mctx = maskBuf.getContext('2d')!;
  const hw = srcBuf.width;
  const hh = srcBuf.height;
  const hx = focusX * 0.5;
  const hy = focusY * 0.5;

  sctx.clearRect(0, 0, hw, hh);
  sctx.drawImage(source, 0, 0, hw, hh);

  mctx.globalCompositeOperation = 'source-over';
  mctx.clearRect(0, 0, hw, hh);
  for (let i = 1; i <= 5; i++) {
    const zoom = 1 + (i / 5) * 0.056 * s;
    mctx.save();
    mctx.globalAlpha = 0.22 * (1 - i * 0.12);
    mctx.translate(hx * (1 - zoom), hy * (1 - zoom));
    mctx.scale(zoom, zoom);
    mctx.drawImage(srcBuf, 0, 0, hw, hh);
    mctx.restore();
  }

  // Mask out the focal center cleanly so the subject stays razor-sharp while peripheral speed blur ramps outward
  mctx.save();
  mctx.globalCompositeOperation = 'destination-in';
  const ringGrad = mctx.createRadialGradient(
    hx,
    hy,
    Math.min(hw, hh) * 0.2,
    hx,
    hy,
    Math.hypot(hw, hh) * 0.56
  );
  ringGrad.addColorStop(0, 'rgba(0,0,0,0)');
  ringGrad.addColorStop(0.42, 'rgba(0,0,0,0.38)');
  ringGrad.addColorStop(1, 'rgba(0,0,0,1)');
  mctx.fillStyle = ringGrad;
  mctx.fillRect(0, 0, hw, hh);
  mctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.58 * s;
  ctx.drawImage(maskBuf, 0, 0, width, height);
  ctx.restore();
}
