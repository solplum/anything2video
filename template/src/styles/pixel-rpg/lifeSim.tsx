import React, {useLayoutEffect, useRef} from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  FONT_SERIF,
  LiveStatHUD,
  MilestoneCard,
  SPRING,
  springTo,
  stepFrame,
  useFilm,
  type CameraState,
  type LiveStatHudSpec,
  type ManifestBuilder,
  type MilestoneCardSpec,
} from '../../core';
import {
  type DramaPose,
  type PageFlipState,
  type StrikePose,
  type WalkPose,
  type WritingState,
} from '../../core/narrative';

export const BAYER_4X4: readonly (readonly [number, number, number, number])[] = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SIM_PALETTE: ReadonlyArray<readonly [number, number, number]> = [
  [14, 16, 26],
  [26, 30, 48],
  [44, 52, 78],
  [76, 86, 116],
  [152, 92, 44],
  [224, 152, 56],
  [252, 224, 134],
  [224, 67, 40],
  [235, 228, 208],
  [242, 198, 156],
  [54, 128, 116],
];

export type LifeSimSound =
  | 'stat_tick'
  | 'stat_breakthrough'
  | 'chip_confirm'
  | 'chip_levelup'
  | 'footstep_gravel'
  | 'puddle_step'
  | 'blade_clash'
  | 'page_flip';

export function emitLifeSimEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: LifeSimSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.6,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export function quantizeBayerColor(
  x: number,
  y: number,
  r: number,
  g: number,
  b: number
): readonly [number, number, number] {
  const threshold = (BAYER_4X4[y & 3][x & 3] / 16 - 0.5) * 44;
  const rr = r + threshold;
  const gg = g + threshold;
  const bb = b + threshold;
  let best = SIM_PALETTE[0];
  let bestDist = Infinity;
  for (const col of SIM_PALETTE) {
    const dr = rr - col[0];
    const dg = gg - col[1];
    const db = bb - col[2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestDist) {
      bestDist = d;
      best = col;
    }
  }
  return best;
}

export type LifeMontagePreset = 'stadium' | 'bedroom' | 'city-night' | 'summit';

export interface PixelKineticsState {
  readonly camera?: CameraState;
  readonly walkPose?: WalkPose;
  readonly dramaPose?: DramaPose;
  readonly writingState?: WritingState;
  readonly pageFlipState?: PageFlipState;
  readonly strikePose?: StrikePose;
  readonly footstepContacts?: ReadonlyArray<{readonly x: number; readonly ageFrames: number}>;
  readonly hideBackdropScoreboard?: boolean;
}

function summitRidgeY(x: number): number {
  const base = x >= 148 ? 64 : 96 - Math.max(0, x - 60) * 0.364;
  return base + Math.sin(x * 0.32) * 1.4;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

function setWorldPx(buf: Float32Array, w: number, h: number, x: number, y: number, r: number, g: number, b: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= w || iy < 0 || iy >= h) return;
  const off = (iy * w + ix) * 3;
  buf[off] = r;
  buf[off + 1] = g;
  buf[off + 2] = b;
}

function drawSegPx(
  buf: Float32Array,
  w: number,
  h: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thick: number,
  col: RGB
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const cx = x0 + (x1 - x0) * t;
    const cy = y0 + (y1 - y0) * t;
    for (let dy = -Math.floor(thick / 2); dy <= Math.floor(thick / 2); dy++) {
      for (let dx = -Math.floor(thick / 2); dx <= Math.floor(thick / 2); dx++) {
        setWorldPx(buf, w, h, cx + dx, cy + dy, col.r, col.g, col.b);
      }
    }
  }
}

function fillRectPx(buf: Float32Array, w: number, h: number, x0: number, y0: number, rw: number, rh: number, col: RGB): void {
  for (let y = Math.floor(y0); y < Math.floor(y0 + rh); y++) {
    for (let x = Math.floor(x0); x < Math.floor(x0 + rw); x++) {
      setWorldPx(buf, w, h, x, y, col.r, col.g, col.b);
    }
  }
}

