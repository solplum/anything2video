import {EASE, noise1} from '../motion';
import {hashSeed} from '../rand';
import {clamp01, easeInOutCubic, easeOutCubic, smooth} from '../time';

export interface WalkSpec {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly fromX: number;
  readonly toX: number;
  readonly stepFrames?: number;
  readonly strideAmp?: number;
  readonly bounceAmp?: number;
  readonly leanDeg?: number;
  readonly facing?: 1 | -1;
  readonly footReachPx?: number;
  readonly ease?: 'linear' | 'easeInOut' | 'decel';
}

export interface FootContactEvent {
  readonly stepIndex: number;
  readonly foot: 'left' | 'right';
  readonly contactFrame: number;
  readonly contactX: number;
  readonly ageFrames: number;
}

export interface WalkPose {
  readonly active: boolean;
  readonly moving: boolean;
  readonly progress: number;
  readonly worldX: number;
  readonly hipBobY: number;
  readonly torsoLeanDeg: number;
  readonly stridePhase: number;
  readonly facing: 1 | -1;
  readonly frontThighDeg: number;
  readonly frontKneeDeg: number;
  readonly backThighDeg: number;
  readonly backKneeDeg: number;
  readonly frontShoulderDeg: number;
  readonly frontElbowDeg: number;
  readonly backShoulderDeg: number;
  readonly backElbowDeg: number;
  readonly footContacts: readonly FootContactEvent[];
}

function assertFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite, got ${value}`);
  return value;
}

function applyWalkEase(p: number, ease: WalkSpec['ease'] = 'easeInOut'): number {
  switch (ease) {
    case 'linear':
      return clamp01(p);
    case 'decel':
      return easeOutCubic(p);
    case 'easeInOut':
    default:
      return easeInOutCubic(p);
  }
}

function validateWalkSpec(spec: WalkSpec): {
  span: number;
  stepFrames: number;
  strideAmp: number;
  bounceAmp: number;
  leanDeg: number;
  facing: 1 | -1;
  numSteps: number;
  footReachPx: number;
} {
  if (!Number.isInteger(spec.fromFrame) || !Number.isInteger(spec.toFrame) || spec.toFrame <= spec.fromFrame) {
    throw new Error(`WalkSpec requires integer fromFrame < toFrame, got [${spec.fromFrame}, ${spec.toFrame}]`);
  }
  assertFinite(spec.fromX, 'WalkSpec.fromX');
  assertFinite(spec.toX, 'WalkSpec.toX');
  const stepFrames = spec.stepFrames ?? 15;
  assertFinite(stepFrames, 'WalkSpec.stepFrames');
  if (stepFrames < 4) throw new Error(`WalkSpec.stepFrames must be >= 4, got ${stepFrames}`);
  const strideAmp = spec.strideAmp ?? 24;
  const bounceAmp = spec.bounceAmp ?? 8;
  const leanDeg = spec.leanDeg ?? 7;
  assertFinite(strideAmp, 'WalkSpec.strideAmp');
  assertFinite(bounceAmp, 'WalkSpec.bounceAmp');
  assertFinite(leanDeg, 'WalkSpec.leanDeg');
  const span = spec.toFrame - spec.fromFrame;
  const numSteps = Math.max(1, Math.round(span / stepFrames));
  const facing: 1 | -1 = spec.facing ?? (spec.toX >= spec.fromX ? 1 : -1);
  const footReachPx = spec.footReachPx ?? 0;
  assertFinite(footReachPx, 'WalkSpec.footReachPx');
  return {span, stepFrames, strideAmp, bounceAmp, leanDeg, facing, numSteps, footReachPx};
}

export function collectFootstepFrames(spec: WalkSpec): ReadonlyArray<{
  readonly stepIndex: number;
  readonly foot: 'left' | 'right';
  readonly frame: number;
  readonly x: number;
}> {
  const {span, numSteps, facing, footReachPx} = validateWalkSpec(spec);
  const out: Array<{stepIndex: number; foot: 'left' | 'right'; frame: number; x: number}> = [];
  for (let k = 0; k < numSteps; k++) {
    const rawRatio = (k + 0.5) / numSteps;
    const contactFrame = Math.min(spec.toFrame, Math.max(spec.fromFrame, Math.round(spec.fromFrame + rawRatio * span)));
    const p = applyWalkEase((contactFrame - spec.fromFrame) / span, spec.ease);
    out.push({
      stepIndex: k,
      foot: k % 2 === 0 ? 'left' : 'right',
      frame: contactFrame,
      x: spec.fromX + (spec.toX - spec.fromX) * p + facing * footReachPx,
    });
  }
  return out;
}

export function evalWalkCycle(frame: number, spec: WalkSpec): WalkPose {
  assertFinite(frame, 'frame');
  const {span, strideAmp, bounceAmp, leanDeg, facing, numSteps} = validateWalkSpec(spec);
  const steps = collectFootstepFrames(spec);

  const rawP = clamp01((frame - spec.fromFrame) / span);
  const active = frame >= spec.fromFrame && frame <= spec.toFrame;
  const moving = active && rawP > 0 && rawP < 1;
  const stepSurge = active && numSteps >= 2 ? (0.025 / numSteps) * Math.sin(2 * numSteps * Math.PI * rawP) : 0;
  const posP = applyWalkEase(clamp01(rawP + stepSurge), spec.ease);
  const worldX = spec.fromX + (spec.toX - spec.fromX) * posP;

  const stridePhase = rawP * numSteps * Math.PI;
  const envelope = active ? smooth(Math.min(rawP / 0.1, (1 - rawP) / 0.1, 1)) : 0;
  const stride = Math.sin(stridePhase) * strideAmp * envelope;
  const hipBobY = active ? -Math.abs(Math.cos(stridePhase)) * bounceAmp * envelope : 0;
  const torsoLeanDeg = facing * leanDeg * envelope;

  const frontThighDeg = stride;
  const backThighDeg = -stride;
  const frontKneeDeg = (6 + Math.max(0, -Math.cos(stridePhase)) * 26) * envelope;
  const backKneeDeg = (6 + Math.max(0, Math.cos(stridePhase)) * 26) * envelope;

  const frontShoulderDeg = -stride * 0.65;
  const backShoulderDeg = stride * 0.65;
  const frontElbowDeg = (-12 - Math.max(0, Math.cos(stridePhase)) * 16) * envelope;
  const backElbowDeg = (-12 - Math.max(0, -Math.cos(stridePhase)) * 16) * envelope;

  const footContacts: FootContactEvent[] = [];
  for (const s of steps) {
    const age = frame - s.frame;
    if (age >= 0 && age <= 24) {
      footContacts.push({
        stepIndex: s.stepIndex,
        foot: s.foot,
        contactFrame: s.frame,
        contactX: s.x,
        ageFrames: age,
      });
    }
  }

  return {
    active,
    moving,
    progress: rawP,
    worldX,
    hipBobY,
    torsoLeanDeg,
    stridePhase,
    facing,
    frontThighDeg,
    frontKneeDeg,
    backThighDeg,
    backKneeDeg,
    frontShoulderDeg,
    frontElbowDeg,
    backShoulderDeg,
    backElbowDeg,
    footContacts,
  };
}

export type ExpressionId = 'focused' | 'weary' | 'troubled' | 'resolved' | 'warm';

export interface DramaKey {
  readonly frame: number;
  readonly expression: ExpressionId;
  readonly headPitchDeg?: number;
  readonly headTurnDeg?: number;
  readonly shoulderDrop?: number;
  readonly transitionFrames?: number;
}

export interface DramaPose {
  readonly breathY: number;
  readonly chestScaleY: number;
  readonly eyeOpen: number;
  readonly blinking: boolean;
  readonly headPitchDeg: number;
  readonly headTurnDeg: number;
  readonly shoulderDrop: number;
  readonly browTiltDeg: number;
  readonly browLiftY: number;
  readonly mouthCurve: number;
  readonly expression: ExpressionId;
}

const EXPRESSION_PRESETS: Record<
  ExpressionId,
  {readonly browTiltDeg: number; readonly browLiftY: number; readonly mouthCurve: number; readonly baseEyeOpen: number}
> = {
  focused: {browTiltDeg: -6, browLiftY: 1, mouthCurve: 0, baseEyeOpen: 0.94},
  weary: {browTiltDeg: 8, browLiftY: 3, mouthCurve: -2.5, baseEyeOpen: 0.72},
  troubled: {browTiltDeg: 13, browLiftY: -2, mouthCurve: -5, baseEyeOpen: 0.84},
  resolved: {browTiltDeg: -10, browLiftY: -1, mouthCurve: 2.5, baseEyeOpen: 1.0},
  warm: {browTiltDeg: 2, browLiftY: -3, mouthCurve: 7, baseEyeOpen: 0.96},
};

function evalBlinkFactor(frame: number, seed: string, blinkIntervalFrames: number): {factor: number; blinking: boolean} {
  if (frame < 1) return {factor: 1, blinking: false};
  let cursor = 22 + (hashSeed(seed, 'blink-start') % Math.max(12, Math.round(blinkIntervalFrames * 0.45)));
  let cycle = 0;
  while (cursor <= frame + 10) {
    const blinkLen = 5;
    if (frame >= cursor && frame < cursor + blinkLen) {
      const local = frame - cursor;
      // 2-frame snap close, 1-frame shut, 2-frame open
      const openness = local === 0 ? 0.45 : local === 1 ? 0.12 : local === 2 ? 0.05 : local === 3 ? 0.25 : 0.68;
      return {factor: openness, blinking: true};
    }
    const jitter = (hashSeed(seed, 'blink-gap', cycle++) % 41) - 18;
    cursor += Math.max(36, blinkIntervalFrames + jitter);
  }
  return {factor: 1, blinking: false};
}

export function evalDramaPose(
  frame: number,
  keys: readonly DramaKey[],
  opts: {readonly seed?: string; readonly blinkIntervalFrames?: number; readonly fps?: number} = {}
): DramaPose {
  assertFinite(frame, 'frame');
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new Error('evalDramaPose requires at least one DramaKey');
  }
  const seed = opts.seed ?? 'drama';
  const blinkIntervalFrames = opts.blinkIntervalFrames ?? 105;
  const fps = opts.fps ?? 30;
  if (blinkIntervalFrames < 20) throw new Error('blinkIntervalFrames must be >= 20');
  if (fps <= 0) throw new Error('fps must be > 0');

  const sorted: DramaKey[] = [...keys].sort((a, b) => a.frame - b.frame);
  for (let i = 0; i < sorted.length; i++) {
    const k = sorted[i];
    if (!Number.isFinite(k.frame)) throw new Error(`DramaKey #${i} frame must be finite`);
    if (!(k.expression in EXPRESSION_PRESETS)) {
      throw new Error(`Unknown ExpressionId "${k.expression}"`);
    }
    if (i > 0 && k.frame === sorted[i - 1].frame) {
      throw new Error(`Duplicate DramaKey frame ${k.frame}`);
    }
  }

  let activeIdx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (frame >= sorted[i].frame) activeIdx = i;
  }

  const cur = sorted[activeIdx];
  const curPreset = EXPRESSION_PRESETS[cur.expression];
  let headPitchDeg = cur.headPitchDeg ?? 0;
  let headTurnDeg = cur.headTurnDeg ?? 0;
  let shoulderDrop = cur.shoulderDrop ?? 0;
  let browTiltDeg = curPreset.browTiltDeg;
  let browLiftY = curPreset.browLiftY;
  let mouthCurve = curPreset.mouthCurve;
  let baseEyeOpen = curPreset.baseEyeOpen;

  if (activeIdx > 0) {
    const prev = sorted[activeIdx - 1];
    const prevPreset = EXPRESSION_PRESETS[prev.expression];
    const trans = Math.max(1, cur.transitionFrames ?? 14);
    const t = clamp01((frame - cur.frame) / trans);
    if (t < 1) {
      const p = EASE.standard(t);
      const prevPitch = prev.headPitchDeg ?? 0;
      const prevTurn = prev.headTurnDeg ?? 0;
      const prevDrop = prev.shoulderDrop ?? 0;
      headPitchDeg = prevPitch + (headPitchDeg - prevPitch) * p;
      headTurnDeg = prevTurn + (headTurnDeg - prevTurn) * p;
      shoulderDrop = prevDrop + (shoulderDrop - prevDrop) * p;
      browTiltDeg = prevPreset.browTiltDeg + (browTiltDeg - prevPreset.browTiltDeg) * p;
      browLiftY = prevPreset.browLiftY + (browLiftY - prevPreset.browLiftY) * p;
      mouthCurve = prevPreset.mouthCurve + (mouthCurve - prevPreset.mouthCurve) * p;
      baseEyeOpen = prevPreset.baseEyeOpen + (baseEyeOpen - prevPreset.baseEyeOpen) * p;
    }
  }

  // Asymmetric organic breath: faster inhale (0..0.4), slower exhale (0.4..1.0)
  const breathSec = frame / fps;
  const cyclePos = (breathSec * 0.28 + (hashSeed(seed, 'breath-ph') % 100) / 100) % 1;
  const breathShape =
    cyclePos < 0.4
      ? Math.sin((cyclePos / 0.4) * (Math.PI / 2))
      : Math.cos(((cyclePos - 0.4) / 0.6) * (Math.PI / 2));
  const subtleDrift = noise1(`${seed}:breath`, breathSec * 0.5) * 0.25;
  const breathY = -(breathShape * 3.0 + subtleDrift);
  const chestScaleY = 1 + breathShape * 0.022;

  const blink = evalBlinkFactor(frame, seed, blinkIntervalFrames);
  const eyeOpen = clamp01(baseEyeOpen * blink.factor);

  return {
    breathY,
    chestScaleY,
    eyeOpen,
    blinking: blink.blinking,
    headPitchDeg: headPitchDeg + breathShape * 0.8,
    headTurnDeg,
    shoulderDrop: shoulderDrop + (1 - breathShape) * 1.4,
    browTiltDeg,
    browLiftY,
    mouthCurve,
    expression: cur.expression,
  };
}

