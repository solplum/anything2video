import React from 'react';
import {useFilm} from '../../core/film';
import {seg, clamp01} from '../../core/time';
import {evalFlyby, evalSweepWipe} from '../../core/narrative/occlusion';
import {impactKick, powerIn, powerOut, rushCurve} from '../../core/narrative/dynamics';
import {
  MINERAL_TOKENS,
  MineralEraMark,
  MineralImpactFrame,
  MineralStage,
  drawBallisticBurst,
  drawBirdFlock,
  drawCinnabarStone,
  drawDriftingLeavesOrEmbers,
  drawFoamWall,
  drawImpactFlash,
  drawLightning,
  drawMineralBackdrop,
  drawMineralOcean,
  drawMythicBird,
  drawSprayLine,
  drawSurfExplosion,
  drawWaterRipples,
  drawWindStreaks,
  getMythicBirdSockets,
  type ApertureSpec,
  type FlightPose,
  type MineralDrawContext,
  type MineralMoment,
  type MineralShot,
} from '../../styles/mineral-scroll';
import {
  drawArchBridge,
  drawHarborBridge,
  drawIronChainForge,
  drawModernGantryHoist,
  drawPerspectiveBridgeDash,
  drawSeaDragon,
  drawSeaStack,
} from './Structures';

// 960 frames = 32.0s @ 30fps; 5 narrative beats split into 11 rapid high-tension shots.
export const MINERAL_DEMO_SHOTS: readonly MineralShot[] = [
  {id: 'S01', phase: 'tempest', theme: 'storm', fromFrame: 1, toFrame: 75, impactFrames: [42], zoomBurstFrames: [42], sound: 'war_drum'},
  {id: 'S02', phase: 'skim', theme: 'storm', fromFrame: 76, toFrame: 180, zoomBurstFrames: [122, 178], sound: 'speed_whoosh'},
  {id: 'S03', phase: 'clash', theme: 'storm', fromFrame: 181, toFrame: 276, impactFrames: [215], zoomBurstFrames: [215], sound: 'ember_whoosh'},
  {id: 'S04', phase: 'plunge', theme: 'storm', fromFrame: 277, toFrame: 366, impactFrames: [342], zoomBurstFrames: [342], sound: 'blade_ink_slash', secondarySound: {frame: 328, type: 'speed_whoosh', gain: 0.45}},
  {id: 'S05', phase: 'skim', theme: 'storm', fromFrame: 367, toFrame: 420, zoomBurstFrames: [418], sound: 'archival_swell'},
  {id: 'S06', phase: 'span', theme: 'jade', fromFrame: 421, toFrame: 504, impactFrames: [468], zoomBurstFrames: [468], sound: 'chime'},
  {id: 'S07', phase: 'forge', theme: 'forge', fromFrame: 505, toFrame: 591, impactFrames: [538, 560], zoomBurstFrames: [538, 560], sound: 'chain_snap'},
  {id: 'S08', phase: 'span', theme: 'jade', fromFrame: 592, toFrame: 675, impactFrames: [640], zoomBurstFrames: [640], sound: 'gong_hit'},
  {id: 'S09', phase: 'dash', theme: 'dusk', fromFrame: 676, toFrame: 786, zoomBurstFrames: [765], sound: 'speed_whoosh'},
  {id: 'S10', phase: 'dash', theme: 'dusk', fromFrame: 787, toFrame: 840, zoomBurstFrames: [835], sound: 'zip_pan'},
  {id: 'S11', phase: 'harbor', theme: 'dusk', fromFrame: 841, toFrame: 960, sound: 'bell'},
];

export const MINERAL_DEMO_TITLE_WINDOW = {fromFrame: 848, toFrame: 960} as const;

export const MINERAL_ERA_MARKS = [
  {id: 'era-sui', era: '隋', title: '赵州石桥', fromFrame: 425, toFrame: 500, side: 'left' as const},
  {id: 'era-ming', era: '明', title: '锻铁成环', fromFrame: 509, toFrame: 588, side: 'left' as const},
  {id: 'era-modern', era: '近代', title: '钢桁合龙', fromFrame: 592, toFrame: 675, side: 'left' as const},
  {id: 'era-today', era: '今天', title: '跨海大桥', fromFrame: 844, toFrame: 930, side: 'left' as const},
] as const;