function drawMontageFrame(
  ctx: CanvasRenderingContext2D,
  preset: LifeMontagePreset,
  stepped: number,
  logicalW: number,
  logicalH: number,
  kinetics?: PixelKineticsState
): void {
  const buf = new Float32Array(logicalW * logicalH * 3);
  const img = ctx.createImageData(logicalW, logicalH);
  const data = img.data;
  const phase = stepped * 0.14;
  const bob = stepped % 16 < 8 ? 0 : -1;
  const sweep = kinetics?.camera ? 0 : Math.sin(phase) * 18;
  const hasStadiumActor = Boolean(kinetics?.strikePose);
  const hasSummitActor = Boolean(kinetics?.walkPose || kinetics?.dramaPose);

  for (let y = 0; y < logicalH; y++) {
    for (let x = 0; x < logicalW; x++) {
      let r = 16 + (y / logicalH) * 14;
      let g = 18 + (y / logicalH) * 14;
      let b = 30 + (y / logicalH) * 20;

      if (preset === 'stadium') {
        const beamPhase = kinetics?.strikePose?.phase === 'impact' ? 1.15 : 0.72;
        const beam1 = Math.max(0, 1 - Math.abs(x - (66 + sweep * 0.4 + y * 0.52)) / (8 + y * 0.24));
        const beam2 = Math.max(0, 1 - Math.abs(x - (174 - sweep * 0.4 - y * 0.52)) / (8 + y * 0.24));
        const cone = Math.min(1, beam1 * beamPhase + beam2 * beamPhase) * (y > 8 && y < 108 ? 1 : 0.2);
        r += cone * 195;
        g += cone * 140;
        b += cone * 52;
        if (y >= 96) {
          const glow = Math.max(0, 1 - Math.abs(x - 120) / 72) * 0.75;
          r = 34 + glow * 135;
          g = 36 + glow * 95;
          b = 54 + glow * 40;
          if (y === 96 && x > 66 && x < 174) {
            r = 230;
            g = 185;
            b = 98;
          }
        }
        if (!kinetics?.hideBackdropScoreboard && x >= 86 && x <= 154 && y >= 14 && y <= 40) {
          const border = x === 86 || x === 154 || y === 14 || y === 40;
          if (border) {
            r = 224;
            g = 152;
            b = 56;
          } else if (y <= 21) {
            r = 188;
            g = 48;
            b = 34;
          } else {
            r = 20;
            g = 24;
            b = 36;
          }
        }
        if (!hasStadiumActor) {
          const hx = x - 120;
          const hy = y - (70 + bob);
          if (Math.abs(hx) <= 3 && hy >= 0 && hy <= 5) {
            r = 242;
            g = 198;
            b = 156;
          } else if (
            (Math.abs(hx) <= 5 && hy >= 6 && hy <= 16) ||
            ((Math.abs(hx + 3) <= 1 || Math.abs(hx - 3) <= 1) && hy >= 17 && hy <= 25)
          ) {
            r = 224;
            g = 67;
            b = 40;
          } else if ((Math.abs(hx + 7) <= 1 || Math.abs(hx - 7) <= 1) && hy >= -4 && hy <= 7) {
            r = 235;
            g = 186;
            b = 140;
          } else if (Math.abs(hx) <= 22 && hy === -5) {
            r = 235;
            g = 228;
            b = 208;
          } else if ((Math.abs(hx + 20) <= 3 || Math.abs(hx - 20) <= 3) && hy >= -10 && hy <= 0) {
            r = 250;
            g = 200;
            b = 72;
          }
        }
      } else if (preset === 'bedroom') {
        const lampDist = Math.hypot(x - (146 + sweep * 0.2), y - 48);
        const warm = Math.max(0, 1 - lampDist / 84);
        r = 26 + warm * 195;
        g = 28 + warm * 145;
        b = 42 + warm * 55;
        if (y > 88) {
          r = 76 + warm * 80;
          g = 52 + warm * 46;
          b = 36 + warm * 22;
        }
        if (x > 26 && x < 72 && y > 22 && y < 64) {
          r = 38 + Math.sin(stepped * 0.08 + x * 0.1) * 14;
          g = 64 + Math.cos(stepped * 0.07) * 16;
          b = 108;
        }
      } else if (preset === 'city-night') {
        const horizon = 78;
        if (y < horizon) {
          const parX = Math.floor(x + (kinetics?.walkPose ? (kinetics.walkPose.worldX - 400) * 0.03 : 0));
          const building = ((Math.floor(parX / 18) * 37) % 34) + 22;
          if (y > building) {
            r = 20;
            g = 24;
            b = 38;
            if ((parX % 6 === 2 || parX % 6 === 4) && y % 7 === 3 && ((parX + y + Math.floor(stepped / 12)) % 5 !== 0)) {
              r = 246;
              g = 204;
              b = 98;
            }
          }
        } else {
          const focusX = kinetics?.walkPose ? (kinetics.walkPose.worldX / 1920) * logicalW : 120 + sweep * 1.4;
          const roadGlow = Math.max(0, 1 - Math.abs(x - focusX) / 56);
          r = 24 + roadGlow * 145;
          g = 28 + roadGlow * 96;
          b = 42 + roadGlow * 48;
          if (y === 96 && ((x + stepped * 2) % 14) < 7) {
            r = 235;
            g = 202;
            b = 108;
          }
        }
      } else {
        const liftShift = kinetics?.dramaPose ? Math.max(0, -kinetics.dramaPose.headPitchDeg) * 0.9 : 0;
        const sunBaseLift = kinetics?.dramaPose ? 0 : Math.min(18, stepped * 0.08);
        const sunDist = Math.hypot(x - 148, y - (48 - Math.min(18, sunBaseLift + liftShift) + Math.sin(phase * 0.5) * 3));
        const sunGlow = Math.max(0, 1 - sunDist / (86 + Math.cos(phase * 0.45) * 10));
        r = 28 + sunGlow * 220;
        g = 34 + sunGlow * 150;
        b = 62 + sunGlow * 78;
        const ridgeY = hasSummitActor
          ? summitRidgeY(x)
          : 82 + Math.sin(x * 0.06) * 12 + Math.cos(x * 0.14) * 6;
        if (y > ridgeY) {
          r = 18 + sunGlow * 45;
          g = 22 + sunGlow * 28;
          b = 36 + sunGlow * 18;
        }
        if (!hasSummitActor && Math.abs(x - 120) <= 3 && Math.abs(y - (ridgeY - 8 + bob)) <= 7) {
          r = 232;
          g = 78;
          b = 44;
        }
      }

      const off = (y * logicalW + x) * 3;
      buf[off] = r;
      buf[off + 1] = g;
      buf[off + 2] = b;
    }
  }

  const SKIN: RGB = {r: 242, g: 198, b: 156};
  const HAIR: RGB = {r: 44, g: 34, b: 30};
  const COAT: RGB = {r: 76, g: 102, b: 146};
  const JACKET_RED: RGB = {r: 224, g: 67, b: 40};
  const PANTS: RGB = {r: 26, g: 32, b: 54};
  const GOLD: RGB = {r: 252, g: 224, b: 134};
  const PAPER: RGB = {r: 235, g: 228, b: 208};
  const INK: RGB = {r: 44, g: 52, b: 78};
  const WATER: RGB = {r: 140, g: 210, b: 240};

  if (preset === 'bedroom' && (kinetics?.dramaPose || kinetics?.writingState || kinetics?.pageFlipState)) {
    const dp = kinetics.dramaPose;
    const breathY = dp ? Math.round(dp.breathY * 0.45) : 0;
    const pitchPx = dp ? Math.round(dp.headPitchDeg * 0.18) : 2;
    const headX = 96;
    const headY = 66 + breathY + pitchPx;
    fillRectPx(buf, logicalW, logicalH, 86, 76 + breathY, 18, 13, COAT);
    fillRectPx(buf, logicalW, logicalH, headX - 6, headY - 6, 12, 11, HAIR);
    fillRectPx(buf, logicalW, logicalH, headX - 4, headY - 2, 9, 7, SKIN);
    if (!dp || dp.eyeOpen >= 0.3) {
      setWorldPx(buf, logicalW, logicalH, headX + 2, headY + 1, 14, 16, 26);
    }

    const nbX = 114;
    const nbY = 82;
    fillRectPx(buf, logicalW, logicalH, nbX, nbY, 28, 12, PAPER);
    drawSegPx(buf, logicalW, logicalH, nbX + 14, nbY, nbX + 14, nbY + 11, 1, GOLD);
    const pf = kinetics.pageFlipState;
    const ws = kinetics.writingState;
    const isTurning = pf?.phase === 'turning';
    const isAfter = pf?.phase === 'after';

    if (isAfter) {
      for (let ln = 0; ln < 3; ln++) {
        drawSegPx(buf, logicalW, logicalH, nbX + 2, nbY + 3 + ln * 3, nbX + 11, nbY + 3 + ln * 3, 1, INK);
      }
    } else if (!isTurning) {
      const done = Math.min(3, ws?.completedLines ?? 2);
      for (let ln = 0; ln < done; ln++) {
        drawSegPx(buf, logicalW, logicalH, nbX + 16, nbY + 3 + ln * 3, nbX + 25, nbY + 3 + ln * 3, 1, INK);
      }
      if (ws?.active && ws.lineIndex < 3) {
        const yL = nbY + 3 + ws.lineIndex * 3;
        const xEnd = nbX + 16 + Math.round(9 * ws.lineProgress);
        drawSegPx(buf, logicalW, logicalH, nbX + 16, yL, xEnd, yL, 1, INK);
        drawSegPx(buf, logicalW, logicalH, 98, 80 + breathY, xEnd, yL, 2, COAT);
        drawSegPx(buf, logicalW, logicalH, xEnd, yL, xEnd + 3, yL - 4, 1, GOLD);
      }
    }
    if (isTurning && pf) {
      const curl = Math.round((1 - pf.progress * 2) * 12);
      const lift = Math.round(Math.sin(pf.progress * Math.PI) * 7);
      const flapLeft = nbX + 14 + Math.min(0, curl);
      const flapW = Math.max(5, Math.abs(curl));
      const flapTop = nbY - lift;
      fillRectPx(
        buf,
        logicalW,
        logicalH,
        flapLeft,
        flapTop,
        flapW,
        11,
        {r: 252, g: 248, b: 238}
      );
      for (let ln = 0; ln < 3; ln++) {
        const ly = flapTop + 2 + ln * 3;
        drawSegPx(buf, logicalW, logicalH, flapLeft + 1, ly, flapLeft + flapW - 2, ly, 1, {r: 14, g: 16, b: 26});
      }
      drawSegPx(buf, logicalW, logicalH, 98, 80 + breathY, nbX + 14 + curl, flapTop, 2, COAT);
    }
    fillRectPx(buf, logicalW, logicalH, 148, 44, 10, 6, GOLD);
    drawSegPx(buf, logicalW, logicalH, 154, 50, 158, 88, 2, {r: 44, g: 52, b: 78});
  }

  if (preset === 'city-night' && kinetics?.walkPose) {
    const wp = kinetics.walkPose;
    const cx = Math.round((wp.worldX / 1920) * logicalW);
    const hipY = Math.round(77 + wp.hipBobY * 0.25);
    const fStride = Math.sin(wp.frontThighDeg * (Math.PI / 180)) * 7;
    const bStride = Math.sin(wp.backThighDeg * (Math.PI / 180)) * 7;
    const armSwing = Math.sin(wp.frontShoulderDeg * (Math.PI / 180)) * 6;
    drawSegPx(buf, logicalW, logicalH, cx, hipY, cx + bStride, 95, 2, PANTS);
    drawSegPx(buf, logicalW, logicalH, cx, hipY, cx + fStride, 95, 2, {r: 44, g: 58, b: 92});
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 11, 7, 11, JACKET_RED);
    drawSegPx(buf, logicalW, logicalH, cx, hipY - 8, cx + armSwing, hipY - 1, 2, SKIN);
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 18, 7, 7, SKIN);
    fillRectPx(buf, logicalW, logicalH, cx - 4, hipY - 19, 8, 3, HAIR);

    for (const c of kinetics.footstepContacts ?? []) {
      const sx = Math.round((c.x / 1920) * logicalW);
      const rRing = 3 + c.ageFrames * 1.4;
      for (let a = 0; a < 12; a++) {
        const ang = (a / 12) * Math.PI * 2;
        setWorldPx(buf, logicalW, logicalH, sx + Math.cos(ang) * rRing, 96 + Math.sin(ang) * 1.8, WATER.r, WATER.g, WATER.b);
      }
      if (c.ageFrames < 7) {
        const hop = Math.sin((c.ageFrames / 7) * Math.PI) * 5;
        setWorldPx(buf, logicalW, logicalH, sx - c.ageFrames * 0.8, 95 - hop, WATER.r, WATER.g, WATER.b);
        setWorldPx(buf, logicalW, logicalH, sx + c.ageFrames * 0.8, 95 - hop, WATER.r, WATER.g, WATER.b);
      }
    }
  }

  if (hasStadiumActor && preset === 'stadium') {
    const sp = kinetics!.strikePose!;
    const cx = Math.round((sp.worldX / 1920) * logicalW);
    const squatPx = Math.round(sp.crouchY * 0.25);
    const hipY = 85 + squatPx;
    const liftNorm = Math.max(0, Math.min(1, (-sp.weaponAngleDeg - 140) / 145));
    const barY = Math.round(hipY + 8 - liftNorm * 30);
    drawSegPx(buf, logicalW, logicalH, cx - 3, hipY, cx - 5, 96, 2, PANTS);
    drawSegPx(buf, logicalW, logicalH, cx + 3, hipY, cx + 5, 96, 2, PANTS);
    fillRectPx(buf, logicalW, logicalH, cx - 4, hipY - 11, 9, 11, JACKET_RED);
    drawSegPx(buf, logicalW, logicalH, cx - 4, hipY - 8, cx - 7, barY, 2, SKIN);
    drawSegPx(buf, logicalW, logicalH, cx + 4, hipY - 8, cx + 7, barY, 2, SKIN);
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 18, 7, 7, SKIN);
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 19, 7, 2, HAIR);
    drawSegPx(buf, logicalW, logicalH, cx - 22, barY, cx + 22, barY, 1, PAPER);
    fillRectPx(buf, logicalW, logicalH, cx - 23, barY - 4, 5, 9, GOLD);
    fillRectPx(buf, logicalW, logicalH, cx + 19, barY - 4, 5, 9, GOLD);
    if (sp.impactIntensity > 0.05) {
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2;
        const rad = 10 + (1 - sp.impactIntensity) * 18;
        setWorldPx(buf, logicalW, logicalH, cx + Math.cos(ang) * rad, barY + Math.sin(ang) * rad * 0.7, GOLD.r, GOLD.g, GOLD.b);
      }
    }
  }

  if (hasSummitActor && preset === 'summit') {
    const wp = kinetics?.walkPose;
    const dp = kinetics?.dramaPose;
    const cx = wp ? Math.round((wp.worldX / 1920) * logicalW) : 148;
    const ridgeAtC = summitRidgeY(cx);
    const hipY = Math.round(ridgeAtC - 7 + (wp?.hipBobY ?? 0) * 0.25);
    const fStride = wp ? Math.sin(wp.frontThighDeg * (Math.PI / 180)) * 4 : 2;
    const bStride = wp ? Math.sin(wp.backThighDeg * (Math.PI / 180)) * 4 : -2;
    drawSegPx(buf, logicalW, logicalH, cx, hipY, cx + bStride, ridgeAtC, 2, PANTS);
    drawSegPx(buf, logicalW, logicalH, cx, hipY, cx + fStride, ridgeAtC, 2, {r: 44, g: 58, b: 92});
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 9, 7, 9, JACKET_RED);
    const scarfWag = Math.round(Math.sin(stepped * 0.35) * 2);
    drawSegPx(buf, logicalW, logicalH, cx - 2, hipY - 8, cx - 10, hipY - 9 + scarfWag, 2, GOLD);
    const headPitchPx = dp ? Math.round(dp.headPitchDeg * 0.14) : 0;
    fillRectPx(buf, logicalW, logicalH, cx - 2, hipY - 15 + headPitchPx, 6, 6, SKIN);
    fillRectPx(buf, logicalW, logicalH, cx - 3, hipY - 17 + headPitchPx, 7, 2, HAIR);
    if (!dp || dp.eyeOpen >= 0.3) {
      setWorldPx(buf, logicalW, logicalH, cx + 2, hipY - 13 + headPitchPx, 14, 16, 26);
    }
  }

  const cam = kinetics?.camera;
  const zoom = cam ? cam.zoom : 1;
  const camCx = cam ? (cam.cx / 1920) * logicalW : logicalW / 2;
  const camCy = cam ? (cam.cy / 1080) * logicalH : logicalH / 2;
  const rotRad = cam?.rot ? -(cam.rot * Math.PI) / 180 : 0;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);

  for (let sy = 0; sy < logicalH; sy++) {
    for (let sx = 0; sx < logicalW; sx++) {
      const dx = sx - logicalW / 2;
      const dy = sy - logicalH / 2;
      const rx = rotRad !== 0 ? dx * cosR - dy * sinR : dx;
      const ry = rotRad !== 0 ? dx * sinR + dy * cosR : dy;
      const wx = Math.min(logicalW - 1, Math.max(0, Math.round(rx / zoom + camCx)));
      const wy = Math.min(logicalH - 1, Math.max(0, Math.round(ry / zoom + camCy)));
      const srcOff = (wy * logicalW + wx) * 3;
      const [qr, qg, qb] = quantizeBayerColor(sx, sy, buf[srcOff], buf[srcOff + 1], buf[srcOff + 2]);
      const off = (sy * logicalW + sx) * 4;
      data[off] = qr;
      data[off + 1] = qg;
      data[off + 2] = qb;
      data[off + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export interface PixelLifeMontageStageProps extends PixelKineticsState {
  readonly preset?: LifeMontagePreset;
  readonly stepFps?: number;
  readonly logicalWidth?: number;
  readonly logicalHeight?: number;
  readonly children?: React.ReactNode;
}

export const PixelLifeMontageStage: React.FC<PixelLifeMontageStageProps> = ({
  preset = 'stadium',
  stepFps = 6,
  logicalWidth = 240,
  logicalHeight = 135,
  camera,
  walkPose,
  dramaPose,
  writingState,
  pageFlipState,
  strikePose,
  footstepContacts,
  hideBackdropScoreboard,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stepped = stepFrame(frame, stepFps, 30);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawMontageFrame(ctx, preset, stepped, logicalWidth, logicalHeight, {
      camera,
      walkPose,
      dramaPose,
      writingState,
      pageFlipState,
      strikePose,
      footstepContacts,
      hideBackdropScoreboard,
    });
  }, [
    preset,
    stepped,
    logicalWidth,
    logicalHeight,
    camera,
    walkPose,
    dramaPose,
    writingState,
    pageFlipState,
    strikePose,
    footstepContacts,
    hideBackdropScoreboard,
  ]);

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: '#0E101A'}}>
      <canvas
        ref={canvasRef}
        width={logicalWidth}
        height={logicalHeight}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          imageRendering: 'pixelated',
        }}
      />
      {children}
    </div>
  );
};

