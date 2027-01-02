import {clamp01, seg, smooth} from '../../core/time';
import {actionAt} from '../../core/narrative/action';
import {MINERAL_TOKENS, hexRgba, mixHex} from './palette';

export interface FlightPose {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
  readonly pitchDeg?: number;
  readonly yawDeg?: number;
  readonly bankDeg?: number;
  readonly grip?: number;
  readonly glide?: number;
  readonly fold?: number;
  readonly beatPhase?: number;
  readonly simplified?: boolean;
}

/** The stone keeps falling while the bird banks through both shots. */
export function pullOutFlight(frame:number, hit:number, source:FlightPose, width:number, height:number):FlightPose {
  const dt = frame-hit;
  const flare = actionAt(frame,hit,'gesture',{drive:14,prep:0,lag:4});
  const brake = actionAt(frame,hit+8,'inertia',{drive:16,prep:0,lag:3});
  const turn = smooth(seg(dt,8,35));
  const across = smooth(seg(dt,21,78));
  const u = seg(dt,-14,10);
  const x = source.x + (width*.785-source.x)*smooth(seg(dt,-14,19)) - width*.565*across;
  const y = source.y + height*(.15*Math.sin(Math.PI*u)-.036*smooth(u)
     -.115*smooth(seg(dt,10,32))+.15*smooth(seg(dt,32,52))-.155*smooth(seg(dt,52,78)));
  const k = smooth(seg(dt,-14,27));
  return {x,y,scale:source.scale*(1-.33*k),pitchDeg:(source.pitchDeg??0)*(1-flare.progress)
      -34*brake.pose+52*turn-32*smooth(seg(dt,33,49))+30*smooth(seg(dt,49,72)),
    bankDeg:(source.bankDeg??0)*(1-flare.progress)+57*Math.sin(Math.PI*turn)+19*turn,
    yawDeg:(source.yawDeg??0)+21*brake.progress-144*turn,
    grip:0,fold:(source.fold??0)*(1-clamp01(flare.follow)),glide:(source.glide??0)*(1-flare.progress)+.2*turn,
    beatPhase:frame/30*14.2+1.18*brake.follow};
}

type Vec3 = readonly [number, number, number];
type Vec2 = readonly [number, number];

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function lerp2(a: Vec2, b: Vec2, t: number): Vec2 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  points: readonly Vec2[],
  widths: number | readonly number[],
  color: string,
  alpha = 1
): readonly [Vec2[], Vec2[]] {
  const lower: Vec2[] = [];
  const upper: Vec2[] = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[Math.max(i - 1, 0)];
    const q = points[Math.min(i + 1, points.length - 1)];
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const w = typeof widths === 'number' ? widths : widths[i];
    const h = w / (Math.hypot(dx, dy) + 0.001);
    lower.push([points[i][0] + dy * h, points[i][1] - dx * h]);
    upper.push([points[i][0] - dy * h, points[i][1] + dx * h]);
  }
  ctx.fillStyle = hexRgba(color, alpha);
  ctx.beginPath();
  ctx.moveTo(lower[0][0], lower[0][1]);
  for (let i = 1; i < lower.length; i++) ctx.lineTo(lower[i][0], lower[i][1]);
  for (let i = upper.length - 1; i >= 0; i--) ctx.lineTo(upper[i][0], upper[i][1]);
  ctx.closePath();
  ctx.fill();
  return [lower, upper];
}