export interface WritingSpec {
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly lines?: number;
  readonly lineWidth?: number;
  readonly lineHeight?: number;
  readonly pauseFrames?: number;
}

export interface WritingState {
  readonly active: boolean;
  readonly penX: number;
  readonly penY: number;
  readonly penDown: boolean;
  readonly lineIndex: number;
  readonly lineProgress: number;
  readonly completedLines: number;
  readonly wristAngleDeg: number;
}

export function evalWritingMotion(frame: number, spec: WritingSpec): WritingState {
  assertFinite(frame, 'frame');
  if (!Number.isInteger(spec.fromFrame) || !Number.isInteger(spec.toFrame) || spec.toFrame <= spec.fromFrame) {
    throw new Error(`WritingSpec requires integer fromFrame < toFrame, got [${spec.fromFrame}, ${spec.toFrame}]`);
  }
  const lines = spec.lines ?? 4;
  const lineWidth = spec.lineWidth ?? 96;
  const lineHeight = spec.lineHeight ?? 20;
  const pauseFrames = spec.pauseFrames ?? 5;
  if (!Number.isInteger(lines) || lines < 1) throw new Error('WritingSpec.lines must be integer >= 1');
  if (lineWidth <= 0 || lineHeight <= 0 || pauseFrames < 0) throw new Error('WritingSpec geometry must be positive');

  if (frame < spec.fromFrame) {
    return {
      active: false,
      penX: 0,
      penY: 0,
      penDown: false,
      lineIndex: 0,
      lineProgress: 0,
      completedLines: 0,
      wristAngleDeg: -10,
    };
  }
  if (frame > spec.toFrame) {
    return {
      active: false,
      penX: lineWidth,
      penY: (lines - 1) * lineHeight,
      penDown: false,
      lineIndex: lines - 1,
      lineProgress: 1,
      completedLines: lines,
      wristAngleDeg: 0,
    };
  }

  const totalSpan = spec.toFrame - spec.fromFrame + 1;
  const perLine = totalSpan / lines;
  const elapsed = frame - spec.fromFrame;
  const lineIndex = Math.min(lines - 1, Math.floor(elapsed / perLine));
  const localInLine = elapsed - lineIndex * perLine;
  const effectivePause = Math.min(pauseFrames, Math.max(0, perLine * 0.25));
  const drawSpan = Math.max(1, perLine - effectivePause);
  const penDown = localInLine < drawSpan;
  const lineProgress = clamp01(localInLine / drawSpan);

  const penYBase = lineIndex * lineHeight;
  if (penDown) {
    const strokeJitter = Math.sin(lineProgress * Math.PI * 14) * 3.4 + noise1('write-nib', elapsed * 0.45) * 1.8;
    const penX = lineProgress * lineWidth;
    const penY = penYBase + strokeJitter;
    return {
      active: true,
      penX,
      penY,
      penDown: true,
      lineIndex,
      lineProgress,
      completedLines: lineIndex,
      wristAngleDeg: -8 + Math.sin(lineProgress * Math.PI * 10) * 5.5,
    };
  }

  const retP = effectivePause > 0 ? clamp01((localInLine - drawSpan) / effectivePause) : 1;
  const nextLine = Math.min(lines - 1, lineIndex + 1);
  const penX = lineWidth * (1 - EASE.standard(retP));
  const penY = penYBase + (nextLine * lineHeight - penYBase) * EASE.standard(retP) - Math.sin(retP * Math.PI) * 10;
  return {
    active: true,
    penX,
    penY,
    penDown: false,
    lineIndex,
    lineProgress: 1,
    completedLines: lineIndex + 1,
    wristAngleDeg: -14 * Math.sin(retP * Math.PI),
  };
}