const S05_S06_WIPE = {cutFrame: 420, leadFrames: 24, trailFrames: 24, direction: 'left-to-right'} as const;
const S10_S11_WIPE = {cutFrame: 840, leadFrames: 12, trailFrames: 12, direction: 'right-to-left'} as const;

function s04BirdPose(frame: number, width: number, height: number, isPortrait: boolean): FlightPose {
  const t = frame / 30;
  const diveP = rushCurve(frame, 277, 342, 3.4);
  const progress = seg(frame, 277, 366);
  const fold = clamp01(seg(frame, 295, 336));
  const bx = width * 0.48 + 75 * Math.sin(t * 4);
  const by = height * (0.14 + 0.56 * diveP);
  return {
    x: bx,
    y: by,
    scale: (isPortrait ? 0.64 : 0.84) + 0.34 * Math.sin(progress * Math.PI),
    pitchDeg: 68 + 14 * fold,
    yawDeg: -38,
    bankDeg: 26 * Math.cos(t * 4),
    grip: frame < 328 ? 1 : 0,
    glide: 0.84,
    fold: 0.62 * fold,
  };
}

function drawPillarCurtain(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number
): void {
  const wipe = evalSweepWipe(frame, {...S10_S11_WIPE, width, height});
  const curtainW = Math.max(0, wipe.coverTo - wipe.coverFrom);
  if (!wipe.active || curtainW <= 1) return;
  ctx.save();
  const colGrad = ctx.createLinearGradient(wipe.coverFrom, 0, wipe.coverTo, 0);
  colGrad.addColorStop(0, '#071320');
  colGrad.addColorStop(0.32, '#0D2638');
  colGrad.addColorStop(1, '#040C16');
  ctx.fillStyle = colGrad;
  ctx.fillRect(wipe.coverFrom, -20, curtainW, height + 40);
  ctx.fillStyle = '#FF8538';
  ctx.fillRect(wipe.leadPos - 5, -20, 10, height + 40);
  ctx.restore();
}

