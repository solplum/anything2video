import {LACQUER_GRADIENT_STOPS, SHADOW_COLORS as colors, type LacquerTone} from '../palette';
import {TUNABLES} from '../tunables';
import {SCHOLAR_CROWN_CUTS, SCHOLAR_CROWN_OUTLINE, SCHOLAR_RIBBON_OUTLINE, type PuppetHeadwear} from './Head';
import {FAN_BLADE_CUTS, FAN_BLADE_OUTLINE, type PuppetHandProp} from './Limbs';
import {breastCuts, diamond, helmetCuts, skirtCuts} from './ornaments';
import {foreLength, torsoPin, upperLength, type Point, type ResolvedPose} from './pose';

const {hide, hardware} = TUNABLES;

export interface PuppetDrawOptions {
  width: number;
  height: number;
  px: number;
  py: number;
  scale: number;
  direction: number;
  lacquer: LacquerTone;
  pose: ResolvedPose;
  rods: boolean;
  flags: boolean;
  headwear?: PuppetHeadwear;
  handProp?: PuppetHandProp;
  softness: number;
  weight: number;
  spread: number;
  focusX: number;
  focusY: number;
  intensity: number;
}

type Brush = {
  lacquer: LacquerTone;
  accentTone: LacquerTone;
  fx: number;
  fy: number;
  glow: number;
  brass: CanvasGradient;
  veins: CanvasPattern | null;
  trim: string;
};

let veinTile: HTMLCanvasElement | null = null;

function getVeinPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!veinTile) {
    const c = document.createElement('canvas');
    c.width = 36;
    c.height = 29;
    const g = c.getContext('2d', {willReadFrequently: true});
    if (g) {
      g.strokeStyle = colors.ink;
      g.lineWidth = 0.85;
      g.stroke(new Path2D('M0 4 Q9 3 16 8 T36 4 M3 23 Q9 17 17 18 T35 13 M12 6 L16 4 M23 18 L26 22'));
      g.strokeStyle = colors.brassHighlight;
      g.stroke(new Path2D('M0 15 Q11 9 22 12 T36 15 M9 27 Q14 23 19 25'));
      g.fillStyle = colors.ink;
      g.beginPath();
      g.arc(7, 8, 1.4, 0, Math.PI * 2);
      g.fill();
    }
    veinTile = c;
  }
  return ctx.createPattern(veinTile, 'repeat');
}

function withAlpha(hex: string, alpha: number) {
  const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255).toString(16).padStart(2, '0');
  return `${hex}${a}`;
}

function makeTone(
  ctx: CanvasRenderingContext2D,
  tone: LacquerTone,
  bounds: [number, number, number, number],
  fx: number,
  fy: number,
  glow: number,
) {
  const s = LACQUER_GRADIENT_STOPS[tone];
  const [x, y, w, h] = bounds;
  const cx = x + (0.5 + fx * 0.24) * w;
  const cy = y + (0.42 + fy * 0.22) * h;
  const r = Math.max(1, Math.max(w, h) * 0.7);
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  grad.addColorStop(0, withAlpha(s.core, 1 - glow * 0.14));
  grad.addColorStop(0.63, s.mid);
  grad.addColorStop(1, s.edge);
  return grad;
}

function resolveToneName(brush: Brush, tone: 'main' | 'accent' | 'crimson' | 'gold' | 'ink'): LacquerTone {
  if (tone === 'main') return brush.lacquer;
  if (tone === 'accent') return brush.accentTone;
  return tone;
}

function createBrush(ctx: CanvasRenderingContext2D, lacquer: LacquerTone, fx: number, fy: number, intensity: number): Brush {
  const glow = Math.min(1, Math.max(0, intensity * 0.9));
  const brass = ctx.createRadialGradient(
    -5 + (0.41 + fx * 0.25) * 10,
    -5 + (0.31 + fy * 0.18) * 10,
    0,
    0,
    0,
    6.8,
  );
  brass.addColorStop(0, withAlpha(colors.brassHighlight, glow));
  brass.addColorStop(0.42, colors.brass);
  brass.addColorStop(0.78, '#b06926');
  brass.addColorStop(1, '#4a2817');
  return {
    lacquer,
    accentTone: lacquer === 'turquoise' ? 'gold' : 'turquoise',
    fx,
    fy,
    glow,
    brass,
    veins: getVeinPattern(ctx),
    trim: LACQUER_GRADIENT_STOPS[lacquer].trim,
  };
}

