import {EASE, springStep, SPRING} from '../motion';
import {hashSeed, mulberry32} from '../rand';
import {clamp01, easeOutCubic} from '../time';

export type StrikePhase = 'idle' | 'approach' | 'windup' | 'slash' | 'impact' | 'followThrough';

export interface StrikeSpec {
  readonly approachFromFrame: number;
  readonly windupFrame: number;
  readonly slashFrame: number;
  readonly impactFrame: number;
  readonly recoverEndFrame: number;
  readonly hitStopFrames?: number;
  readonly startX: number;
  readonly strikeX: number;
  readonly facing?: 1 | -1;
  readonly arcStartDeg?: number;
  readonly arcEndDeg?: number;
  readonly seed?: string;
}

export interface SparkParticle {
  readonly dx: number;
  readonly dy: number;
  readonly len: number;
  readonly angleDeg: number;
  readonly opacity: number;
  readonly hot: boolean;
}

export interface StrikePose {
  readonly phase: StrikePhase;
  readonly hitStopped: boolean;
  readonly impactIntensity: number;
  readonly worldX: number;
  readonly crouchY: number;
  readonly torsoLeanDeg: number;
  readonly weaponArmDeg: number;
  readonly weaponElbowDeg: number;
  readonly weaponAngleDeg: number;
  readonly offArmDeg: number;
  readonly frontThighDeg: number;
  readonly frontKneeDeg: number;
  readonly backThighDeg: number;
  readonly backKneeDeg: number;
  readonly slashTrail: {
    readonly visible: boolean;
    readonly startDeg: number;
    readonly endDeg: number;
    readonly opacity: number;
    readonly width: number;
  };
  readonly sparks: readonly SparkParticle[];
  readonly shockwaveRadius: number;
  readonly shockwaveOpacity: number;
}

function assertFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite, got ${value}`);
  return value;
}

function validateStrikeSpec(spec: StrikeSpec): {
  hitStop: number;
  facing: 1 | -1;
  arcStart: number;
  arcEnd: number;
  seed: string;
} {
  const frames = [
    spec.approachFromFrame,
    spec.windupFrame,
    spec.slashFrame,
    spec.impactFrame,
    spec.recoverEndFrame,
  ];
  for (const f of frames) {
    if (!Number.isInteger(f)) throw new Error(`StrikeSpec frame ${f} must be an integer`);
  }
  if (
    !(
      spec.approachFromFrame <= spec.windupFrame &&
      spec.windupFrame < spec.slashFrame &&
      spec.slashFrame < spec.impactFrame &&
      spec.impactFrame < spec.recoverEndFrame
    )
  ) {
    throw new Error(
      `Invalid StrikeSpec phase order: [${frames.join(', ')}] (must satisfy approach <= windup < slash < impact < recoverEnd)`
    );
  }
  const hitStop = spec.hitStopFrames ?? 3;
  if (!Number.isInteger(hitStop) || hitStop < 0 || hitStop > 8) {
    throw new Error(`StrikeSpec.hitStopFrames must be an integer in [0, 8], got ${hitStop}`);
  }
  assertFinite(spec.startX, 'StrikeSpec.startX');
  assertFinite(spec.strikeX, 'StrikeSpec.strikeX');
  const facing: 1 | -1 = spec.facing ?? (spec.strikeX >= spec.startX ? 1 : -1);
  const arcStart = spec.arcStartDeg ?? -145;
  const arcEnd = spec.arcEndDeg ?? -312;
  assertFinite(arcStart, 'StrikeSpec.arcStartDeg');
  assertFinite(arcEnd, 'StrikeSpec.arcEndDeg');
  return {hitStop, facing, arcStart, arcEnd, seed: spec.seed ?? 'strike'};
}

function generateSparks(elapsedFromImpact: number, seed: string): {
  sparks: SparkParticle[];
  shockwaveRadius: number;
  shockwaveOpacity: number;
} {
  if (elapsedFromImpact < 0 || elapsedFromImpact > 18) {
    return {sparks: [], shockwaveRadius: 0, shockwaveOpacity: 0};
  }
  const u = elapsedFromImpact / 18;
  const rng = mulberry32(hashSeed('strike-sparks', seed));
  const sparks: SparkParticle[] = [];
  for (let i = 0; i < 14; i++) {
    const baseAngle = (i / 14) * 360 + (rng() - 0.5) * 26;
    const rad = (baseAngle * Math.PI) / 180;
    const speed = 135 + rng() * 195;
    const dist = speed * easeOutCubic(u);
    const len = (18 + rng() * 28) * (1 - u * 0.65);
    sparks.push({
      dx: Math.cos(rad) * dist,
      dy: Math.sin(rad) * dist + u * u * 36,
      len,
      angleDeg: baseAngle,
      opacity: clamp01((1 - u) * 1.15),
      hot: i % 3 === 0,
    });
  }
  const shockwaveRadius = 24 + easeOutCubic(clamp01(elapsedFromImpact / 14)) * 185;
  const shockwaveOpacity = elapsedFromImpact <= 14 ? clamp01((1 - elapsedFromImpact / 14) * 0.92) : 0;
  return {sparks, shockwaveRadius, shockwaveOpacity};
}

export function evalStrikeAction(frame: number, spec: StrikeSpec): StrikePose {
  assertFinite(frame, 'frame');
  const {hitStop, facing, arcStart, arcEnd, seed} = validateStrikeSpec(spec);

  const hitStopEnd = spec.impactFrame + hitStop - 1;
  const impactElapsed = frame - spec.impactFrame;
  const impactIntensity =
    impactElapsed >= 0 && impactElapsed <= 12 ? clamp01(1 - impactElapsed / 12) : 0;
  const {sparks, shockwaveRadius, shockwaveOpacity} = generateSparks(impactElapsed, seed);

  if (frame < spec.approachFromFrame) {
    return {
      phase: 'idle',
      hitStopped: false,
      impactIntensity: 0,
      worldX: spec.startX,
      crouchY: 0,
      torsoLeanDeg: 4 * facing,
      weaponArmDeg: -22,
      weaponElbowDeg: -36,
      weaponAngleDeg: -28,
      offArmDeg: 18,
      frontThighDeg: 12,
      frontKneeDeg: 14,
      backThighDeg: -10,
      backKneeDeg: 10,
      slashTrail: {visible: false, startDeg: arcStart, endDeg: arcStart, opacity: 0, width: 0},
      sparks: [],
      shockwaveRadius: 0,
      shockwaveOpacity: 0,
    };
  }

  if (frame < spec.windupFrame) {
    const p = EASE.standard((frame - spec.approachFromFrame) / Math.max(1, spec.windupFrame - spec.approachFromFrame));
    const stride = Math.sin(p * Math.PI * 2) * 16;
    return {
      phase: 'approach',
      hitStopped: false,
      impactIntensity: 0,
      worldX: spec.startX + (spec.strikeX - spec.startX) * (0.45 * p),
      crouchY: 6 * p,
      torsoLeanDeg: (6 + 10 * p) * facing,
      weaponArmDeg: -22 - 42 * p,
      weaponElbowDeg: -36 - 24 * p,
      weaponAngleDeg: -28 - 46 * p,
      offArmDeg: 18 + 20 * p,
      frontThighDeg: 12 + stride,
      frontKneeDeg: 14 + 10 * p,
      backThighDeg: -10 - stride,
      backKneeDeg: 10 + 8 * p,
      slashTrail: {visible: false, startDeg: arcStart, endDeg: arcStart, opacity: 0, width: 0},
      sparks: [],
      shockwaveRadius: 0,
      shockwaveOpacity: 0,
    };
  }

  if (frame < spec.slashFrame) {
    const p = EASE.anticipate((frame - spec.windupFrame) / Math.max(1, spec.slashFrame - spec.windupFrame));
    const cp = clamp01(p);
    return {
      phase: 'windup',
      hitStopped: false,
      impactIntensity: 0,
      worldX: spec.startX + (spec.strikeX - spec.startX) * (0.45 + 0.12 * p),
      crouchY: 6 + 14 * cp,
      torsoLeanDeg: (16 - 30 * cp) * facing,
      weaponArmDeg: -64 + (arcStart + 64) * cp,
      weaponElbowDeg: -60 + 18 * cp,
      weaponAngleDeg: -74 + (arcStart + 74) * cp,
      offArmDeg: 38 + 26 * cp,
      frontThighDeg: 22,
      frontKneeDeg: 30,
      backThighDeg: -24,
      backKneeDeg: 18,
      slashTrail: {visible: false, startDeg: arcStart, endDeg: arcStart, opacity: 0, width: 0},
      sparks: [],
      shockwaveRadius: 0,
      shockwaveOpacity: 0,
    };
  }

  const impactArm = arcEnd - 12;
  const impactAngle = arcEnd;

  if (frame < spec.impactFrame) {
    const p = EASE.snap((frame - spec.slashFrame) / Math.max(1, spec.impactFrame - spec.slashFrame));
    const curWeapon = arcStart + (impactAngle - arcStart) * p;
    return {
      phase: 'slash',
      hitStopped: false,
      impactIntensity: 0,
      worldX: spec.startX + (spec.strikeX - spec.startX) * (0.57 + 0.43 * p),
      crouchY: 20 - 6 * p,
      torsoLeanDeg: (-14 + 40 * p) * facing,
      weaponArmDeg: arcStart + (impactArm - arcStart) * p,
      weaponElbowDeg: -42 + 34 * p,
      weaponAngleDeg: curWeapon,
      offArmDeg: 64 - 84 * p,
      frontThighDeg: 22 + 16 * p,
      frontKneeDeg: 30 + 6 * p,
      backThighDeg: -24 - 14 * p,
      backKneeDeg: 18 - 10 * p,
      slashTrail: {
        visible: true,
        startDeg: arcStart,
        endDeg: curWeapon,
        opacity: 0.92,
        width: 28,
      },
      sparks: [],
      shockwaveRadius: 0,
      shockwaveOpacity: 0,
    };
  }

  if (hitStop > 0 && frame <= hitStopEnd) {
    return {
      phase: 'impact',
      hitStopped: true,
      impactIntensity,
      worldX: spec.strikeX,
      crouchY: 14,
      torsoLeanDeg: 26 * facing,
      weaponArmDeg: impactArm,
      weaponElbowDeg: -8,
      weaponAngleDeg: impactAngle,
      offArmDeg: -20,
      frontThighDeg: 38,
      frontKneeDeg: 36,
      backThighDeg: -38,
      backKneeDeg: 8,
      slashTrail: {
        visible: true,
        startDeg: arcStart + (impactAngle - arcStart) * 0.18,
        endDeg: impactAngle,
        opacity: 0.96,
        width: 32,
      },
      sparks,
      shockwaveRadius,
      shockwaveOpacity,
    };
  }

  const recoverStart = spec.impactFrame + hitStop;
  const recSpan = Math.max(1, spec.recoverEndFrame - recoverStart);
  const recP = clamp01((frame - recoverStart) / recSpan);
  const settle = springStep((frame - recoverStart) / 30, SPRING.snappy);
  const overshoot = Math.sin(Math.min(1, recP * 2.5) * Math.PI) * 14;
  const trailOpacity = recP < 0.45 ? (1 - recP / 0.45) * 0.72 : 0;

  return {
    phase: 'followThrough',
    hitStopped: false,
    impactIntensity,
    worldX: spec.strikeX + 10 * facing * Math.sin(Math.min(1, recP * 2) * Math.PI) * 0.5,
    crouchY: 14 * (1 - clamp01(settle * 0.75)),
    torsoLeanDeg: (26 - 18 * clamp01(settle)) * facing,
    weaponArmDeg: impactArm + overshoot * 0.7 - 24 * clamp01(recP),
    weaponElbowDeg: -8 - 18 * clamp01(recP),
    weaponAngleDeg: impactAngle + overshoot - 18 * clamp01(recP),
    offArmDeg: -20 + 32 * clamp01(recP),
    frontThighDeg: 38 - 18 * clamp01(settle),
    frontKneeDeg: 36 - 18 * clamp01(settle),
    backThighDeg: -38 + 20 * clamp01(settle),
    backKneeDeg: 8 + 4 * clamp01(settle),
    slashTrail: {
      visible: trailOpacity > 0.02,
      startDeg: arcStart + (impactAngle - arcStart) * (0.3 + 0.5 * recP),
      endDeg: impactAngle + overshoot,
      opacity: trailOpacity,
      width: 24 * (1 - recP),
    },
    sparks,
    shockwaveRadius,
    shockwaveOpacity,
  };
}

export interface ClashReactionSpec {
  readonly impactFrame: number;
  readonly durationFrames?: number;
  readonly knockbackPx?: number;
  readonly pushDir: 1 | -1;
  readonly guardArmDeg?: number;
  readonly hitStopFrames?: number;
}

export interface ClashReactionPose {
  readonly active: boolean;
  readonly offsetX: number;
  readonly staggerLeanDeg: number;
  readonly crouchY: number;
  readonly guardArmDeg: number;
  readonly flash: number;
  readonly heelDust: readonly {readonly dx: number; readonly dy: number; readonly r: number; readonly opacity: number}[];
}

export function evalClashReaction(frame: number, spec: ClashReactionSpec): ClashReactionPose {
  assertFinite(frame, 'frame');
  if (!Number.isInteger(spec.impactFrame)) throw new Error('ClashReactionSpec.impactFrame must be an integer');
  const dur = spec.durationFrames ?? 32;
  const knockbackPx = spec.knockbackPx ?? 145;
  const guardArmDeg = spec.guardArmDeg ?? -48;
  const hitStop = spec.hitStopFrames ?? 3;
  if (dur < 6) throw new Error('ClashReactionSpec.durationFrames must be >= 6');

  if (frame < spec.impactFrame) {
    return {
      active: false,
      offsetX: 0,
      staggerLeanDeg: 0,
      crouchY: 0,
      guardArmDeg,
      flash: 0,
      heelDust: [],
    };
  }

  const elapsed = frame - spec.impactFrame;
  const flash = elapsed <= 6 ? clamp01(1 - elapsed / 6) : 0;
  if (elapsed < hitStop) {
    return {
      active: true,
      offsetX: 6 * spec.pushDir,
      staggerLeanDeg: 8 * spec.pushDir,
      crouchY: 12,
      guardArmDeg: guardArmDeg - 12,
      flash,
      heelDust: [{dx: -16 * spec.pushDir, dy: -6, r: 10, opacity: 0.55}],
    };
  }

  const moveP = clamp01((elapsed - hitStop) / Math.max(1, dur - hitStop));
  const pushEase = EASE.emphasizedDecel(moveP);
  const staggerWave = Math.sin(Math.min(1, moveP * 1.4) * Math.PI);
  const heelDust =
    moveP < 0.85
      ? [0, 1, 2].map((i) => ({
          dx: (-24 - i * 26) * spec.pushDir,
          dy: -6 - i * 5 - moveP * 12,
          r: 10 + i * 5 + moveP * 10,
          opacity: clamp01((1 - moveP / 0.85) * (0.62 - i * 0.14)),
        }))
      : [];

  return {
    active: true,
    offsetX: (6 + (knockbackPx - 6) * pushEase) * spec.pushDir,
    staggerLeanDeg: (8 + 20 * staggerWave) * spec.pushDir,
    crouchY: 12 + 12 * staggerWave,
    guardArmDeg: guardArmDeg - 12 + 34 * staggerWave,
    flash,
    heelDust,
  };
}

export interface ChainSpec {
  readonly ax: number;
  readonly ay: number;
  readonly bx: number;
  readonly by: number;
  readonly links?: number;
  readonly sag?: number;
  readonly cutIndex?: number;
  readonly cutFrame: number;
  readonly gravity?: number;
}

export interface ChainLinkPose {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly angleDeg: number;
  readonly side: 'intact' | 'left' | 'right' | 'shard';
  readonly opacity: number;
}

export interface ChainState {
  readonly severed: boolean;
  readonly cutX: number;
  readonly cutY: number;
  readonly cutAgeFrames: number;
  readonly links: readonly ChainLinkPose[];
}

export function evalSeverableChain(frame: number, spec: ChainSpec): ChainState {
  assertFinite(frame, 'frame');
  assertFinite(spec.ax, 'ChainSpec.ax');
  assertFinite(spec.ay, 'ChainSpec.ay');
  assertFinite(spec.bx, 'ChainSpec.bx');
  assertFinite(spec.by, 'ChainSpec.by');
  if (!Number.isInteger(spec.cutFrame)) throw new Error('ChainSpec.cutFrame must be an integer');

  const n = spec.links ?? 14;
  const sag = spec.sag ?? 42;
  const gravity = spec.gravity ?? 980;
  if (!Number.isInteger(n) || n < 4) throw new Error(`ChainSpec.links must be integer >= 4, got ${n}`);
  const cutIndex = spec.cutIndex ?? Math.floor(n / 2);
  if (!Number.isInteger(cutIndex) || cutIndex < 2 || cutIndex > n - 2) {
    throw new Error(`ChainSpec.cutIndex must be in [2, ${n - 2}], got ${cutIndex}`);
  }

  const basePoint = (t: number): {x: number; y: number} => ({
    x: spec.ax + (spec.bx - spec.ax) * t,
    y: spec.ay + (spec.by - spec.ay) * t + 4 * sag * t * (1 - t),
  });

  const cutPt = basePoint(cutIndex / (n - 1));
  const span = Math.hypot(spec.bx - spec.ax, spec.by - spec.ay);
  const linkStep = span / Math.max(1, n - 1);

  if (frame < spec.cutFrame) {
    const tremor = frame >= spec.cutFrame - 4 ? Math.sin((frame - spec.cutFrame) * 3.1) * 1.8 : 0;
    const links: ChainLinkPose[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const p = basePoint(t);
      const pNext = basePoint(Math.min(1, t + 0.02));
      const pPrev = basePoint(Math.max(0, t - 0.02));
      const angleDeg = (Math.atan2(pNext.y - pPrev.y, pNext.x - pPrev.x) * 180) / Math.PI;
      links.push({
        index: i,
        x: p.x,
        y: p.y + tremor * Math.sin(t * Math.PI),
        angleDeg,
        side: 'intact',
        opacity: 1,
      });
    }
    return {
      severed: false,
      cutX: cutPt.x,
      cutY: cutPt.y,
      cutAgeFrames: 0,
      links,
    };
  }

  const cutAge = frame - spec.cutFrame;
  const sec = cutAge / 30;
  const fallAngleSwing = Math.exp(-sec * 2.1) * Math.cos(sec * 7.2);
  const swingP = clamp01(1 - fallAngleSwing);
  const links: ChainLinkPose[] = [];

  for (let i = 0; i < n; i++) {
    const isLeft = i < cutIndex;
    const anchorX = isLeft ? spec.ax : spec.bx;
    const anchorY = isLeft ? spec.ay : spec.by;
    const distIdx = isLeft ? i : n - 1 - i;
    const orig = basePoint(i / (n - 1));
    const origAngle = Math.atan2(orig.y - anchorY, orig.x - anchorX);
    const targetAngle = Math.PI / 2 + (isLeft ? -0.08 : 0.08) * fallAngleSwing;
    const curAngle = distIdx === 0 ? origAngle : origAngle + (targetAngle - origAngle) * swingP;
    const dist = distIdx * linkStep;
    const x = distIdx === 0 ? anchorX : anchorX + Math.cos(curAngle) * dist;
    const y = distIdx === 0 ? anchorY : anchorY + Math.sin(curAngle) * dist;
    const angleDeg = (curAngle * 180) / Math.PI + (isLeft ? 0 : 180);
    links.push({
      index: i,
      x,
      y,
      angleDeg,
      side: isLeft ? 'left' : 'right',
      opacity: 1,
    });
  }

  // Ballistic iron shards ejected from the cut point
  if (cutAge <= 24) {
    const shardVels = [
      {vx: -180, vy: -210, spin: 420},
      {vx: 95, vy: -260, spin: -540},
      {vx: 210, vy: -140, spin: 380},
    ];
    for (let s = 0; s < shardVels.length; s++) {
      const sv = shardVels[s];
      links.push({
        index: n + s,
        x: cutPt.x + sv.vx * sec,
        y: cutPt.y + sv.vy * sec + 0.5 * gravity * sec * sec,
        angleDeg: sv.spin * sec,
        side: 'shard',
        opacity: clamp01(1 - cutAge / 24),
      });
    }
  }

  return {
    severed: true,
    cutX: cutPt.x,
    cutY: cutPt.y,
    cutAgeFrames: cutAge,
    links,
  };
}