function drawSceneFrame(draw: MineralDrawContext) {
  const {ctx, moment, aperture, frame, width, height, isPortrait} = draw;
  const {shot, localFrame, progress} = moment;
  const t = frame / 30;
  const waterY = Math.round(height * (isPortrait ? 0.65 : 0.7));

  if (shot.id === 'S01') {
    const zoom = 1.02 + 0.16 * rushCurve(frame, 1, 42, 2.2);
    drawMineralBackdrop(ctx, {theme: 'storm', seed: 17, width, height}, frame * 3.8, zoom);
    drawWindStreaks(ctx, frame, width, height, {speed: 1.9, angleRad: -1.14, count: 120, color: '#B9D9DA', alpha: 0.66});
    drawMineralOcean(ctx, {frame, width, height, y0: waterY, speed: 1.35, amp: 1.3});

    const fallP = rushCurve(frame, 6, 42, 2.8);
    const sx = width * 0.52 - (frame > 42 ? (frame - 42) * 8 : 0);
    const sy = -height * 0.08 + (waterY + 45 + height * 0.08) * fallP;
    const stoneR = (isPortrait ? 44 : 56) * (1 + 0.45 * fallP);
    if (frame <= 54) {
      drawCinnabarStone(ctx, sx, sy, stoneR * (frame > 42 ? 1 - (frame - 42) / 14 : 1), frame * 6.5);
    }
    if (frame >= 42) {
      const dt = (frame - 42) / 30;
      drawWaterRipples(ctx, width * 0.52, waterY + 25, dt, 1.45);
      drawSurfExplosion(ctx, width * 0.52, waterY + 32, dt, 1.55);
      drawImpactFlash(ctx, width * 0.52, waterY, width * 0.36, Math.exp(-dt * 8), '#92FFF0');
      drawLightning(ctx, dt, width * 0.68, aperture.visibleTop, height * 0.65, 759);
    }
    if (frame > 46) {
      const bp = rushCurve(frame, 46, 75, 1.6);
      drawMythicBird(ctx, frame, {
        x: width * (isPortrait ? 1.15 - 1.35 * bp : 1.08 - 1.28 * bp),
        y: height * (0.48 - 0.14 * bp),
        scale: (isPortrait ? 0.58 : 0.72) + 0.75 * bp,
        pitchDeg: -12,
        yawDeg: -168,
        bankDeg: 32,
        grip: 1,
        glide: 0.42,
      });
    }
    return {focusX: width * 0.52, focusY: waterY};
  }

  if (shot.id === 'S02') {
    drawMineralBackdrop(ctx, {theme: 'storm', seed: 12, width, height}, frame * 7.2, 1.08);
    drawMineralOcean(ctx, {frame, width, height, y0: waterY, speed: 1.7, amp: 1.22});

    const p = progress;
    const bx = isPortrait
      ? width * (0.18 + 0.68 * powerOut(1.8)(p))
      : width * (-0.12 + 1.24 * p + 0.06 * Math.sin(t * 2.5));
    const by = isPortrait
      ? height * (0.56 - 0.28 * p) + 46 * Math.sin(t * 5.2)
      : waterY - 165 - 135 * Math.sin(p * Math.PI) + 34 * Math.sin(t * 7);
    const scale = (isPortrait ? 0.64 : 0.85) + 0.22 * Math.sin(t * 2.4) + 0.65 * rushCurve(frame, 155, 180, 2.2);

    drawSprayLine(ctx, bx - 140 * scale, waterY + 12, frame, clamp01(1 - Math.abs(by - (waterY - 130)) / 180));
    drawMythicBird(ctx, frame, {
      x: bx,
      y: by,
      scale,
      pitchDeg: -8 + 12 * Math.sin(t * 4),
      yawDeg: isPortrait ? -28 : -8 + 18 * Math.sin(t * 2),
      bankDeg: 22 * Math.cos(t * 3.6),
      grip: 1,
      glide: 0.18,
    });

    // Two rapid foreground sea-stack flyby occlusions utilizing fly.scale zoom rush
    for (const [f0, f1, dir] of [
      [104, 118, 'right-to-left'],
      [152, 166, 'right-to-left'],
    ] as const) {
      const fly = evalFlyby(frame, {fromFrame: f0, toFrame: f1, width, height, direction: dir});
      if (fly.active) {
        const stackH = height * (isPortrait ? 0.72 : 0.92) * (0.64 + 0.34 * Math.min(2.3, fly.scale));
        drawSeaStack(ctx, fly.x, height * 1.1, stackH, f0);
      }
    }
    drawWindStreaks(ctx, frame, width, height, {speed: 2.15, angleRad: 0.03, count: 96, color: MINERAL_TOKENS.celadon, alpha: 0.68});
    return {focusX: bx, focusY: by};
  }

  if (shot.id === 'S03') {
    drawMineralBackdrop(ctx, {theme: 'storm', seed: 23, width, height}, frame * 4.8, 1.04);
    const dragonX = isPortrait ? width * 0.56 : width * (1.06 - 0.34 * powerOut(2.2)(progress));
    const dragonY = isPortrait ? height * (0.28 + 0.18 * powerOut(2)(progress)) : height * 0.53 + 48 * Math.cos(t * 4);
    const dragonScale = (isPortrait ? 0.54 : 0.78) + 0.25 * rushCurve(frame, 250, 276, 2);
    const mouth = 0.25 + 0.65 * powerOut(1.8)(seg(frame, 200, 240));
    drawSeaDragon(ctx, dragonX, dragonY, dragonScale, frame, isPortrait ? 18 : -8 + 10 * Math.sin(t * 3), mouth);

    drawMineralOcean(ctx, {frame, width, height, y0: waterY, speed: 1.6, amp: 1.44});
    if (frame >= 215) {
      drawLightning(ctx, (frame - 215) / 30, width * 0.38, aperture.visibleTop, height * 0.62, 640);
      drawSurfExplosion(ctx, isPortrait ? width * 0.5 : width * 0.66, waterY + 20, (frame - 215) / 30, 1.1);
    }

    const bx = isPortrait ? width * 0.34 + 90 * Math.sin(t * 2.4) : width * 0.26 + 115 * Math.sin(t * 2);
    const by = isPortrait ? height * 0.64 + 65 * Math.cos(t * 4) : height * 0.48 + 76 * Math.cos(t * 5);
    drawMythicBird(ctx, frame, {
      x: bx,
      y: by,
      scale: isPortrait ? 0.56 : 0.72,
      pitchDeg: 14 * Math.sin(t * 5) - 24 * Math.exp(-Math.pow((frame - 235) / 7, 2)),
      yawDeg: -14,
      bankDeg: 24,
      grip: 1,
      glide: 0.2,
    });
    drawWindStreaks(ctx, frame, width, height, {speed: 2.15, angleRad: -0.95, count: 98, color: '#B9D9DA', alpha: 0.58});
    return {focusX: bx, focusY: by};
  }

  if (shot.id === 'S04') {
    const diveP = rushCurve(frame, 277, 342, 3.4);
    drawMineralBackdrop(ctx, {theme: 'storm', seed: 31, width, height}, frame * 3.2, 1.06 + 0.38 * diveP);

    if (frame < 342) {
      drawWindStreaks(ctx, frame, width, height, {speed: 2.45, angleRad: Math.PI * 0.5, count: 118, color: MINERAL_TOKENS.celadon, alpha: 0.7});
      const birdPose = s04BirdPose(frame, width, height, isPortrait);
      drawMythicBird(ctx, frame, birdPose);
      if (frame >= 328) {
        // Spawn released stone at exact projected beak socket & radius from frame 327 -> continuous impact at frame 342
        const releaseSocket = getMythicBirdSockets(327, s04BirdPose(327, width, height, isPortrait));
        const releaseAnchor = releaseSocket.stoneCenter;
        const dropT = powerIn(1.85)(seg(frame, 328, 342));
        const stoneX = releaseAnchor[0] + (width * 0.5 - releaseAnchor[0]) * dropT;
        const stoneY = releaseAnchor[1] + (waterY + 12 - releaseAnchor[1]) * dropT;
        const targetR = isPortrait ? 38 : 48;
        const stoneR = releaseSocket.stoneRadius + (targetR - releaseSocket.stoneRadius) * dropT;
        drawCinnabarStone(ctx, stoneX, stoneY, stoneR, frame * 14);
      }
      drawMineralOcean(ctx, {frame, width, height, y0: waterY + 60, speed: 1.85, amp: 1.48});
      return {focusX: birdPose.x, focusY: birdPose.y, radialBlur: 0.4 + 0.55 * diveP};
    } else {
      const dt = (frame - 342) / 30;
      drawMineralOcean(ctx, {frame, width, height, y0: waterY - 30, speed: 1.95, amp: 1.65});
      drawSurfExplosion(ctx, width * 0.5, waterY + 10, dt, 1.95);
      drawWaterRipples(ctx, width * 0.5, waterY + 24, dt, 1.75);
      drawImpactFlash(ctx, width * 0.5, waterY - 20, width * 0.52, Math.exp(-dt * 6.5), '#FFA34D');
      const outP = powerOut(2.2)(seg(frame, 342, 366));
      drawMythicBird(ctx, frame, {
        x: width * (0.5 + 0.42 * outP),
        y: waterY - 60 - height * 0.42 * outP,
        scale: isPortrait ? 0.65 : 0.82,
        pitchDeg: -42,
        yawDeg: 18,
        bankDeg: 14,
        grip: 0,
        glide: 0.12,
      });
      return {focusX: width * 0.5, focusY: waterY};
    }
  }

  if (shot.id === 'S05') {
    // Active recoil shockwave + ascending empty-beak bird climb before unified Foam Wall sweep
    const wipe = evalSweepWipe(frame, {...S05_S06_WIPE, width, height});
    const blastDt = (frame - 342) / 30;
    drawMineralBackdrop(ctx, {theme: 'storm', seed: 44, width, height}, frame * 7.2, 1.15 - 0.08 * progress);
    drawMineralOcean(ctx, {frame, width, height, y0: waterY - 20, speed: 2.1, amp: 1.55});
    drawWaterRipples(ctx, width * 0.5, waterY + 18, blastDt, 1.55);
    drawSurfExplosion(ctx, width * 0.5, waterY + 12, blastDt, 1.35);
    const climbP = powerOut(1.6)(progress);
    drawMythicBird(ctx, frame, {
      x: width * (0.76 - 0.52 * climbP),
      y: height * (0.58 - 0.34 * climbP),
      scale: (isPortrait ? 0.62 : 0.78) * (1 - 0.18 * climbP),
      pitchDeg: -26,
      yawDeg: -158,
      bankDeg: 22,
      grip: 0,
      glide: 0.14,
    });
    drawWindStreaks(ctx, frame, width, height, {speed: 2.25, angleRad: -0.25, count: 96, color: MINERAL_TOKENS.celadon, alpha: 0.6});
    drawFoamWall(ctx, wipe, width, height, false);
    return {focusX: width * 0.5, focusY: height * 0.5};
  }

  if (shot.id === 'S06') {
    drawMineralBackdrop(ctx, {theme: 'jade', seed: 51, width, height, sunXRatio: 0.72, sunYRatio: 0.28}, frame * 2.8, 1.03);
    drawMineralOcean(ctx, {frame, width, height, y0: waterY, speed: 1.15, amp: 0.75});
    const closeP = seg(frame, 424, 468);
    const recoil = impactKick(frame, 468) * 18;
    drawArchBridge(ctx, width * 0.5, waterY + 35, width * (isPortrait ? 0.86 : 0.76), closeP, recoil);
    if (frame >= 468) {
      const dt = (frame - 468) / 30;
      drawImpactFlash(ctx, width * 0.5, waterY - width * 0.16, width * 0.32, Math.exp(-dt * 8.5), '#FFE098');
      drawBallisticBurst(ctx, width * 0.5, waterY - width * 0.16, dt, {strength: 1.05, color: '#FFE098', count: 85, seed: 183});
      drawWaterRipples(ctx, width * 0.32, waterY + 25, dt, 0.8);
      drawWaterRipples(ctx, width * 0.68, waterY + 25, dt, 0.8);
    }
    const bx = width * (1.1 - 1.25 * powerOut(1.6)(progress));
    const by = height * (isPortrait ? 0.32 : 0.38) + 42 * Math.sin(t * 4);
    drawMythicBird(ctx, frame, {x: bx, y: by, scale: isPortrait ? 0.45 : 0.58, pitchDeg: 10, yawDeg: -165, bankDeg: 18, grip: 0, glide: 0.35});
    drawDriftingLeavesOrEmbers(ctx, frame, width, height, {count: 42, color: '#FFEDCD', speed: 0.9, size: 0.72});
    const wipeOut = evalSweepWipe(frame, {...S05_S06_WIPE, width, height});
    drawFoamWall(ctx, wipeOut, width, height, false);
    return {focusX: width * 0.5, focusY: waterY - width * 0.16};
  }

  if (shot.id === 'S07') {
    drawMineralBackdrop(ctx, {theme: 'forge', seed: 73, width, height, showMountains: false}, frame * 3.8, 1.08);
    drawIronChainForge(ctx, width * 0.5, height * (isPortrait ? 0.48 : 0.54), isPortrait ? 0.72 : 1.08, localFrame, [538, 560], frame);
    drawWindStreaks(ctx, frame, width, height, {speed: 2.15, angleRad: 0.08, count: 64, color: MINERAL_TOKENS.amber, alpha: 0.52});
    drawDriftingLeavesOrEmbers(ctx, frame, width, height, {count: 76, color: '#FF6A28', speed: 1.75, size: 0.92});
    return {focusX: width * 0.5, focusY: height * 0.48};
  }

  if (shot.id === 'S08') {
    drawMineralBackdrop(ctx, {theme: 'jade', seed: 89, width, height, sunXRatio: 0.62, sunYRatio: 0.3}, frame * 3.2, 1.04);
    drawMineralOcean(ctx, {frame, width, height, y0: waterY, speed: 1.35, amp: 0.92});
    const dropP = seg(frame, 594, 640);
    const recoil = impactKick(frame, 640) * 16;
    drawModernGantryHoist(ctx, width * 0.5, waterY + 30, width * (isPortrait ? 0.88 : 0.74), dropP, recoil);
    if (frame >= 640) {
      const dt = (frame - 640) / 30;
      const halfSpan = width * (isPortrait ? 0.38 : 0.32);
      for (const side of [-1, 1] as const) {
        drawImpactFlash(ctx, width * 0.5 + side * halfSpan, waterY - 194, width * 0.24, Math.exp(-dt * 8), '#FFC772');
        drawBallisticBurst(ctx, width * 0.5 + side * halfSpan, waterY - 194, dt, {strength: 1.1, color: '#FFC772', count: 70, seed: 112 + side});
      }
      drawSurfExplosion(ctx, width * 0.5, waterY + 25, dt, 1.05);
    }
    drawMythicBird(ctx, frame, {
      x: width * (0.1 + 0.9 * progress),
      y: height * (isPortrait ? 0.24 : 0.3) + 34 * Math.sin(t * 5),
      scale: isPortrait ? 0.42 : 0.54,
      pitchDeg: 8,
      yawDeg: -10,
      bankDeg: 14 * Math.sin(t * 4),
      grip: 0,
      glide: 0.28,
    });
    return {focusX: width * 0.5, focusY: waterY - 194};
  }

  if (shot.id === 'S09' || shot.id === 'S10') {
    const isRush = shot.id === 'S10';
    const night = seg(frame, 705, 830);
    const dashInfo = isRush
      ? drawPerspectiveBridgeDash(ctx, frame, 787, 840, width, height, night, 'rush')
      : drawPerspectiveBridgeDash(ctx, frame, 676, 786, width, height, night, 'entry');
    const bx = isRush
      ? width * (0.52 + 0.14 * Math.cos(t * 4.2))
      : width * 0.5 + width * 0.12 * Math.sin(t * 2.8);
    const by = isRush
      ? height * (isPortrait ? 0.42 : 0.38) + 32 * Math.sin(t * 5)
      : height * (isPortrait ? 0.48 : 0.45) + 46 * Math.cos(t * 4);
    drawMythicBird(ctx, frame, {
      x: bx,
      y: by,
      scale: isRush ? (isPortrait ? 0.56 : 0.72) + 0.28 * rushCurve(frame, 800, 840, 2.2) : isPortrait ? 0.48 : 0.64,
      pitchDeg: isRush ? -14 + 10 * Math.sin(t * 5) : -9 + 14 * Math.sin(t * 4),
      yawDeg: isRush ? -64 + 18 * Math.sin(t * 3.1) : -86 + 18 * Math.cos(t * 2.2),
      bankDeg: isRush ? -24 + 18 * Math.sin(t * 4.5) : 28 * Math.cos(t * 4),
      grip: 0,
      glide: isRush ? 0.26 : 0.48,
    });
    drawWindStreaks(ctx, frame, width, height, {
      speed: isRush ? 2.8 : 2.3,
      angleRad: isRush ? -0.28 : -0.14,
      count: isRush ? 105 : 82,
      color: MINERAL_TOKENS.celadon,
      alpha: 0.58,
    });

    drawPillarCurtain(ctx, frame, width, height);
    return {
      focusX: dashInfo.focusX,
      focusY: dashInfo.focusY,
      radialBlur: 0.36 + 0.58 * dashInfo.speedScalar,
    };
  }

  // S11: Twilight harbor bridge + 64-strip water reflection + empty-beak glide well below upper title corridor
  drawHarborBridge(ctx, frame, width, height);
  drawBirdFlock(ctx, frame, width * (-0.1 + 1.15 * progress), height * 0.44, isPortrait ? 0.55 : 0.72, 9, '#091B27');
  const bx = width * (0.12 + 0.78 * powerOut(1.5)(progress));
  const by = height * (isPortrait ? 0.45 : 0.49) - 52 * progress + 18 * Math.sin(t * 3);
  drawMythicBird(ctx, frame, {
    x: bx,
    y: by,
    scale: (isPortrait ? 0.48 : 0.68) * (1 - 0.44 * progress),
    pitchDeg: 6 * Math.sin(t * 3),
    yawDeg: -38 + 26 * progress,
    bankDeg: 20 * Math.sin(t * 2.8),
    grip: 0,
    glide: 0.55 + 0.35 * progress,
  });
  drawDriftingLeavesOrEmbers(ctx, frame, width, height, {count: 34, color: '#D54116', speed: 1.0, size: 0.72, alpha: 0.65});
  drawPillarCurtain(ctx, frame, width, height);
  return {focusX: bx, focusY: by, radialBlur: 0.16 * (1 - progress)};
}