function drawHide(
  ctx: CanvasRenderingContext2D,
  brush: Brush | null,
  outline: string,
  cuts: string,
  tone: 'main' | 'accent' | 'crimson' | 'gold' | 'ink',
  opacity: number,
  bounds: [number, number, number, number],
) {
  const d = new Path2D(`${outline} ${cuts}`);
  const o = new Path2D(outline);
  if (!brush) {
    ctx.save();
    ctx.strokeStyle = colors.ink;
    ctx.fillStyle = colors.ink;
    ctx.fill(d, 'evenodd');
    ctx.stroke(d);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.fillStyle = makeTone(ctx, resolveToneName(brush, tone), bounds, brush.fx, brush.fy, brush.glow);
  ctx.fill(d, 'evenodd');
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = hide.cutEdgeWidth;
  ctx.stroke(d);
  ctx.restore();
  if (brush.veins) {
    ctx.save();
    ctx.globalAlpha *= hide.veinOpacity;
    ctx.fillStyle = brush.veins;
    ctx.fill(d, 'evenodd');
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = colors.ink;
  ctx.stroke(o);
  ctx.restore();
}

function drawRivet(ctx: CanvasRenderingContext2D, brush: Brush | null, at: Point = [0, 0], r: number = hardware.rivetRadius) {
  if (!brush) return;
  ctx.save();
  ctx.translate(at[0], at[1]);
  ctx.scale(r / 5, r / 5);
  ctx.lineWidth = 1;
  ctx.strokeStyle = colors.ink;
  ctx.fillStyle = '#6d3919';
  ctx.beginPath(); ctx.arc(0, 0, 5.9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = brush.brass;
  ctx.strokeStyle = '#442417';
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.globalAlpha *= 0.66; ctx.fillStyle = '#512b14'; ctx.fill(new Path2D('M-4 2 Q0 5 4 2 Q0 8 -4 2 Z')); ctx.restore();
  ctx.fillStyle = '#502711'; ctx.strokeStyle = colors.brass; ctx.lineWidth = 0.6;
  ctx.beginPath(); ctx.arc(0, 0, 1.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1;
  ctx.stroke(new Path2D('M-3.5-1 Q-3-3.5 0-3.7'));
  ctx.restore();
}

function rodJoint(ctx: CanvasRenderingContext2D, rod: ResolvedPose['rods'][number], t: number) {
  const {pin: [x, y], end, endY, bow} = rod;
  const u = 1 - t;
  const height = endY - y;
  const px = u * u * x + 2 * u * t * bow + t * t * end;
  const dx = 2 * (u * (bow - x) + t * (end - bow));
  ctx.translate(px, y + t * height);
  ctx.rotate(-Math.atan2(dx, height));
}

function drawRods(ctx: CanvasRenderingContext2D, rods: ResolvedPose['rods'], softness: number) {
  const {rodWidth, rodCoreWidth, rodNodeSpacing} = hardware;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalAlpha *= 0.93 - 0.23 * softness;
  rods.forEach((rod, i) => {
    const {pin: [x, y], end, endY, bow} = rod;
    const p = new Path2D(`M${x} ${y} Q${bow} ${(y + endY) / 2} ${end} ${endY}`);
    const w = i === 0 ? rodWidth * 1.32 : rodWidth;
    const len = Math.hypot(end - x, endY - y);
    const nodes = Math.min(9, Math.floor(len / rodNodeSpacing + 0.25));
    ctx.strokeStyle = colors.wood;
    ctx.save(); ctx.globalAlpha *= 0.17; ctx.lineWidth = w + 1 + 5 * softness; ctx.stroke(p); ctx.restore();
    ctx.lineWidth = w; ctx.stroke(p);
    ctx.strokeStyle = i ? colors.brass : colors.bamboo;
    ctx.lineWidth = rodCoreWidth; ctx.stroke(p);
    ctx.strokeStyle = colors.wood;
    ctx.save(); rodJoint(ctx, rod, 0); ctx.lineWidth = 1.3; ctx.stroke(new Path2D('M-2 5 H2 M-2 7 H2 M-2 9 H2')); ctx.restore();
    for (let k = 0; k < nodes; k++) {
      ctx.save();
      rodJoint(ctx, rod, (k + 0.75) * rodNodeSpacing / len);
      ctx.strokeStyle = colors.wood; ctx.lineWidth = 2.4; ctx.stroke(new Path2D('M-2 0 H2'));
      ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 0.85; ctx.stroke(new Path2D('M-2 -0.5 H1'));
      ctx.restore();
    }
  });
  ctx.restore();
}

function drawSilhouette(ctx: CanvasRenderingContext2D, brush: Brush | null, o: PuppetDrawOptions) {
  const {pose, flags, rods, headwear = 'general', handProp = 'none', softness} = o;
  if (flags) {
    for (const {side, wave} of pose.flags) {
      ctx.save();
      ctx.scale(side, 1);
      ctx.save(); ctx.strokeStyle = colors.ink; ctx.lineWidth = 3; ctx.stroke(new Path2D('M12 36 L78-74')); ctx.restore();
      drawHide(ctx, brush, `M76-71 L108 ${-40 + wave} L91 ${-32 + wave} Q104 ${-26 + wave} 102 ${-12 + wave} L56-38 Z`,
        `M74-55 L88 ${-40 + wave * 0.4} L66-40 Z M76-35 L85-33 L87-30 Z`, 'crimson', hide.armorOpacity, [56, -71, 52, 59]);
      if (brush) {
        ctx.save();
        ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.5;
        ctx.stroke(new Path2D(`M74-63 L96 ${-40 + wave} L89 ${-36 + wave}`));
        ctx.fillStyle = brush.brass; ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(79, -76, 3.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }
  if (rods && brush) drawRods(ctx, pose.rods, softness);
  for (const {side, hip, knee} of pose.legs) {
    ctx.save();
    ctx.translate(side * 21, 116); ctx.rotate(hip * Math.PI / 180);
    drawHide(ctx, brush, 'M-16-6 Q0-14 17-7 L13 74 Q0 84 -13 74 Z', diamond(0, 21, 5, 8) + diamond(0, 46, 5, 8), 'accent', hide.limbOpacity, [-16, -14, 33, 98]);
    if (brush) { ctx.save(); ctx.strokeStyle = colors.brass; ctx.lineWidth = 1.5; ctx.stroke(new Path2D('M-11 61 H11 M-10 55 L0 59 L10 55 M-10 14 L-8 48 M10 14 L8 48')); ctx.restore(); }
    ctx.translate(0, 71); ctx.rotate(knee * Math.PI / 180);
    drawHide(ctx, brush, 'M-13-8 Q0-15 13-7 L10 56 H-10 Z', 'M-4 19 L1 13 L5 27 L0 34 Z', 'ink', hide.bootOpacity, [-13, -15, 26, 71]);
    ctx.save(); ctx.scale(side, 1);
    drawHide(ctx, brush, 'M-11 49 H11 L15 54 Q29 51 35 44 Q45 36 42 54 Q36 63 22 66 H-14 L-12 58 Z', '', 'ink', hide.bootOpacity, [-14, 36, 59, 30]);
    if (brush) { ctx.save(); ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.6; ctx.stroke(new Path2D('M-12 62 H21 Q33 60 39 52 M-9 41 H9 M13 56 C17 61 32 51 26 51 Q23 51 24 54 M34 49 Q39 42 39 49')); ctx.restore(); }
    ctx.restore();
    drawRivet(ctx, brush);
    ctx.restore();
  }
  const drawArm = (arm: ResolvedPose['left'], tone: 'main' | 'accent', prop: PuppetHandProp = 'none') => {
    const {shoulder: [x, y], rotation, elbow, wrist, drag} = arm;
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rotation * Math.PI / 180);
    drawHide(ctx, brush, 'M-13-10 Q4-18 18-8 L13 60 Q0 72 -13 60 Z', diamond(0, 16, 7, 8) + diamond(0, 36, 7, 8), tone, hide.limbOpacity, [-13, -18, 31, 90]);
    if (brush) {
      ctx.save();
      ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.6; ctx.stroke(new Path2D('M-10 49 H10 M-10-5 Q0-13 14-6'));
      ctx.setLineDash([1, 4]); ctx.lineCap = 'round'; ctx.stroke(new Path2D('M-9 8 V43 M11 8 L9 43'));
      ctx.restore();
    }
    ctx.save();
    ctx.translate(0, upperLength); ctx.rotate(elbow * Math.PI / 180);
    const sx = -30 - drag * 1.05;
    drawHide(ctx, brush, `M-10 8 Q${-20 - drag * 0.55} 34 ${sx} 68 L${-7 - drag * 0.6} 64 Q-4 37 4 12 Z`, '', tone, hide.sleeveOpacity, [sx, 8, 4 - sx, 60]);
    if (brush) { ctx.save(); ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.3; ctx.stroke(new Path2D(`M-7 16 Q${-14 - drag * 0.35} 36 ${-20 - drag * 0.72} 59 l${8 + drag * 0.1} -1`)); ctx.restore(); }
    drawHide(ctx, brush, 'M-10-7 Q0-12 10-7 L9 44 L5 55 H-6 L-10 44 Z', 'M-4 14 L1 10 L5 19 L0 25 Z M-3 31 L1 27 L4 34 L0 39 Z', tone, hide.limbOpacity, [-10, -12, 20, 67]);
    if (brush) { ctx.save(); ctx.strokeStyle = colors.brass; ctx.lineWidth = 1.4; ctx.stroke(new Path2D('M-7 44 V40 H-2 V43 H2 V40 H7 V44')); ctx.restore(); }
    ctx.save(); ctx.translate(0, foreLength); ctx.rotate(wrist * Math.PI / 180);
    if (prop === 'fan') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = brush ? colors.wood : colors.ink;
      ctx.lineWidth = 3.4;
      ctx.stroke(new Path2D('M2 4 L4 22'));
      const fanPath = new Path2D(`${FAN_BLADE_OUTLINE} ${FAN_BLADE_CUTS}`);
      if (!brush) {
        ctx.fillStyle = colors.ink;
        ctx.fill(fanPath, 'evenodd');
        ctx.stroke(fanPath);
      } else {
        ctx.save();
        ctx.globalAlpha *= 0.92;
        ctx.fillStyle = colors.paper;
        ctx.fill(fanPath, 'evenodd');
        ctx.restore();
        ctx.strokeStyle = colors.ink;
        ctx.lineWidth = 1.8;
        ctx.stroke(fanPath);
        ctx.strokeStyle = colors.brass;
        ctx.lineWidth = 1.6;
        ctx.stroke(new Path2D('M4 18 L3 58'));
      }
      ctx.restore();
    } else if (prop === 'drumstick') {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = brush ? colors.wood : colors.ink;
      ctx.lineWidth = 3.8;
      ctx.stroke(new Path2D('M2 4 L5 46'));
      ctx.fillStyle = brush ? makeTone(ctx, 'crimson', [-3, 42, 16, 16], brush.fx, brush.fy, brush.glow) : colors.ink;
      ctx.strokeStyle = colors.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(5, 50, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    drawHide(ctx, brush, 'M-5-14 L-6-4 L-9 2 L-4 9 L1 12 L7 8 L13 -1 L11 -6 L6 -2 L5 -14 Z', '', 'gold', hide.faceOpacity, [-9, -14, 22, 26]);
    if (brush) { ctx.save(); ctx.strokeStyle = colors.ink; ctx.lineWidth = 1; ctx.stroke(new Path2D('M-4 9 L-1 6 M0 11 L3 8 M6-2 L5 2')); ctx.restore(); }
    ctx.restore();
    drawRivet(ctx, brush);
    drawRivet(ctx, brush, [0, foreLength], hardware.wristRivetRadius);
    ctx.restore();
    drawRivet(ctx, brush);
    ctx.restore();
  };
  drawArm(pose.left, 'accent');
  ctx.save();
  ctx.translate(0, -10); ctx.rotate(pose.head * Math.PI / 180);
  drawHide(ctx, brush, 'M-10 10 L-8-22 H11 L13 9 Z', '', 'gold', hide.faceOpacity, [-10, -22, 23, 32]);
  drawHide(ctx, brush, 'M-25-58 Q-3-82 26-63 L28-50 L39-40 L33-34 L34-27 L27-24 L29-18 L18-13 L6-19 L-16-18 L-24-34 Z', 'M9-54 Q18-59 26-52 Q20-46 9-54 Z M24-31 L32-31 L27-28 Z', 'gold', hide.faceOpacity, [-25, -82, 64, 69]);
  if (brush) {
    ctx.save();
    ctx.fillStyle = colors.ink;
    ctx.fill(new Path2D('M-22-52 Q-26-26 -19-10 L-9-15 L-18-50 Z M1-64 Q12-54 26-58 Q20-64 10-62 Z'));
    ctx.beginPath(); ctx.arc(20.5, -52, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fill(new Path2D('M30-36 C19-40 17-25 5-31 Q14-21 22-30 Z M12-23 Q25-13 29-20 Q18 2 5-12 Z'));
    ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.6; ctx.stroke(new Path2D('M-11-48 Q-1-58 2-45 Q0-38 -7-39 L-4-45'));
    ctx.fillStyle = makeTone(ctx, brush.accentTone, [-9, -38, 6, 6], brush.fx, brush.fy, brush.glow);
    ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(-6, -35, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  if (headwear === 'scholar') {
    drawHide(ctx, brush, SCHOLAR_RIBBON_OUTLINE, '', 'accent', hide.sleeveOpacity, [-60, -56, 38, 36]);
    drawHide(ctx, brush, SCHOLAR_CROWN_OUTLINE, SCHOLAR_CROWN_CUTS, 'main', hide.armorOpacity, [-34, -114, 64, 62]);
    if (brush) {
      ctx.save();
      ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 2.2; ctx.stroke(new Path2D('M-27-61 Q3-78 28-65'));
      ctx.fillStyle = makeTone(ctx, brush.accentTone, [4, -77, 9, 9], brush.fx, brush.fy, brush.glow);
      ctx.strokeStyle = colors.brass; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(8, -73, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  } else {
    for (let i = 0; i < 2; i++) {
      const bend = i ? pose.plume * 1.35 + 12 : pose.plume;
      const p = new Path2D(`M-26-96 Q${-66 - bend * 0.45} ${-140 + bend * 0.3} ${-116 - bend} ${-128 + i * 20 + bend * 0.45}`);
      ctx.save(); ctx.strokeStyle = colors.ink; ctx.lineCap = 'round'; ctx.lineWidth = 4.2; ctx.stroke(p);
      if (brush) { ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.8; ctx.setLineDash([9, 7]); ctx.stroke(p); }
      ctx.restore();
    }
    drawHide(ctx, brush, 'M-32-46 Q-43-64 -35-80 Q-56-88 -62-112 L-36-96 Q-49-114 -37-130 Q-29-102 -15-96 Q-6-122 12-129 L8-100 Q37-118 48-106 L31-85 L34-65 Q10-80 -16-64 L-21-44 Z', helmetCuts, 'crimson', hide.armorOpacity, [-62, -130, 110, 86]);
    if (brush) {
      ctx.save();
      ctx.strokeStyle = colors.brassHighlight; ctx.lineWidth = 1.8; ctx.stroke(new Path2D('M-31-66 Q-6-84 31-71 M-38-117 Q-35-98 -24-94 M-27-61 L-27-50'));
      ctx.save(); ctx.strokeStyle = colors.brass; ctx.setLineDash([1, 4]); ctx.lineCap = 'round'; ctx.stroke(new Path2D('M-22-84 Q-14-103 -1-91 T28-91')); ctx.restore();
      ctx.fillStyle = brush.brass; ctx.strokeStyle = colors.ink; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(7, -124, 5.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = makeTone(ctx, brush.accentTone, [-7, -86, 16, 15], brush.fx, brush.fy, brush.glow);
      ctx.strokeStyle = colors.brass; ctx.lineWidth = 1.5;
      const gem = new Path2D('M-5-76 Q-7-86 0-86 Q9-84 5-76 L0-71 Z'); ctx.fill(gem); ctx.stroke(gem);
      ctx.restore();
    }
  }
  ctx.restore();
  drawHide(ctx, brush, 'M-39 2 L-13-12 Q0 2 13-12 L41 4 L27 66 L57 139 Q34 157 18 148 Q0 162 -18 148 Q-36 158 -58 141 L-26 65 Z', breastCuts + skirtCuts, 'main', hide.armorOpacity, [-58, -12, 115, 174]);
  drawHide(ctx, brush, 'M-36 4 Q-27 15 -21 9 Q-13 17 0 11 Q13 17 21 9 Q27 15 37 4 L26-4 Q0 6 -26-4 Z', '', 'gold', hide.armorOpacity, [-36, -4, 73, 21]);
  drawHide(ctx, brush, 'M-28 64 Q0 74 29 64 L32 76 Q0 86 -31 75 Z', '', 'gold', hide.armorOpacity, [-31, 64, 63, 22]);
  if (brush) {
    ctx.save();
    ctx.strokeStyle = brush.trim; ctx.lineWidth = 1.55;
    ctx.beginPath(); ctx.arc(0, 30, 12, 0, Math.PI * 2); ctx.stroke();
    ctx.stroke(new Path2D('M-50 137 Q-27 151 0 143 Q27 151 50 137 M-30 27 L-23 53 L0 65 L23 53 L30 27'));
    ctx.save(); ctx.setLineDash([1, 4]); ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.stroke(new Path2D('M-29 80 L-49 134 M-10 85 L-16 121 M29 80 L49 134 M10 85 L16 121')); ctx.restore();
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side, 1); ctx.lineWidth = 1.3;
      ctx.strokeStyle = colors.ink; ctx.stroke(new Path2D('M7 71 H13 V76 H18 V70 H24 V74 H27 M8 5 Q15 11 21 4 Q29-1 29 5 Q27 8 25 5'));
      ctx.strokeStyle = colors.brassHighlight; ctx.stroke(new Path2D('M32 110 Q22 104 18 112 M19 124 Q27 132 35 124'));
      ctx.restore();
    }
    const buckle = new Path2D('M-11 73 L0 65 L11 73 L0 81 Z');
    ctx.fillStyle = makeTone(ctx, brush.accentTone, [-11, 65, 22, 16], brush.fx, brush.fy, brush.glow);
    ctx.fill(buckle); ctx.strokeStyle = colors.ink; ctx.stroke(buckle);
    ctx.fillStyle = brush.brass; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, 73, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    drawRivet(ctx, brush, torsoPin);
  }
  drawArm(pose.right, 'main', handProp);
}

export function drawPuppet(ctx: CanvasRenderingContext2D, o: PuppetDrawOptions) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  ctx.fillStyle = colors.ink;
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 1;
  ctx.clearRect(0, 0, o.width, o.height);
  ctx.save();
  ctx.translate(o.px, o.py);
  ctx.scale(o.scale * o.direction, o.scale);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = colors.ink;
  const {outlineWidth} = hide;
  const {shellWeights} = TUNABLES.projection;
  if (o.weight > 0) {
    ctx.fillStyle = colors.ink;
    shellWeights.forEach((op, i) => {
      ctx.save();
      ctx.globalAlpha = o.weight * op;
      ctx.lineWidth = outlineWidth + o.spread * (i + 1) / shellWeights.length;
      drawSilhouette(ctx, null, o);
      ctx.restore();
    });
  }
  ctx.save();
  ctx.globalAlpha = 1 - 0.18 * o.softness;
  ctx.lineWidth = outlineWidth;
  drawSilhouette(ctx, createBrush(ctx, o.lacquer, o.focusX, o.focusY, o.intensity), o);
  ctx.restore();
  ctx.restore();
}
