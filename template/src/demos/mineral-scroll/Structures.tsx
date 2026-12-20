import {mulberry32} from '../../core/rand';
import {clamp01, seg} from '../../core/time';
import {clipSegmentToDepth, evalDepthTrack, projectDepth, visibleDepthRange} from '../../core/perspective';
import {impactKick, powerIn, powerOut} from '../../core/narrative/dynamics';
import {
  MINERAL_TOKENS,
  drawBallisticBurst,
  drawImpactFlash,
  drawMineralBackdrop,
  drawMineralOcean,
  drawWaterReflection,
  hexRgba,
  mixHex,
} from '../../styles/mineral-scroll';

/** Eastern celadon-indigo sea-dragon emerging from wave crests. */
export function drawSeaDragon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  frame: number,
  tiltDeg: number,
  mouthOpen: number
): void {
  const t = frame / 30;
  const rng = mulberry32(1204);
  const A = '#126A76';
  const D = '#092337';
  const L = '#8DDFCF';
  const F = '#F2FFDF';

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((tiltDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  // Serpentine ribbon body
  const pts: Array<[number, number]> = [];
  const hw: number[] = [];
  for (let j = 0; j < 44; j++) {
    const h = j / 43;
    pts.push([
      84 + 920 * h + 175 * Math.sin(5 * h + t * 2) * h,
      -24 - 200 * Math.sin(h * 5) + 710 * h * h + 85 * Math.sin(8 * h - t * 4) * h,
    ]);
    hw.push(125 + 98 * h + 30 * Math.sin(h * 16 + t * 4));
  }
  const aa: Array<[number, number]> = [];
  const bb: Array<[number, number]> = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[Math.max(i - 1, 0)];
    const q = pts[Math.min(i + 1, pts.length - 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const f = hw[i] / (Math.hypot(dx, dy) + 0.001);
    aa.push([pts[i][0] + dy * f, pts[i][1] - dx * f]);
    bb.push([pts[i][0] - dy * f, pts[i][1] + dx * f]);
  }
  ctx.fillStyle = D;
  ctx.beginPath();
  ctx.moveTo(aa[0][0], aa[0][1]);
  for (let i = 1; i < aa.length; i++) ctx.lineTo(aa[i][0], aa[i][1]);
  for (let i = bb.length - 1; i >= 0; i--) ctx.lineTo(bb[i][0], bb[i][1]);
  ctx.closePath();
  ctx.fill();

  for (let j = 0; j < 14; j++) {
    const z = 0.5 + 0.44 * Math.sin(j * 1.84);
    ctx.strokeStyle = hexRgba(j % 4 === 0 ? L : A, 0.74);
    ctx.lineWidth = 3 + (j % 6);
    ctx.beginPath();
    for (let i = 0; i < aa.length; i++) {
      const k = z + 0.04 * Math.sin(i * 0.31 + t * 4 + j);
      const px = aa[i][0] + (bb[i][0] - aa[i][0]) * k;
      const py = aa[i][1] + (bb[i][1] - aa[i][1]) * k;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = F;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(aa[0][0], aa[0][1]);
  for (let i = 1; i < aa.length; i++) ctx.lineTo(aa[i][0], aa[i][1]);
  ctx.stroke();

  // Foaming dorsal spines
  const spineColors = [D, A, L, F];
  for (let j = 0; j < 26; j++) {
    const w = 120 + rng() * 260;
    const xx = 49 + j * 15;
    const yy = -82 - 63 * Math.sin(j * 0.09);
    const endx = xx + w + 35 * Math.cos(j + 5 * t);
    const endy = yy - 155 + 112 * Math.sin(j * 0.72 + 6 * t);
    ctx.fillStyle = spineColors[j % 4];
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.bezierCurveTo(xx + 101, yy - 46, endx - 135, endy + 113, endx, endy);
    ctx.bezierCurveTo(endx - 132, endy + 196, xx + 144, yy - 32, xx + 22, yy + 48);
    ctx.closePath();
    ctx.fill();
  }

  // Hinged roaring lower jaw
  ctx.save();
  ctx.translate(-23, 28);
  ctx.rotate(((-12 - 41 * mouthOpen) * Math.PI) / 180);
  ctx.fillStyle = D;
  ctx.beginPath();
  ctx.moveTo(33, -15);
  ctx.bezierCurveTo(-79, 6, -169, 32, -304, 8);
  ctx.bezierCurveTo(-321, 75, -235, 109, -129, 113);
  ctx.bezierCurveTo(18, 93, 99, 58, 111, -12);
  ctx.closePath();
  ctx.fill();
  for (let j = 0; j < 7; j++) {
    const u = -297 + j * 34;
    const v = 24 + 14 * Math.sin(j * 0.65);
    ctx.fillStyle = F;
    ctx.beginPath();
    ctx.moveTo(u, v + 7);
    ctx.lineTo(u + 4, v - 47 + j * 4);
    ctx.lineTo(u + 24, v + 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = L;
  ctx.lineWidth = 20;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-301, 39);
  ctx.bezierCurveTo(-248, 111, -122, 110, 73, 33);
  ctx.stroke();
  ctx.restore();

  // Translucent antlers
  for (const j of [1, -1] as const) {
    ctx.save();
    ctx.rotate((-11 * j * Math.PI) / 180);
    ctx.fillStyle = '#A5E7D7';
    ctx.beginPath();
    ctx.moveTo(-102, -113);
    ctx.bezierCurveTo(-61, -165, 114, -198, 169, -243);
    ctx.bezierCurveTo(193, -268, 193, -321, 248, -349);
    ctx.bezierCurveTo(222, -287, 217, -264, 316, -315);
    ctx.bezierCurveTo(248, -217, 143, -211, 84, -171);
    ctx.bezierCurveTo(166, -166, 221, -199, 253, -193);
    ctx.bezierCurveTo(161, -142, 68, -161, 24, -103);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = F;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  // Cranial silhouette & blazing amber-cinnabar eye
  const headGrad = ctx.createLinearGradient(0, -165, 55, 78);
  headGrad.addColorStop(0, '#178691');
  headGrad.addColorStop(0.55, '#113044');
  headGrad.addColorStop(1, '#061927');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-351, 9);
  ctx.bezierCurveTo(-377, -43, -346, -83, -294, -61);
  ctx.bezierCurveTo(-254, -49, -215, -94, -172, -129);
  ctx.bezierCurveTo(-105, -197, 16, -179, 143, -98);
  ctx.bezierCurveTo(181, -52, 118, 1, 55, 63);
  ctx.bezierCurveTo(-53, 127, -70, 38, -175, 26);
  ctx.bezierCurveTo(-232, 21, -285, 83, -351, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = F;
  ctx.lineWidth = 8;
  ctx.stroke();

  // Upper fangs
  for (let j = 0; j < 7; j++) {
    const xx = -302 + j * 32;
    ctx.fillStyle = F;
    ctx.beginPath();
    ctx.moveTo(xx, 34);
    ctx.lineTo(xx + 18, 93 + 24 * Math.sin(j));
    ctx.lineTo(xx + 30, 27);
    ctx.closePath();
    ctx.fill();
  }

  // Eye socket + crimson-gold iris
  ctx.fillStyle = '#091321';
  ctx.beginPath();
  ctx.moveTo(-217, -88);
  ctx.bezierCurveTo(-112, -112, -81, -120, 54, -124);
  ctx.bezierCurveTo(-84, -85, -126, -41, -217, -88);
  ctx.closePath();
  ctx.fill();

  const eyeGlow = ctx.createRadialGradient(-139, -83, 4, -139, -83, 84);
  eyeGlow.addColorStop(0, 'rgba(255,66,14,0.92)');
  eyeGlow.addColorStop(1, 'rgba(255,66,14,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(-139, -83, 84, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FF5714';
  ctx.beginPath();
  ctx.moveTo(-191, -87);
  ctx.bezierCurveTo(-151, -92, -84, -111, -64, -104);
  ctx.lineTo(-111, -80);
  ctx.lineTo(-131, -51);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFE064';
  ctx.beginPath();
  ctx.arc(-140, -84, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#200E16';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-142, -94);
  ctx.lineTo(-145, -77);
  ctx.stroke();

  // Flowing dragon whiskers
  for (const j of [0, 1] as const) {
    const end = 186 + 89 * Math.sin(t * 4 + j);
    ctx.strokeStyle = A;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-332, -12 + j * 35);
    ctx.bezierCurveTo(-493, 5, -507, 216 + j * 97, -177, 191 + j * 34);
    ctx.bezierCurveTo(16, 159, 174, 351, 331, end + j * 52);
    ctx.stroke();
    ctx.strokeStyle = F;
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Chiseled mineral sea-stack for fast foreground flyby occlusion. */
export function drawSeaStack(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heightPx: number,
  seed = 1
): void {
  const rng = mulberry32(seed + 72);
  const pts: Array<[number, number]> = [
    [-220, 0],
    [-139, -106],
    [-119, -453],
    [-62, -556],
    [-33, -742],
    [61, -765],
    [99, -582],
    [105, -212],
    [154, -81],
    [235, 0],
  ];
  ctx.save();
  ctx.translate(x, y);
  const s = heightPx / 750;
  ctx.scale(s, s);
  const grad = ctx.createLinearGradient(-113, 0, 93, 0);
  grad.addColorStop(0, '#205061');
  grad.addColorStop(0.5, '#0C1F33');
  grad.addColorStop(1, '#050E1C');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();

  for (let j = 0; j < 18; j++) {
    const xx = -67 + rng() * 138;
    const yy = -rng() * 660;
    ctx.strokeStyle = hexRgba('#4C848A', 0.22 + rng() * 0.62);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xx - 31, yy + 104);
    ctx.lineTo(xx, yy);
    ctx.lineTo(xx - 9, yy + 56);
    ctx.stroke();
  }
  ctx.strokeStyle = '#EBDB99';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < 6; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();
  ctx.restore();
}

/** Ancient segmented stone arch bridge snapping together at a glowing keystone. */
export function drawArchBridge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  waterY: number,
  spanPx: number,
  closeProgress: number,
  lockRecoil: number
): void {
  const halfSpan = spanPx * 0.5;
  const segmentsPerSide = 8;
  const rise = spanPx * 0.24;

  ctx.save();
  for (const side of [-1, 1] as const) {
    const pivotX = cx + side * halfSpan;
    const tilt = (1 - powerOut(2.6)(closeProgress)) * side * 0.42;
    ctx.save();
    ctx.translate(pivotX, waterY);
    ctx.rotate(tilt);

    for (let i = 0; i < segmentsPerSide; i++) {
      const u0 = i / segmentsPerSide;
      const u1 = (i + 0.94) / segmentsPerSide;
      const x0 = -side * u0 * halfSpan;
      const x1 = -side * u1 * halfSpan;
      const y0 = -Math.sin(u0 * Math.PI * 0.5) * rise + lockRecoil;
      const y1 = -Math.sin(u1 * Math.PI * 0.5) * rise + lockRecoil;
      const thick = 54 * (1 - 0.25 * u0);

      ctx.fillStyle = i % 2 ? '#8D816B' : '#B7A789';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x1, y1 + thick);
      ctx.lineTo(x0, y0 + thick);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = MINERAL_TOKENS.pearl;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      ctx.strokeStyle = '#1E2C34';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + thick);
      ctx.lineTo(x1, y1 + thick);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Glowing golden keystone at center apex
  const keyY = waterY - rise + lockRecoil - (1 - powerOut(3)(closeProgress)) * 180;
  ctx.save();
  ctx.translate(cx, keyY + 24);
  ctx.fillStyle = '#FFE39D';
  ctx.strokeStyle = MINERAL_TOKENS.cinnabar;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.lineTo(26, -24);
  ctx.lineTo(18, 28);
  ctx.lineTo(-18, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
}

/** Macro interlocking wrought-iron chain forged on stepped blacksmith anvil with true contact strikes. */
export function drawIronChainForge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  localFrame: number,
  hitFrames: readonly number[],
  currentFrame: number
): void {
  const heat = Math.max(
    0.45,
    ...hitFrames.map((hf) => {
      const dt = (currentFrame - hf) / 30;
      return dt >= 0 && dt < 1.35 ? Math.exp(-dt * 1.9) : 0;
    })
  );
  // Subtle heavy anvil vibration decoupled from mallet trajectory
  const anvilKickY = hitFrames.reduce((acc, hf) => acc + impactKick(currentFrame, hf, {halfLifeFrames: 3.5}) * 11, 0);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Ambient furnace hearth radial glow behind forge
  const hearth = ctx.createRadialGradient(0, 10, 40, 0, 20, 560);
  hearth.addColorStop(0, hexRgba('#FF7A28', 0.24 + 0.34 * heat));
  hearth.addColorStop(0.55, hexRgba('#9C2E14', 0.14 * heat));
  hearth.addColorStop(1, 'rgba(10,12,18,0)');
  ctx.fillStyle = hearth;
  ctx.fillRect(-580, -460, 1160, 800);

  // Stepped blacksmith anvil + horn + plinth (with independent seismic micro-recoil)
  ctx.save();
  ctx.translate(0, anvilKickY);
  const anvilGrad = ctx.createLinearGradient(0, 65, 0, 285);
  anvilGrad.addColorStop(0, mixHex('#232D36', '#693B28', heat * 0.45));
  anvilGrad.addColorStop(0.45, '#111922');
  anvilGrad.addColorStop(1, '#080D14');
  ctx.fillStyle = anvilGrad;
  ctx.beginPath();
  ctx.moveTo(-470, 92);
  ctx.lineTo(-340, 74);
  ctx.lineTo(310, 74);
  ctx.lineTo(445, 98);
  ctx.lineTo(320, 146);
  ctx.lineTo(255, 198);
  ctx.lineTo(360, 268);
  ctx.lineTo(-360, 268);
  ctx.lineTo(-265, 198);
  ctx.lineTo(-335, 146);
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight along anvil top face
  ctx.strokeStyle = hexRgba('#FFAE5C', 0.36 + 0.48 * heat);
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-465, 92);
  ctx.lineTo(-340, 74);
  ctx.lineTo(310, 74);
  ctx.lineTo(438, 97);
  ctx.stroke();

  // Three interlocking slanted chain links centered around weld apex at y = -45
  for (const offset of [-300, 300, 0] as const) {
    const isCenter = offset === 0;
    ctx.save();
    ctx.translate(offset, 55);
    ctx.rotate(offset === 0 ? 0 : offset < 0 ? 0.14 : -0.14);
    ctx.strokeStyle = '#121D27';
    ctx.lineWidth = 52;
    ctx.beginPath();
    ctx.ellipse(0, 0, 192, 76, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = isCenter ? mixHex('#613224', '#FF7224', heat) : mixHex('#314C57', '#6E4C3E', heat * 0.45);
    ctx.lineWidth = 32;
    ctx.beginPath();
    ctx.ellipse(0, 0, 192, 76, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Hot specular rim on top curve
    ctx.strokeStyle = isCenter ? mixHex('#EBB969', '#FFF8CF', heat) : '#9FC0BA';
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(0, -4, 186, 68, 0, Math.PI * 1.06, Math.PI * 1.94);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Continuous 2-strike mallet timeline (zero nearest-hit jump; hammer bottom face touches exact weld top y = -45 at hits!)
  const hit1 = hitFrames[0] ?? 538;
  const hit2 = hitFrames[1] ?? hit1 + 22;
  const s1Start = hit1 - 16;
  const midPeak = hit1 + Math.round((hit2 - hit1) * 0.52);
  let hammerBottomY = -280;
  let hammerTilt = -0.16;
  if (currentFrame < s1Start) {
    const prep = seg(currentFrame, hit1 - 33, s1Start);
    hammerBottomY = -215 - 125 * powerOut(1.8)(prep);
    hammerTilt = -0.06 - 0.14 * prep;
  } else if (currentFrame <= hit1) {
    const drop = powerIn(3.1)(seg(currentFrame, s1Start, hit1));
    hammerBottomY = -340 + (340 - 45) * drop;
    hammerTilt = -0.2 * (1 - drop);
  } else if (currentFrame <= midPeak) {
    const rec = powerOut(2.2)(seg(currentFrame, hit1, midPeak));
    hammerBottomY = -45 - 210 * rec;
    hammerTilt = -0.13 * rec;
  } else if (currentFrame <= hit2) {
    const drop2 = powerIn(2.8)(seg(currentFrame, midPeak, hit2));
    hammerBottomY = -255 + (255 - 45) * drop2;
    hammerTilt = -0.13 * (1 - drop2);
  } else {
    const rec2 = powerOut(2.0)(seg(currentFrame, hit2, hit2 + 28));
    hammerBottomY = -45 - 235 * rec2;
    hammerTilt = -0.18 * rec2;
  }

  // Heavy beveled iron mallet pivoting from right handle end so face meets y = -45 cleanly
  ctx.save();
  ctx.translate(0, hammerBottomY);
  ctx.rotate(hammerTilt);
  // Ash-wood & iron-bound tapered handle
  ctx.fillStyle = '#4B281B';
  ctx.beginPath();
  ctx.moveTo(118, -112);
  ctx.lineTo(620, -124);
  ctx.lineTo(620, -82);
  ctx.lineTo(118, -66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8E5A3C';
  ctx.fillRect(128, -106, 480, 9);

  // Beveled dark forged hammer head (`bottom face` sits strictly at y = 0 -> touches ring y = -45 at strike!)
  const headGrad = ctx.createLinearGradient(-130, -148, 130, 0);
  headGrad.addColorStop(0, '#3D4C57');
  headGrad.addColorStop(0.55, '#1D2730');
  headGrad.addColorStop(1, '#10171D');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(-112, -148);
  ctx.lineTo(112, -148);
  ctx.lineTo(132, -114);
  ctx.lineTo(124, -12);
  ctx.lineTo(106, 0);
  ctx.lineTo(-106, 0);
  ctx.lineTo(-124, -12);
  ctx.lineTo(-132, -114);
  ctx.closePath();
  ctx.fill();

  // Glowing hot striking face + bevel trim
  ctx.fillStyle = mixHex('#D99E57', '#FFF0B2', heat);
  ctx.fillRect(-108, -14, 216, 14);
  ctx.strokeStyle = 'rgba(255,222,162,0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-104, -142, 208, 126);
  ctx.restore();

  // Weld flashes & multi-scale kinetic sparks anchored at exact hammer-ring contact point y = -45
  for (const hf of hitFrames) {
    const dt = (currentFrame - hf) / 30;
    if (dt >= 0 && dt < 1.25) {
      drawImpactFlash(ctx, 0, -45, 430, Math.exp(-dt * 8.5), '#FF9229');
      drawBallisticBurst(ctx, 0, -45, dt, {
        strength: 1.45,
        color: '#FF861D',
        count: 130,
        seed: 813 + hf,
        gravity: 690,
      });
      drawBallisticBurst(ctx, 0, -45, dt, {
        strength: 1.1,
        color: MINERAL_TOKENS.pearl,
        count: 46,
        seed: 218 + hf,
        gravity: 840,
      });
    }
  }
  ctx.restore();
  void localFrame;
}

/** Modern red-gantry steel truss bridge lowering and locking seamlessly onto twin pier bearings. */
export function drawModernGantryHoist(
  ctx: CanvasRenderingContext2D,
  cx: number,
  waterY: number,
  spanPx: number,
  dropProgress: number,
  lockRecoil: number
): void {
  const dropOffset = (1 - powerOut(2.5)(dropProgress)) * 270;
  const targetDeckY = waterY - 224;
  const deckH = 44;
  const deckY = targetDeckY - dropOffset + lockRecoil;
  const half = spanPx * 0.44;
  const pierOffset = half + 36;

  ctx.save();
  // Solid twin concrete piers & flush side spans grounded below waterY
  for (const side of [-1, 1] as const) {
    const px = cx + side * pierOffset;
    const joinX = cx + side * half;
    const pierGrad = ctx.createLinearGradient(px - 50, targetDeckY - 40, px + 50, waterY);
    pierGrad.addColorStop(0, '#FFF6DC');
    pierGrad.addColorStop(0.5, '#6B9AA7');
    pierGrad.addColorStop(1, '#143347');
    ctx.fillStyle = pierGrad;
    ctx.fillRect(px - 46, targetDeckY, 92, waterY - targetDeckY + 45);

    // Side deck terminates flush at cx + side * half with identical elevation (zero gap!)
    const sideDeckStart = side < 0 ? 0 : joinX - 4;
    const sideDeckW = side < 0 ? joinX + 4 : cx * 2 - joinX + 4;
    ctx.fillStyle = '#244A5D';
    ctx.fillRect(sideDeckStart, targetDeckY, sideDeckW, deckH);
    ctx.fillStyle = '#E6F2DB';
    ctx.fillRect(sideDeckStart, targetDeckY - 4, sideDeckW, 6);

    // Red cantilever lifting gantry tower anchored cleanly onto top of pier cap (y = targetDeckY)
    const gx = px;
    ctx.strokeStyle = '#D93B1B';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(gx - 22, targetDeckY + 4);
    ctx.lineTo(gx - 22, targetDeckY - 300);
    ctx.moveTo(gx + 22, targetDeckY + 4);
    ctx.lineTo(gx + 22, targetDeckY - 300);
    ctx.stroke();

    ctx.strokeStyle = '#FFB370';
    ctx.lineWidth = 4;
    for (let k = 0; k < 5; k++) {
      const y0 = targetDeckY - 12 - k * 54;
      const y1 = y0 - 54;
      ctx.beginPath();
      ctx.moveTo(gx - 22, y0);
      ctx.lineTo(gx + 22, y1);
      ctx.moveTo(gx + 22, y0);
      ctx.lineTo(gx - 22, y1);
      ctx.stroke();
    }

    // Cantilever crane boom projecting inward over the lowering center span
    const innerTip = joinX - side * (half * 0.42);
    ctx.fillStyle = '#E4461D';
    ctx.fillRect(
      Math.min(gx - side * 50, innerTip),
      targetDeckY - 314,
      Math.abs(innerTip - (gx - side * 50)) + 90,
      22
    );
    ctx.strokeStyle = '#FFCC88';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(gx - side * 12, targetDeckY - 292);
    ctx.lineTo(cx + side * (half * 0.62), deckY);
    ctx.moveTo(innerTip + side * 24, targetDeckY - 292);
    ctx.lineTo(cx + side * (half * 0.34), deckY);
    ctx.stroke();
  }

  // Lowering central Warren-truss steel girder spanning [cx - half .. cx + half] seamlessly
  const girderGrad = ctx.createLinearGradient(0, deckY, 0, deckY + deckH);
  girderGrad.addColorStop(0, '#FFF6D7');
  girderGrad.addColorStop(0.45, '#4A7383');
  girderGrad.addColorStop(1, '#0E2436');
  ctx.fillStyle = girderGrad;
  ctx.fillRect(cx - half, deckY, half * 2, deckH);

  // Diagonal Warren truss steel chords & splice plates
  const bays = 12;
  const bayW = (half * 2) / bays;
  ctx.strokeStyle = 'rgba(255,244,210,0.68)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let b = 0; b < bays; b++) {
    const x0 = cx - half + b * bayW;
    const x1 = x0 + bayW;
    if (b % 2 === 0) {
      ctx.moveTo(x0, deckY + 6);
      ctx.lineTo(x1, deckY + deckH - 6);
    } else {
      ctx.moveTo(x0, deckY + deckH - 6);
      ctx.lineTo(x1, deckY + 6);
    }
  }
  ctx.stroke();

  ctx.fillStyle = '#E73315';
  ctx.fillRect(cx - half, deckY + deckH - 10, 56, 8);
  ctx.fillRect(cx + half - 56, deckY + deckH - 10, 56, 8);
  ctx.restore();
}

/** High-speed 2.5D depth-projected modern bridge corridor (`evalDepthTrack` + `projectDepth` + `clipSegmentToDepth`). */
export function drawPerspectiveBridgeDash(
  ctx: CanvasRenderingContext2D,
  frame: number,
  fromFrame: number,
  toFrame: number,
  width: number,
  height: number,
  nightProgress: number,
  mode: 'entry' | 'rush' = 'entry'
): {readonly speedScalar: number; readonly focusX: number; readonly focusY: number} {
  const isPortrait = height > width;
  const minDim = Math.min(width, height);
  const focalUnit = (minDim / 1080) * (isPortrait ? 1.06 : 1.32);
  const track = evalDepthTrack(frame, {
    fromFrame,
    toFrame,
    width,
    height,
    startZ: mode === 'rush' ? 30 : 0,
    cx: width * 0.5,
    cy: isPortrait ? height * 0.37 : height * 0.41,
    focal: focalUnit,
    zNear: 0.24,
    maxScale: 7.2,
    baseSpeedPerSec: mode === 'rush' ? 6.4 : 4.2,
    rushStartRatio: mode === 'rush' ? 0.25 : 0.72,
    rushExtraZ: mode === 'rush' ? 8.5 : 5.6,
    altitudeBase: mode === 'rush' ? (isPortrait ? 310 : 255) : isPortrait ? 375 : 315,
    altitudeAmp: mode === 'rush' ? 120 : 155,
    driftAmp: mode === 'rush' ? 95 : 135,
    rollAmpDeg: isPortrait ? 3.4 : mode === 'rush' ? 5.6 : 4.4,
  });

  const {camera, speedScalar} = track;
  const t = frame / 30;
  const minZ = camera.zCam + camera.zNear;
  const cableForwardReach = 8;
  const zLoopStart = Math.max(0, Math.floor(minZ - cableForwardReach));
  const {zMax} = visibleDepthRange(camera, 82, 0);

  const drawSegment3D = (
    p0: {x: number; y: number; z: number},
    p1: {x: number; y: number; z: number},
    stroke: string,
    lw: number
  ) => {
    const clipped = clipSegmentToDepth(p0, p1, minZ);
    if (!clipped) return;
    const a = projectDepth(clipped[0], camera);
    const b = projectDepth(clipped[1], camera);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(a.sx, a.sy);
    ctx.lineTo(b.sx, b.sy);
    ctx.stroke();
  };

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.rotate(((camera.rollDeg ?? 0) * Math.PI) / 180);
  ctx.translate(-width * 0.5, -height * 0.5);

  drawMineralBackdrop(
    ctx,
    {
      theme: 'jade',
      blendToTheme: 'dusk',
      blendT: nightProgress,
      seed: 109,
      width,
      height,
      showMountains: false,
      overscanRatio: 0.16,
    },
    frame * 14
  );
  drawMineralOcean(ctx, {frame, width, height, y0: height * 0.65, speed: 1.65, amp: 0.85, nightTint: nightProgress});

  // Road deck trapezoid anchored strictly at near clip plane `minZ` to far horizon `zMax`
  const pLeftNear = projectDepth({x: -1080, y: 0, z: minZ}, camera);
  const pRightNear = projectDepth({x: 1080, y: 0, z: minZ}, camera);
  const pLeftFar = projectDepth({x: -1080, y: 0, z: zMax}, camera);
  const pRightFar = projectDepth({x: 1080, y: 0, z: zMax}, camera);

  const roadGrad = ctx.createLinearGradient(0, camera.cy, 0, height);
  roadGrad.addColorStop(0, mixHex('#9CBCC7', '#355881', nightProgress));
  roadGrad.addColorStop(0.5, mixHex('#3D5A71', '#112438', nightProgress));
  roadGrad.addColorStop(1, mixHex('#182C3A', MINERAL_TOKENS.indigo, nightProgress));
  ctx.fillStyle = roadGrad;
  ctx.beginPath();
  ctx.moveTo(pLeftNear.sx, pLeftNear.sy);
  ctx.lineTo(pLeftFar.sx, pLeftFar.sy);
  ctx.lineTo(pRightFar.sx, pRightFar.sy);
  ctx.lineTo(pRightNear.sx, pRightNear.sy);
  ctx.closePath();
  ctx.fill();

  // Golden edge lane strips
  for (const lx of [-980, 980] as const) {
    drawSegment3D({x: lx, y: 0, z: minZ}, {x: lx, y: 0, z: zMax}, '#FFDC85', 4.5);
  }

  // Painter's algorithm back-to-front depth ribs, lane dashes, lamps, and cable-stayed pylons
  // Start early (`zLoopStart`) so forward-extending cables, guardrails, and dashes clip cleanly against minZ with zero popping.
  for (let i = zMax; i >= zLoopStart; i--) {
    const pt = projectDepth({x: 0, y: 0, z: i}, camera);
    const segScale = camera.focal / Math.max(camera.zNear, i - camera.zCam);
    const zNext = i + 1;

    // Lane dashes clipped to minZ when trailing end passes near plane
    if (i % 2 === 0 && i + 0.72 > minZ) {
      const zA = Math.max(minZ, i);
      const zB = i + 0.72;
      ctx.fillStyle = 'rgba(232,240,228,0.88)';
      for (const lx of [-580, -290, 0, 290, 580] as const) {
        const a0 = projectDepth({x: lx - 14, y: 0, z: zA}, camera);
        const a1 = projectDepth({x: lx + 14, y: 0, z: zA}, camera);
        const b1 = projectDepth({x: lx + 14, y: 0, z: zB}, camera);
        const b0 = projectDepth({x: lx - 14, y: 0, z: zB}, camera);
        ctx.beginPath();
        ctx.moveTo(a0.sx, a0.sy);
        ctx.lineTo(a1.sx, a1.sy);
        ctx.lineTo(b1.sx, b1.sy);
        ctx.lineTo(b0.sx, b0.sy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Side guardrails & lamp posts
    if (zNext > minZ) {
      for (const side of [-1, 1] as const) {
        const segClip = clipSegmentToDepth({x: 1080 * side, y: 0, z: i}, {x: 1080 * side, y: 0, z: zNext}, minZ);
        const railClip = clipSegmentToDepth({x: 1080 * side, y: -96, z: i}, {x: 1080 * side, y: -96, z: zNext}, minZ);
        if (segClip && railClip) {
          const base0 = projectDepth(segClip[0], camera);
          const base1 = projectDepth(segClip[1], camera);
          const rail0 = projectDepth(railClip[0], camera);
          const rail1 = projectDepth(railClip[1], camera);
          ctx.fillStyle = '#183447';
          ctx.beginPath();
          ctx.moveTo(base0.sx, base0.sy);
          ctx.lineTo(base1.sx, base1.sy);
          ctx.lineTo(rail1.sx, rail1.sy);
          ctx.lineTo(rail0.sx, rail0.sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#EDCC89';
          ctx.lineWidth = Math.max(1.2, 5.2 * Math.min(2.5, segScale));
          ctx.beginPath();
          ctx.moveTo(rail0.sx, rail0.sy);
          ctx.lineTo(rail1.sx, rail1.sy);
          ctx.stroke();
        }

        if (pt.visible && i % 3 === 0) {
          const baseP = projectDepth({x: 1060 * side, y: 0, z: i}, camera);
          const poleTop = projectDepth({x: 1060 * side, y: -690, z: i}, camera);
          const tip = projectDepth({x: 860 * side, y: -740, z: i}, camera);
          ctx.strokeStyle = '#B9D3CA';
          ctx.lineWidth = Math.max(1, 4.5 * pt.scale);
          ctx.beginPath();
          ctx.moveTo(baseP.sx, baseP.sy);
          ctx.lineTo(poleTop.sx, poleTop.sy);
          ctx.lineTo(tip.sx, tip.sy);
          ctx.stroke();
          if (nightProgress > 0.08) {
            drawImpactFlash(ctx, tip.sx, tip.sy, 115 * pt.scale, nightProgress * 0.85, '#FFE98F');
          }
        }
      }
    }

    // Arching cable-stayed bridge pylons every 20 units (preserve forward stay cables cleanly after pylon i passes behind minZ!)
    if (((i % 20) + 20) % 20 === 10) {
      for (const side of [-1, 1] as const) {
        for (let k0 = 1; k0 <= 10; k0++) {
          const topPt = {x: 680 * side, y: -1820 + 42 * k0, z: i};
          for (const dir of [-1, 1] as const) {
            const deckAnchPt = {x: 1080 * side, y: -32, z: i + k0 * dir * 0.72};
            drawSegment3D(
              topPt,
              deckAnchPt,
              'rgba(255,240,206,0.8)',
              Math.max(0.8, 3.6 * Math.min(2.2, segScale))
            );
          }
        }
        if (!pt.visible) continue;
        const footOut = projectDepth({x: 1170 * side, y: 170, z: i}, camera);
        const kneeOut = projectDepth({x: 880 * side, y: -1290, z: i}, camera);
        const apex = projectDepth({x: 0, y: -2220, z: i}, camera);
        const apexIn = projectDepth({x: 0, y: -1880, z: i}, camera);
        const kneeIn = projectDepth({x: 650 * side, y: -1160, z: i}, camera);
        const footIn = projectDepth({x: 1030 * side, y: 150, z: i}, camera);

        const pylonGrad = ctx.createLinearGradient(pt.sx, apex.sy, pt.sx, footOut.sy);
        pylonGrad.addColorStop(0, '#E7FEEE');
        pylonGrad.addColorStop(0.55, '#70B9C8');
        pylonGrad.addColorStop(1, '#244055');
        ctx.fillStyle = pylonGrad;
        ctx.beginPath();
        ctx.moveTo(footOut.sx, footOut.sy);
        ctx.lineTo(kneeOut.sx, kneeOut.sy);
        ctx.lineTo(apex.sx, apex.sy);
        ctx.lineTo(apexIn.sx, apexIn.sy);
        ctx.lineTo(kneeIn.sx, kneeIn.sy);
        ctx.lineTo(footIn.sx, footIn.sy);
        ctx.closePath();
        ctx.fill();

        if (nightProgress > 0.08) {
          drawImpactFlash(ctx, apex.sx, apex.sy, 175 * pt.scale, nightProgress * 0.9, '#FFA34D');
        }
      }
    }
  }

  // Passing light-streak traffic along the deck
  for (let lane = 0; lane < 3; lane++) {
    const lx = [-480, 480, 790][lane];
    const carZ = camera.zCam + 3.2 + ((t * (13 + lane * 4) + lane * 9) % 44);
    const cp = projectDepth({x: lx, y: 0, z: carZ}, camera);
    if (cp.visible && cp.scale < 4.5) {
      const cw = 210 * cp.scale;
      const ch = 115 * cp.scale;
      ctx.fillStyle = lane === 0 ? '#E93623' : '#7FB8CA';
      ctx.fillRect(cp.sx - cw * 0.5, cp.sy - ch, cw, ch * 0.72);
      ctx.fillStyle = '#071C2A';
      ctx.fillRect(cp.sx - cw * 0.38, cp.sy - ch * 0.9, cw * 0.76, ch * 0.32);
      drawImpactFlash(ctx, cp.sx - cw * 0.34, cp.sy - ch * 0.45, 72 * cp.scale, 0.72, '#FF3715');
      drawImpactFlash(ctx, cp.sx + cw * 0.34, cp.sy - ch * 0.45, 72 * cp.scale, 0.72, '#FF3715');
    }
  }

  ctx.restore();
  return {
    speedScalar,
    focusX: camera.cx,
    focusY: camera.cy,
  };
}

let harborMirrorBuffer: HTMLCanvasElement | null = null;

/** Panoramic twilight cable-stayed harbor bridge with 64-strip segmented water reflection. */
export function drawHarborBridge(
  ctx: CanvasRenderingContext2D,
  frame: number,
  width: number,
  height: number
): void {
  if (!harborMirrorBuffer || harborMirrorBuffer.width !== width || harborMirrorBuffer.height !== height) {
    harborMirrorBuffer = document.createElement('canvas');
    harborMirrorBuffer.width = width;
    harborMirrorBuffer.height = height;
  }
  const bctx = harborMirrorBuffer.getContext('2d')!;
  bctx.clearRect(0, 0, width, height);

  const isPortrait = height > width;
  const waterY = Math.round(height * (isPortrait ? 0.66 : 0.72));
  const deckY = Math.round(waterY - (isPortrait ? 135 : 155));
  const pylonCount = isPortrait ? 3 : 5;
  const pylonScale = isPortrait ? 0.62 : 0.74;
  const t = frame / 30;

  drawMineralBackdrop(
    bctx,
    {theme: 'dusk', seed: 141, width, height, sunXRatio: 0.78, sunYRatio: 0.34, showMountains: true},
    frame * 1.4
  );

  // Horizontal golden highway deck
  bctx.fillStyle = '#0D2638';
  bctx.fillRect(0, deckY, width, 34);
  bctx.fillStyle = '#FFD27A';
  bctx.fillRect(0, deckY + 6, width, 5);

  for (let i = 0; i < pylonCount; i++) {
    const px = ((i + 0.5) / pylonCount) * width;
    // Pier foundation
    bctx.fillStyle = '#0D2C42';
    bctx.fillRect(px - 36 * pylonScale, deckY + 26, 72 * pylonScale, waterY - deckY);

    bctx.save();
    bctx.translate(px, deckY);
    bctx.scale(pylonScale, pylonScale);
    for (const side of [-1, 1] as const) {
      const leg = bctx.createLinearGradient(46 * side, -320, 92 * side, -320);
      leg.addColorStop(0, '#1A5265');
      leg.addColorStop(0.5, '#8EAFAF');
      leg.addColorStop(1, '#FFFEE2');
      bctx.fillStyle = leg;
      bctx.beginPath();
      bctx.moveTo(0, 47);
      bctx.lineTo(76 * side, -121);
      bctx.lineTo(103 * side, -171);
      bctx.lineTo(91 * side, -328);
      bctx.lineTo(22 * side, -476);
      bctx.lineTo(-2 * side, -511);
      bctx.lineTo(47 * side, -332);
      bctx.lineTo(55 * side, -194);
      bctx.lineTo(35 * side, -135);
      bctx.lineTo(-25 * side, 6);
      bctx.closePath();
      bctx.fill();

      // Fanning stay cables
      for (let c = 0; c < 10; c++) {
        bctx.strokeStyle = 'rgba(255,249,210,0.8)';
        bctx.lineWidth = 1.6;
        bctx.beginPath();
        bctx.moveTo(side * (15 + c * 3.1), -510 + c * 11.5);
        bctx.lineTo(side * (470 - c * 33), -10);
        bctx.stroke();
      }
    }
    // Red aviation beacon at mast tip
    drawImpactFlash(bctx, 0, -565, 58, 0.55 + 0.35 * Math.cos(t * 4.4 + i), '#EB471D');
    bctx.restore();
  }

  // Flowing amber/red vehicle light trails across bridge
  for (let j = 0; j < 34; j++) {
    const dir = j % 2 ? 1 : -1;
    const xx = ((((j * 366 + t * dir * 390) % (width + 240)) + (width + 240)) % (width + 240)) - 120;
    bctx.fillStyle = j % 2 ? '#FF4817' : MINERAL_TOKENS.pearl;
    bctx.fillRect(xx, deckY - 10 - (j % 2) * 8, 68, 4);
  }

  ctx.drawImage(harborMirrorBuffer, 0, 0);
  drawWaterReflection(ctx, harborMirrorBuffer, waterY, frame, width, height);
}