export const SystemLifeHud: React.FC<{
  readonly ticker: Extract<LiveStatHudSpec, {variant: 'single-ticker'}>;
  readonly milestone?: MilestoneCardSpec;
}> = ({ticker, milestone}) => (
  <>
    <LiveStatHUD spec={ticker} />
    {milestone && <MilestoneCard spec={milestone} />}
  </>
);

export const PixelScoreboardProp: React.FC<{
  readonly title: string;
  readonly mainValue: string;
  readonly subtext: string;
}> = ({title, mainValue, subtext}) => {
  const {width} = useFilm();
  const compact = width < 1200;
  return (
    <div
      style={{
        position: 'absolute',
        left: compact ? 278 : 696,
        top: compact ? 420 : 82,
        width: compact ? 524 : 528,
        height: 184,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 16px 16px',
        boxSizing: 'border-box',
        backgroundColor: 'rgba(18, 22, 34, 0.86)',
        border: '3px solid #E09838',
        pointerEvents: 'none',
      }}
    >
      <div style={{fontFamily: FONT_MONO, fontSize: 24, fontWeight: 800, letterSpacing: '0.14em', color: '#FCE086'}}>
        {title}
      </div>
      <div style={{fontFamily: FONT_MONO, fontSize: 48, fontWeight: 900, color: '#FFFFFF', letterSpacing: '0.06em'}}>
        {mainValue}
      </div>
      <div style={{fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700, color: '#9BE4A8', letterSpacing: '0.08em'}}>
        {subtext}
      </div>
    </div>
  );
};

