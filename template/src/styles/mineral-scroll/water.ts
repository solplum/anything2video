import {mulberry32} from '../../core/rand';
import {clamp01} from '../../core/time';
import type {SweepWipeState} from '../../core/narrative/occlusion';
import {MINERAL_TOKENS, hexRgba, mixHex} from './palette';

export interface MineralOceanOpts {
  readonly frame: number;
  readonly width: number;
  readonly height: number;
  readonly y0: number;
  readonly speed?: number;
  readonly amp?: number;
  readonly foam?: number;
  readonly nightTint?: number;
}

/** Draw 4 independent multi-harmonic curling mineral wave planes with pearl foam & crest spray. */
export function drawMineralOcean(ctx: CanvasRenderingContext2D, opts: MineralOceanOpts): void {
  const {frame, width, height, y0, speed = 1, amp: rawAmp = 1, foam = 1, nightTint = 0} = opts;
  const amp = Math.max(0, Math.min(3, rawAmp));
  const t = frame / 30;
  const span = width + 380;
  const stepX = Math.max(12, Math.round(width / 136));

  for (let j = 0; j < 4; j++) {
    const rng = mulberry32(8 + j * 97);
    const yy = y0 + (height - y0) * (j * 0.23);
    const shift = (t * speed * (255 + j * 198)) % span;
    const d = 0.43 + 0.21 * j;

    const waveTop = (x: number): number => {
      const u = ((x + shift) / span) * Math.PI * 2;
      return (
        yy -
        amp *
          d *
          (34 * Math.sin(3 * u + 3 * j + t * 2.5) +
            18 * Math.sin(6 * u + t * 3) +
            12 * Math.sin(12 * u + 6 * j + t * 4) +
            6 * Math.sin(24 * u + t * 6))
      );
    };

    const pale = j < 2 ? MINERAL_TOKENS.celadon : '#5AC2C9';
    const baseHex = ['#13586B', '#0C4659', '#073247', '#031522'][j];
    const grad = ctx.createLinearGradient(0, yy - 75, 0, yy + 135);
    grad.addColorStop(0, hexRgba(mixHex(pale, '#274972', nightTint), 0.94));
    grad.addColorStop(0.52, hexRgba(mixHex(baseHex, '#081426', nightTint), 0.97));
    grad.addColorStop(1, '#03101B');

    ctx.beginPath();
    ctx.moveTo(-36, waveTop(-36));
    for (let x = -36 + stepX; x <= width + 60; x += stepX) {
      ctx.lineTo(x, waveTop(x));
    }
    ctx.lineTo(width + 80, height + 40);
    ctx.lineTo(-60, height + 40);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Crisp pearl crest highlight
    ctx.strokeStyle = hexRgba(MINERAL_TOKENS.pearl, 0.72 * foam);
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-36, waveTop(-36));
    for (let x = -36 + stepX; x <= width + 60; x += stepX) {
      ctx.lineTo(x, waveTop(x));
    }
    ctx.stroke();

    // Dynamic foam curls and crest droplets
    const streakCount = 48;
    for (let k = 0; k < streakCount; k++) {
      const rx = (((k * 157.37 - shift + 33 * Math.sin(k * 99)) % span) + span) % span - 160;
      const ry = waveTop(rx);
      const len = 52 + rng() * 125;
      const dd = rng() * 48;
      if (k % 4 !== 0) {
        ctx.strokeStyle = hexRgba(k % 3 ? MINERAL_TOKENS.pearl : '#75C5D7', (0.12 + rng() * 0.44) * foam);
        ctx.lineWidth = 1 + rng() * 2.5;
        ctx.beginPath();
        ctx.moveTo(rx, ry + dd);
        ctx.quadraticCurveTo(rx + len * 0.5, waveTop(rx + len * 0.5) + dd + 5, rx + len, waveTop(rx + len) + dd);
        ctx.stroke();
      } else {
        const a = Math.min(1, amp) * foam;
        ctx.fillStyle = hexRgba('#D2F5E6', a * 0.8);
        ctx.beginPath();
        ctx.moveTo(rx - 12, ry + 5);
        ctx.bezierCurveTo(rx + 23, ry - 14, rx + 53, ry - 21, rx + 89, ry - 10);
        ctx.bezierCurveTo(rx + 55, ry - 15, rx + 54, ry + 6, rx + 26, ry);
        ctx.lineTo(rx + 10, ry + 9);
        ctx.closePath();
        ctx.fill();

        for (let dIdx = 0; dIdx < 4; dIdx++) {
          const v = (t * 2.31 + dIdx * 0.19 + k * 0.19) % 1;
          ctx.fillStyle = hexRgba('#F5F9E7', a * (1 - v));
          ctx.beginPath();
          ctx.arc(rx + 96 * v, ry - 4 - 32 * v * (1 - v) * (dIdx + 1), 1.1 + d * dIdx, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}

/** High-speed trailing wake spray when a subject skims low above the sea. */
export function drawSprayLine(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  frame: number,
  strength: number
): void {
  const s = clamp01(strength);
  if (s <= 0.02) return;
  const t = frame / 30;
  const rng = mulberry32(5401);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 88; i++) {
    const base = rng();
    const spd = 1.12 + rng() * 1.6;
    const dist = 190 + rng() * 470;
    const arc = rng() * 480;
    const jitterY = -14 + rng() * 48;
    const lw = 1 + rng() * 4;
    const v = (base + t * spd) % 1;
    const xx = x - v * dist;
    const yy = y - v * (1 - v) * arc * s + jitterY;
    ctx.strokeStyle = hexRgba(MINERAL_TOKENS.celadon, s * (1 - v));
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx - 19 * v, yy + 8 * v - 3);
    ctx.stroke();
  }
  ctx.restore();
}

/** Structured multi-tone foam wall sweep for occluded fast cuts (opaque solid backdrop + undulating wave crest). */
export function drawFoamWall(
  ctx: CanvasRenderingContext2D,
  wipe: SweepWipeState,
  width: number,
  height: number,
  flip = false
): void {
  if (!wipe.active || wipe.coverage <= 0.005) return;
  const palette = ['#0A495A', '#1B7B88', '#8FE2DC', '#FFF9DF'];
  const rng = mulberry32(619);
  const scaleX = width / 1920;
  const scaleY = height / 1080;

  const coverW = Math.max(0, wipe.coverTo - wipe.coverFrom);
  if (coverW <= 1) return;

  ctx.save();
  if (flip) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  const coverAlpha = clamp01(0.65 + 0.35 * wipe.coverage);
  const rev = wipe.cutActive;
  const tideGrad = ctx.createLinearGradient(wipe.coverFrom, 0, wipe.coverTo, 0);
  tideGrad.addColorStop(0, hexRgba(rev ? '#FFF9DF' : '#072334', coverAlpha));
  tideGrad.addColorStop(rev ? 0.14 : 0.72, hexRgba(rev ? '#4FB9BE' : '#0C5667', coverAlpha));
  tideGrad.addColorStop(rev ? 0.52 : 0.9, hexRgba(rev ? '#0C5667' : '#4FB9BE', coverAlpha));
  tideGrad.addColorStop(1, hexRgba(rev ? '#072334' : '#FFF9DF', coverAlpha));
  ctx.fillStyle = tideGrad;
  ctx.fillRect(wipe.coverFrom, -40, coverW, height + 80);

  // Organic foam crest billows anchored at the active frontier edge `wipe.leadPos`
  const crestSpread = Math.min(1, wipe.coverage * 2.2);
  const rows = 26;
  for (let j = 0; j < rows; j++) {
    const jitterX = (rng() * 2 - 1) * 120 * scaleX;
    const cx = wipe.leadPos + jitterX;
    const cy = (48 * j - 60) * scaleY;
    const r = (85 + rng() * 135) * scaleX * crestSpread;
    if (r <= 1) continue;
    const surfGrad = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    surfGrad.addColorStop(0, hexRgba(palette[(j + 2) % 4], 0.72 * crestSpread));
    surfGrad.addColorStop(0.6, hexRgba(palette[j % 4], 0.36 * crestSpread));
    surfGrad.addColorStop(1, hexRgba(palette[0], 0));
    ctx.fillStyle = surfGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  if (wipe.flashIntensity > 0.03) {
    const glow = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, width * 0.72);
    glow.addColorStop(0, hexRgba('#E0F6EA', wipe.flashIntensity * 0.42));
    glow.addColorStop(1, hexRgba('#0C6373', 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}

/** 64-strip segmented deterministic water mirror reflection with cyan absorption and light shimmer. */
export function drawWaterReflection(
  ctx: CanvasRenderingContext2D,
  source: HTMLCanvasElement,
  waterY: number,
  frame: number,
  width: number,
  height: number
): void {
  if (waterY <= 0 || waterY >= height) return;
  const reflectH = height - waterY;
  const strips = 64;
  const t = frame / 30;
  const f = t * 2.85;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, waterY, width, reflectH);
  ctx.clip();

  // Base cyan water absorption
  ctx.fillStyle = '#06202C';
  ctx.fillRect(0, waterY, width, reflectH);

  for (let i = 0; i < strips; i++) {
    const u0 = i / strips;
    const u1 = (i + 1) / strips;
    const dy0 = waterY + u0 * reflectH;
    const dy1 = waterY + u1 * reflectH;
    const sh = Math.max(1, dy1 - dy0 + 1);
    const srcY = Math.max(0, waterY - 1.24 * (dy0 - waterY) - sh);
    const waveOffset =
      Math.sin(u0 * 24 + f * 1.4) * (4 + u0 * 18) + Math.cos(u0 * 51 - f * 2.1) * (2 + u0 * 8);
    const alpha = Math.max(0.24, 0.78 - 0.42 * u0);

    ctx.globalAlpha = alpha;
    if (srcY + sh <= waterY) {
      ctx.drawImage(source, 0, srcY, width, sh, waveOffset, dy0, width, sh);
    }
    // Horizontal shimmer line on wave ridges
    const crest = 0.5 + 0.5 * Math.sin(u0 * 37 - f * 2.7 + Math.cos(u0 * 17 + f));
    if (crest > 0.82) {
      ctx.globalAlpha = (crest - 0.82) * 3.2;
      ctx.fillStyle = '#BFEBE0';
      const x0 = ((i * 211 + f * 64) % (width * 0.75));
      ctx.fillRect(x0, dy0, 48 + (i % 5) * 24, Math.max(1, sh * 0.45));
    }
  }

  // Subtle teal wash over reflection
  const wash = ctx.createLinearGradient(0, waterY, 0, height);
  wash.addColorStop(0, 'rgba(10, 48, 62, 0.18)');
  wash.addColorStop(1, 'rgba(5, 22, 34, 0.55)');
  ctx.globalAlpha = 1;
  ctx.fillStyle = wash;
  ctx.fillRect(0, waterY, width, reflectH);
  ctx.restore();
}