export const MineralDemoScenes: React.FC<{readonly title?: string}> = ({title}) => {
  const film = useFilm();
  const displayTitle = title ?? film.script?.title ?? '沧海飞渡';
  return (
    <MineralStage
      shots={MINERAL_DEMO_SHOTS}
      apertureMode="wide-205"
      highlights={['石头', '桥', '沧海', '归']}
      drawScene={drawSceneFrame}
    >
      {(moment: MineralMoment, aperture: ApertureSpec) => {
        const {frame} = moment;
        const isNotanFlash = frame === 342 || frame === 343;
        const titleP = seg(frame, MINERAL_DEMO_TITLE_WINDOW.fromFrame, MINERAL_DEMO_TITLE_WINDOW.fromFrame + 18);

        return (
          <>
            {isNotanFlash && (
              <MineralImpactFrame polarity={frame === 342 ? 'white' : 'black'} variant="blade-cut" slashAngleDeg={frame === 342 ? -21 : 19} />
            )}

            {MINERAL_ERA_MARKS.map((m) => (
              <MineralEraMark key={m.id} era={m.era} title={m.title} fromFrame={m.fromFrame} toFrame={m.toFrame} side={m.side} />
            ))}

            {frame >= MINERAL_DEMO_TITLE_WINDOW.fromFrame && frame <= MINERAL_DEMO_TITLE_WINDOW.toFrame && (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: aperture.isPortrait ? '19%' : '16%',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  pointerEvents: 'none',
                  opacity: titleP,
                  transform: `scale(${(1 + 0.08 * (1 - titleP)).toFixed(4)}) rotate(-3deg)`,
                }}
              >
                <div
                  style={{
                    padding: '18px 48px',
                    background: 'radial-gradient(ellipse at center, rgba(7,19,32,0.82) 0%, rgba(7,19,32,0) 76%)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                  }}
                >
                  <span
                    style={{
                      fontFamily: 'STXingkai, KaiTi, "Noto Serif SC", serif',
                      fontSize: aperture.isPortrait ? 102 : 144,
                      fontWeight: 800,
                      letterSpacing: '0.12em',
                      color: MINERAL_TOKENS.pearl,
                      textShadow: '0 6px 26px rgba(7,19,32,0.94), 0 0 18px rgba(235,185,105,0.45)',
                    }}
                  >
                    {displayTitle}
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 58,
                      height: 58,
                      borderRadius: 6,
                      backgroundColor: '#AC2F1B',
                      border: '2px solid rgba(255,240,206,0.85)',
                      color: MINERAL_TOKENS.pearl,
                      fontFamily: 'STLiti, KaiTi, serif',
                      fontSize: 36,
                      fontWeight: 700,
                    }}
                  >
                    渡
                  </span>
                </div>
              </div>
            )}
          </>
        );
      }}
    </MineralStage>
  );
};