export interface PageFlipSpec {
  readonly startFrame: number;
  readonly durationFrames?: number;
  readonly pageWidth?: number;
  readonly pageHeight?: number;
}

export interface PageFlipState {
  readonly phase: 'before' | 'turning' | 'after';
  readonly progress: number;
  readonly curlX: number;
  readonly liftY: number;
  readonly shadowOpacity: number;
  readonly handReach: number;
  readonly leafPath: string;
}

export function evalPageFlip(frame: number, spec: PageFlipSpec): PageFlipState {
  assertFinite(frame, 'frame');
  if (!Number.isInteger(spec.startFrame)) throw new Error('PageFlipSpec.startFrame must be an integer');
  const durationFrames = spec.durationFrames ?? 22;
  const pageWidth = spec.pageWidth ?? 140;
  const pageHeight = spec.pageHeight ?? 150;
  if (durationFrames < 6 || pageWidth <= 0 || pageHeight <= 0) {
    throw new Error('PageFlipSpec requires durationFrames >= 6 and positive page dimensions');
  }

  if (frame < spec.startFrame) {
    return {
      phase: 'before',
      progress: 0,
      curlX: pageWidth,
      liftY: 0,
      shadowOpacity: 0,
      handReach: 0,
      leafPath: `M 0 0 L ${pageWidth} 0 L ${pageWidth} ${pageHeight} L 0 ${pageHeight} Z`,
    };
  }
  const endFrame = spec.startFrame + durationFrames;
  if (frame >= endFrame) {
    return {
      phase: 'after',
      progress: 1,
      curlX: -pageWidth,
      liftY: 0,
      shadowOpacity: 0,
      handReach: 0,
      leafPath: `M 0 0 L ${-pageWidth} 0 L ${-pageWidth} ${pageHeight} L 0 ${pageHeight} Z`,
    };
  }

  const rawP = (frame - spec.startFrame) / durationFrames;
  const p = easeInOutCubic(rawP);
  const arch = Math.sin(p * Math.PI);
  const curlX = pageWidth * (1 - 2 * p);
  const liftY = arch * (pageHeight * 0.28);
  const ctrlX = curlX * 0.45 + Math.sign(curlX || -1) * arch * 18;
  const topY = -liftY;
  const botY = pageHeight - liftY * 0.72;
  const leafPath = [
    `M 0 0`,
    `Q ${ctrlX.toFixed(2)} ${(topY * 0.85).toFixed(2)} ${curlX.toFixed(2)} ${topY.toFixed(2)}`,
    `Q ${(curlX - arch * 14).toFixed(2)} ${(pageHeight * 0.5 - liftY * 0.88).toFixed(2)} ${curlX.toFixed(2)} ${botY.toFixed(2)}`,
    `Q ${ctrlX.toFixed(2)} ${(pageHeight + (botY - pageHeight) * 0.6).toFixed(2)} 0 ${pageHeight}`,
    `Z`,
  ].join(' ');

  return {
    phase: 'turning',
    progress: p,
    curlX,
    liftY,
    shadowOpacity: Number((arch * 0.42).toFixed(4)),
    handReach: Number(arch.toFixed(4)),
    leafPath,
  };
}