/** Faceted crimson-gold cinnabar mineral stone anchor (shared continuity prop across cuts). */
export function drawCinnabarStone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotDeg = 0,
  light = 1
): void {
  if (radius < 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((rotDeg * Math.PI) / 180);
  const s = radius / 68;
  ctx.scale(s, s);

  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 145);
  glow.addColorStop(0, hexRgba('#FF310E', 0.42 * light));
  glow.addColorStop(0.5, hexRgba('#FF6A2B', 0.16 * light));
  glow.addColorStop(1, 'rgba(255,49,14,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 145, 0, Math.PI * 2);
  ctx.fill();

  const pts: Vec2[] = [
    [-73, -12],
    [-40, -51],
    [-1, -61],
    [45, -47],
    [71, -17],
    [62, 19],
    [33, 47],
    [-10, 52],
    [-58, 35],
  ];
  const grad = ctx.createLinearGradient(-13, -60, 39, 45);
  grad.addColorStop(0, '#FFD98A');
  grad.addColorStop(0.32, '#DE3813');
  grad.addColorStop(0.72, '#851B17');
  grad.addColorStop(1, '#220F19');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();

  const facets: ReadonlyArray<readonly [readonly [number, number, number], string]> = [
    [[0, 1, 8], '#5E1F20'],
    [[1, 2, 3], '#FFCD6F'],
    [[3, 4, 5], '#E96529'],
    [[5, 6, 7], '#592128'],
  ];
  for (const [idx, col] of facets) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[idx[0]][0], pts[idx[0]][1]);
    ctx.lineTo(pts[idx[1]][0], pts[idx[1]][1]);
    ctx.lineTo(pts[idx[2]][0], pts[idx[2]][1]);
    ctx.closePath();
    ctx.fill();
  }

  ctx.strokeStyle = '#FFEFB5';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < 5; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 187, 105, 0.88)';
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  ctx.moveTo(-63, 11);
  for (const [fx, fy] of [
    [-39, 1],
    [-27, -11],
    [-4, -9],
    [14, -26],
    [54, -39],
  ] as const) {
    ctx.lineTo(fx, fy);
  }
  ctx.stroke();

  ctx.restore();
}

export interface FlightSockets {
  readonly headCenter: readonly [number, number];
  readonly beakTip: readonly [number, number];
  readonly stoneCenter: readonly [number, number];
  readonly stoneRadius: number;
}

function projectBirdPoint(p: Vec3, yawDeg: number, bankDeg: number): Vec2 {
  const yaw = (yawDeg * Math.PI) / 180;
  const bank = (bankDeg * Math.PI) / 180;
  const ca = Math.cos(yaw);
  const sa = Math.sin(yaw);
  const cb = Math.cos(bank);
  const sb = Math.sin(bank);
  const px = p[0];
  const py = p[1] * cb + p[2] * sb;
  const pz = p[2] * cb - p[1] * sb;
  const u = px * ca - pz * sa;
  const v = px * sa + pz * ca;
  const f = 1 / Math.max(0.25, 1 - v * 0.00046);
  return [u * f, py * f];
}

/** Compute world-space socket coordinates matching `drawMythicBird` identically (zero release teleport). */
export function getMythicBirdSockets(frame: number, pose: FlightPose): FlightSockets {
  const t = frame / 30;
  const {x, y, scale, pitchDeg = 0, yawDeg = 0, bankDeg = 0, grip = 1, glide = 0, beatPhase} = pose;
  const yaw = (yawDeg * Math.PI) / 180;
  const ca = Math.cos(yaw);
  const ph = beatPhase ?? t * 14.2;
  const flap = Math.sin(ph + 0.16 * Math.sin(ph)) * (1 - glide);
  const hp = projectBirdPoint([119, -46 - 5 * flap, 0], yawDeg, bankDeg);

  const pitch = (pitchDeg * Math.PI) / 180;
  const headRot = (2 * Math.cos(ph) * (1 - glide) * Math.PI) / 180;
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const toWorld = (lx: number, ly: number): readonly [number, number] => {
    const slx = lx * 0.99;
    const sly = ly * 0.99;
    const rx = hp[0] + slx * Math.cos(headRot) - sly * Math.sin(headRot);
    const ry = hp[1] + slx * Math.sin(headRot) + sly * Math.cos(headRot);
    return [x + (rx * cp - ry * sp) * scale, y + (rx * sp + ry * cp) * scale];
  };

  return {
    headCenter: toWorld(0, 0),
    beakTip: toWorld(119 * ca, 26),
    stoneCenter: toWorld(104 * ca, 32 + 6 * grip),
    stoneRadius: 25 * grip * scale * 0.99,
  };
}