export const PixelNewspaperProp: React.FC<{
  readonly masthead: string;
  readonly tag: string;
  readonly headline: string;
  readonly deck: string;
  readonly enterFrame?: number;
}> = ({masthead, tag, headline, deck, enterFrame = 1}) => {
  const {frame, width} = useFilm();
  if (frame < enterFrame) return null;
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.snappy);
  const compact = width < 1200;
  return (
    <div
      style={{
        position: 'absolute',
        right: compact ? 64 : 76,
        top: compact ? 760 : 300,
        width: compact ? 520 : 470,
        transform: `translateY(${(1 - pop) * 32}px) rotate(-6deg)`,
        backgroundColor: '#EFE7D2',
        border: '4px solid #1E2028',
        boxShadow: '12px 14px 0 rgba(8, 10, 16, 0.72)',
        padding: '18px 24px',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          borderBottom: '3px solid #1E2028',
          paddingBottom: 6,
          display: 'flex',
          justifyContent: 'space-between',
          fontFamily: FONT_SERIF,
          fontWeight: 900,
          fontSize: 24,
          color: '#1E2028',
        }}
      >
        <span>{masthead}</span>
        <span style={{color: '#B93B32'}}>{tag}</span>
      </div>
      <div style={{marginTop: 10, fontFamily: FONT_SANS, fontWeight: 900, fontSize: 42, color: '#181A22', lineHeight: 1.1}}>
        {headline}
      </div>
      <div style={{marginTop: 8, fontFamily: FONT_SANS, fontWeight: 700, fontSize: 22, color: '#5C4D3C', whiteSpace: 'nowrap'}}>
        {deck}
      </div>
    </div>
  );
};