/**
 * Render articulated 3D-projected mythic winged creature with 3-joint delayed wingbeat,
 * individually fanned quills, mineral covert plumage, and flowing cinnabar tail ribbons.
 */
export function drawMythicBird(ctx: CanvasRenderingContext2D, frame: number, pose: FlightPose): void {
  const t = frame / 30;
  const {
    x,
    y,
    scale,
    pitchDeg = 0,
    yawDeg = 0,
    bankDeg = 0,
    grip = 1,
    glide = 0,
    fold = 0,
    beatPhase,
    simplified = false,
  } = pose;
  if (scale <= 0.01) return;

  const yaw = (yawDeg * Math.PI) / 180;
  const bank = (bankDeg * Math.PI) / 180;
  const ca = Math.cos(yaw);
  const sa = Math.sin(yaw);
  const cb = Math.cos(bank);
  const sb = Math.sin(bank);
  const ph = beatPhase ?? t * 14.2;
  const flap = Math.sin(ph + 0.16 * Math.sin(ph)) * (1 - glide);
  const v1 = 1 - glide;

  const project = (p: Vec3): Vec2 => projectBirdPoint(p, yawDeg, bankDeg);

  const drawQuill = (a: Vec2, b: Vec2, w: number, shade: string, tip: string | null, rim: string, barbs: boolean) => {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 0.5) return;
    const f = w / (0.001 + len);
    const u = -dy * f;
    const v = dx * f;
    const pt = (k: number, q: number): Vec2 => [a[0] + dx * k + u * q, a[1] + dy * k + v * q];

    const p0 = pt(0, 0);
    const p1 = pt(0.17, -0.95);
    const p2 = pt(0.63, -0.96);
    const p3 = pt(0.87, -0.43);
    const p4 = pt(1, 0);
    const p5 = pt(0.79, 0.29);
    const p6 = pt(0.24, 1.14);

    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.bezierCurveTo(p5[0], p5[1], p6[0], p6[1], p0[0], p0[1]);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hexRgba(rim, 0.84);
    ctx.lineWidth = 0.96;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
    ctx.lineTo(p4[0], p4[1]);
    ctx.stroke();

    if (simplified) return;
    if (tip) {
      const t0 = pt(0.69, -0.62);
      const t1 = pt(0.985, -0.03);
      const t2 = pt(0.85, 0.22);
      const t3 = pt(0.72, 0.36);
      const t4 = pt(0.76, 0);
      ctx.fillStyle = tip;
      ctx.beginPath();
      ctx.moveTo(t0[0], t0[1]);
      ctx.lineTo(t1[0], t1[1]);
      ctx.lineTo(t2[0], t2[1]);
      ctx.lineTo(t3[0], t3[1]);
      ctx.lineTo(t4[0], t4[1]);
      ctx.closePath();
      ctx.fill();
    }
    if (barbs) {
      const r0 = pt(0.08, 0);
      const r1 = pt(0.51, -0.096);
      const r2 = pt(0.94, -0.035);
      ctx.strokeStyle = hexRgba(rim, 0.79);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(r0[0], r0[1]);
      ctx.quadraticCurveTo(r1[0], r1[1], r2[0], r2[1]);
      ctx.stroke();
    }
  };

  const drawWing = (side: -1 | 1) => {
    const p = ph + side * 0.048;
    const v = 1 - glide;
    const u = 1 - fold;
    const aAng = (0.32 + Math.sin(p + 0.19 * Math.sin(p)) * 0.93 * v) * u;
    const bAng = (0.12 + 0.98 * Math.sin(p - 0.86) * v) * u;
    const curl = (0.12 + 0.85 * Math.sin(p - 1.29) * v) * u;
    const bend = 0.5 + 0.5 * Math.cos(p - 0.47);

    const A: Vec3 = [47, -19, side * 39];
    const L1 = 151 * u;
    const X: Vec3 = [2 - 64 * fold, -19 - L1 * Math.sin(aAng), side * (39 + L1 * Math.cos(aAng))];
    const L2 = 143 * u * (1 - 0.27 * bend * v);
    const Y: Vec3 = [
      61 - 201 * fold - 0.25 * L2 * bend * v,
      X[1] - L2 * Math.sin(bAng),
      X[2] + side * L2 * Math.cos(bAng),
    ];

    const fan = (j: number): readonly [Vec3, Vec3] => {
      const h = j / 18;
      const ori = h < 0.56 ? lerp3(A, X, h / 0.56) : lerp3(X, Y, (h - 0.56) / 0.44);
      const L = (97 + 187 * Math.sin(h * 1.54)) * (1 - 0.51 * fold);
      const st = Math.pow(h, 2.1);
      const dx = (-178 - 63 * Math.sin(Math.PI * h) + 144 * st) * u - 108 * fold;
      const dy = 28 - 32 * h - 16 * fold;
      const extra = (18 + L * st) * u;
      return [ori, [ori[0] + dx, ori[1] + dy - extra * Math.sin(curl), ori[2] + side * extra * Math.cos(curl)]];
    };

    const ids: number[] = [];
    for (let i = 18; i >= 0; i -= simplified ? 2 : 1) ids.push(i);
    const coords = ids.map(fan);

    // Wing membrane undercoat
    ctx.fillStyle = '#0E2337';
    ctx.beginPath();
    const pA = project(A);
    const pX = project(X);
    const pY = project(Y);
    ctx.moveTo(pA[0], pA[1]);
    ctx.lineTo(pX[0], pX[1]);
    ctx.lineTo(pY[0], pY[1]);
    for (const [r, q] of coords) {
      const p1 = project(lerp3(r, q, 0.87));
      ctx.lineTo(p1[0], p1[1]);
    }
    ctx.closePath();
    ctx.fill();

    for (let idx = 0; idx < ids.length; idx++) {
      const i = ids[idx];
      const [r, q] = coords[idx];
      const shade = side === 1 ? mixHex('#274150', '#050E1D', 0.39 + 0.41 * Math.sin(i * 12.5 + 0.09)) : '#122337';
      const w = (i < 10 ? 42 : 37 - 1.4 * (i - 10)) * (1 - 0.53 * fold) * (simplified ? 1.32 : 1);
      drawQuill(project(r), project(q), w, shade, i >= 13 ? '#D8EADD' : null, '#70A7AC', true);
    }

    if (!simplified) {
      for (let k0 = 0; k0 < 2; k0++) {
        const f = 0.65 - k0 * 0.29;
        for (let idx = 0; idx < ids.length; idx++) {
          const i = ids[idx];
          const [r, q] = coords[idx];
          const A1 = project(lerp3(r, q, -0.08));
          const B1 = project(lerp3(r, q, f + 0.056 * Math.sin(i * 0.88)));
          const col =
            k0 === 0 ? (i > 9 && i < 16 ? '#F05225' : '#F1DFAC') : i % 3 ? '#087079' : '#0E4654';
          drawQuill(
            A1,
            B1,
            (k0 === 0 ? 25 : 31) * (1 - 0.4 * fold),
            k0 === 0 ? col : '#123543',
            k0 === 1 && i > 10 && i < 16 ? '#EE5729' : null,
            '#A6C6AA',
            false
          );
        }
      }
    }

    const ridge: Vec2[] = [];
    for (let i = 0; i < 8; i++) ridge.push(project(lerp3(A, X, i / 8)));
    for (let i = 0; i < 10; i++) ridge.push(project(lerp3(X, Y, i / 9)));
    drawRibbon(
      ctx,
      ridge,
      ridge.map((_, i) => 20 * (1 - i / 22) + 3),
      '#122438'
    );
    ctx.strokeStyle = 'rgba(198,239,230,0.85)';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(ridge[0][0], ridge[0][1]);
    for (let i = 1; i < ridge.length; i++) ctx.lineTo(ridge[i][0], ridge[i][1]);
    ctx.stroke();
  };

  const drawHead = () => {
    const hp = project([119, -46 - 5 * flap, 0]);
    const headProfileFactor = Math.max(0.58, Math.abs(ca));
    // Smooth crest scale across rear-facing ca=0 eliminates 95px sudden plume snap
    const crestScaleX = Math.abs(ca) < 0.28 ? (ca / 0.28) * 0.58 : (ca >= 0 ? 1 : -1) * headProfileFactor;
    ctx.save();
    ctx.translate(hp[0], hp[1]);
    ctx.rotate((2 * Math.cos(ph) * v1 * Math.PI) / 180);
    ctx.scale(0.99, 0.99);

    // Symmetrical cranial base centered at x=0
    ctx.fillStyle = '#101E2A';
    ctx.beginPath();
    ctx.arc(0, -5, 55, 0, Math.PI * 2);
    ctx.fill();

    // Swept crimson & indigo crest feathers + profile cranium highlight smoothly projected through ca=0
    ctx.save();
    ctx.scale(crestScaleX, 1);
    for (let j = 0; j < 5; j++) {
      const hh = 19 + 7 * Math.sin(t * 17 + j);
      ctx.fillStyle = j % 2 === 0 ? '#D53A1C' : '#0A2B3B';
      ctx.beginPath();
      ctx.moveTo(20, -35);
      ctx.bezierCurveTo(-35, -66, -55, -40 - hh, -128 + j * 15, -79 + 13 * j);
      ctx.bezierCurveTo(-88, -38, -32, -6, -7, -7);
      ctx.closePath();
      ctx.fill();
    }

    const headGrad = ctx.createLinearGradient(6, -61, -19, 48);
    headGrad.addColorStop(0, '#175664');
    headGrad.addColorStop(0.5, '#071928');
    headGrad.addColorStop(1, '#122536');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-63, -6);
    ctx.bezierCurveTo(-50, -98, 54, -56, 57, -16);
    ctx.bezierCurveTo(59, 21, 40, 42, 9, 47);
    ctx.lineTo(-47, 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // True cosine foreshortening on facial mask, beak, and gripped stone eliminates horizontal jump at ca=0
    if (Math.abs(ca) > 0.015) {
      ctx.save();
      ctx.scale(ca, 1);
      ctx.fillStyle = '#E9451C';
      ctx.beginPath();
      ctx.moveTo(-64, -23);
      ctx.bezierCurveTo(-27, -12, 14, -37, 57, -10);
      ctx.lineTo(43, 12);
      ctx.lineTo(20, 13);
      ctx.lineTo(-1, 3);
      ctx.closePath();
      ctx.fill();

      for (const [ex, ey, r, col] of [
        [22, -6, 13, '#250D10'],
        [22, -6, 10, MINERAL_TOKENS.amber],
        [24, -6, 7, MINERAL_TOKENS.indigo],
        [26, -9, 3.2, '#FFFDCA'],
      ] as const) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(ex, ey, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Beak
      ctx.fillStyle = '#C6905E';
      ctx.beginPath();
      ctx.moveTo(46, 4);
      ctx.bezierCurveTo(84, 1, 106, 12, 113, 26);
      ctx.lineTo(63, 37);
      ctx.lineTo(37, 21);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = MINERAL_TOKENS.pearl;
      ctx.beginPath();
      ctx.moveTo(46, -14);
      ctx.bezierCurveTo(96, -10, 117, 10, 119, 31);
      ctx.bezierCurveTo(103, 18, 74, 20, 37, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    if (grip > 0.02) {
      drawCinnabarStone(ctx, 104 * ca, 32 + 6 * grip, 25 * grip, 12);
    }
    ctx.restore();
  };

  const drawTail = () => {
    for (let j = -5; j <= 5; j++) {
      const a = project([-67, 13, 7 * j]);
      const d = project([-341 + Math.abs(j) * 16, 47 + Math.sin(t * 7 + j * 0.28) * 19 + 12 * flap, j * (17 - 4 * fold)]);
      drawQuill(a, d, 22, '#10283F', j % 2 ? '#91C6C0' : '#EDEBC4', '#8CB4B1', true);
    }
    if (!simplified) {
      for (const j of [1, -1] as const) {
        const ps: Vec2[] = [];
        const ws: number[] = [];
        for (let i = 0; i < 29; i++) {
          const u = i / 28;
          ps.push(
            project([
              -114 - 332 * u,
              22 + 39 * u + 30 * Math.sin(i * 0.29 - 11 * t + j * 0.71) * Math.pow(u, 0.65),
              j * 23 * (1 + u),
            ])
          );
          ws.push(10 * Math.pow(1 - u, 0.46) + 1.5);
        }
        const [sideEdge] = drawRibbon(ctx, ps, ws, '#F64115');
        ctx.strokeStyle = '#FFB149';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(sideEdge[0][0], sideEdge[0][1]);
        for (let i = 1; i < sideEdge.length; i++) ctx.lineTo(sideEdge[i][0], sideEdge[i][1]);
        ctx.stroke();
      }
    }
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((pitchDeg * Math.PI) / 180);
  ctx.scale(scale, scale);

  const away = ca < -0.002;
  if (sa < -0.6) drawHead();
  if (sa >= -0.6) drawTail();
  drawWing(ca >= 0 ? -1 : 1);

  // Legs
  for (const j of [-1, 1] as const) {
    const a = project([-39, 38, j * 21]);
    const bb = project([-105 + 37 * fold, 63 + 33 * fold, j * 30]);
    ctx.strokeStyle = '#FF542B';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(bb[0], bb[1]);
    ctx.stroke();
  }

  // Keel body
  ctx.save();
  ctx.scale(Math.max(0.4, Math.abs(ca)), 1);
  const bodyGrad = ctx.createLinearGradient(0, -53, 6, 74);
  bodyGrad.addColorStop(0, '#194154');
  bodyGrad.addColorStop(0.35, '#0D1A29');
  bodyGrad.addColorStop(0.7, '#0C2439');
  bodyGrad.addColorStop(1, '#077677');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-189, 29);
  ctx.bezierCurveTo(-73, -91, 90, -67, 127, -54);
  ctx.bezierCurveTo(170, -14, 139, 72, -9, 65);
  ctx.lineTo(-90, 58);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#D6E4C2';
  ctx.beginPath();
  ctx.moveTo(-141, 34);
  ctx.bezierCurveTo(-41, 41, 84, 62, 138, -16);
  ctx.bezierCurveTo(119, 52, 32, 79, -46, 56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  if (!away && sa >= -0.6) drawHead();
  else if (away && sa >= -0.6) drawHead();
  drawWing(ca >= 0 ? 1 : -1);
  if (sa < -0.6) drawTail();

  ctx.restore();
}

/** Distant fast-darting silhouette flock. */
export function drawBirdFlock(
  ctx: CanvasRenderingContext2D,
  frame: number,
  x: number,
  y: number,
  scale = 1,
  count = 7,
  color = '#091B27'
): void {
  const t = frame / 30;
  for (let i = 0; i < count; i++) {
    const dx = -i * 68 + (i % 2) * 18;
    const dy = (i % 2 ? 1 : -1) * i * 15 + 15 * Math.sin(t * 1.2 - i * 1.1);
    const s = scale * (1 - 0.033 * i);
    const h = 22 * Math.sin(t * 4.8 + i * 11);
    ctx.save();
    ctx.translate(x + scale * dx, y + dy * scale);
    ctx.rotate(((-8 * Math.sin(t + i)) * Math.PI) / 180);
    ctx.scale(s, s);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-32, -h);
    ctx.bezierCurveTo(-14, -h * 0.74 - 7, -6, -3, 0, 0);
    ctx.bezierCurveTo(12, -h * 0.96 - 3, 20, -h - 3, 32, -h);
    ctx.bezierCurveTo(14, -h + 6, 4, 4, 0, 5);
    ctx.bezierCurveTo(-9, -2, -16, -h * 0.75, -32, -h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function clampWingFold(v: number): number {
  return clamp01(v);
}
