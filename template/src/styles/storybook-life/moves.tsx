import React from 'react';
import {
  fbm1,
  seg,
  FONT_SANS,
  FONT_SERIF,
  SPRING,
  springTo,
  useFilm,
  type DramaPose,
  type ManifestBuilder,
  type PageFlipState,
  type WalkPose,
  type WritingState,
} from '../../core';
import {actionAt} from '../../core/narrative/action';
import {STORYBOOK_COLORS} from './palette';

export type StorybookSound = 'lamp_click' | 'page_flip' | 'phone_chime' | 'puddle_step' | 'pen_stroke';

export function emitStorybookEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: StorybookSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.58,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface WarmLampConeProps {
  readonly x?: number;
  readonly y?: number;
  readonly flicker?: boolean;
}

export const WarmLampCone: React.FC<WarmLampConeProps> = ({x = 215, y = 768, flicker = true}) => {
  const {frame} = useFilm();
  const uid = React.useId().replace(/:/g, '');
  const coneGradId = `sb-cone-grad-${uid}`;
  const bloomGradId = `sb-lamp-bloom-${uid}`;
  const pulse = flicker ? 0.94 + 0.06 * fbm1('sb-lamp-pulse', frame / 14, 2) : 1;
  return (
    <g transform={`translate(${x - 215}, ${y - 768})`}>
      <defs>
        <linearGradient id={coneGradId} x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={STORYBOOK_COLORS.bulbCore} stopOpacity={0.78 * pulse} />
          <stop offset="48%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity={0.38 * pulse} />
          <stop offset="100%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity="0" />
        </linearGradient>
        <radialGradient id={bloomGradId} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF6D6" stopOpacity={0.85 * pulse} />
          <stop offset="50%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity={0.34 * pulse} />
          <stop offset="100%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={322} cy={476} r={165} fill={`url(#${bloomGradId})`} />
      <polygon points="325,455 820,875 90,875" fill={`url(#${coneGradId})`} />
      <ellipse cx={220} cy={782} rx={60} ry={10} fill="#141822" opacity={0.42} />
      <rect x={170} y={765} width={100} height={22} rx={10} fill="#252E3D" stroke="#161C26" strokeWidth={2.5} />
      <rect x={182} y={768} width={76} height={6} rx={3} fill="#46556B" opacity={0.6} />
      <line x1={215} y1={768} x2={175} y2={605} stroke="#2C3748" strokeWidth={14} strokeLinecap="round" />
      <line x1={175} y1={605} x2={290} y2={445} stroke="#364357" strokeWidth={12} strokeLinecap="round" />
      <circle cx={175} cy={605} r={11} fill="#D89A4B" stroke="#1B2230" strokeWidth={2.5} />
      <path d="M265 420 L355 415 L385 470 L255 475 Z" fill="#2A3445" stroke="#171D28" strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M270 422 L350 417 L358 430 L266 435 Z" fill="#465770" opacity={0.6} />
      <ellipse cx={322} cy={472} rx={48} ry={12} fill={STORYBOOK_COLORS.bulbCore} opacity={0.94 * pulse} />
    </g>
  );
};

function legJoint(sx: number, sy: number, len: number, degFromDown: number): [number, number] {
  const rad = (degFromDown * Math.PI) / 180;
  return [sx + Math.sin(rad) * len, sy + Math.cos(rad) * len];
}

export interface StorybookFigureProps {
  readonly x?: number;
  readonly y?: number;
  readonly pose?: 'study' | 'walk' | 'resolve';
  readonly hoodieColor?: string;
  readonly umbrella?: boolean;
  readonly dramaPose?: DramaPose;
  readonly walkPose?: WalkPose;
  readonly writingState?: WritingState;
  readonly pageFlipState?: PageFlipState;
  /** Optional independent contact frame for the resolve gesture (30 fps film timebase). */
  readonly gestureContactFrame?: number;
  readonly notebookBounds?: {readonly x: number; readonly y: number; readonly width?: number; readonly height?: number};
}

export function evalNotebookPenWorld(
  nbX: number,
  nbY: number,
  writingState: WritingState,
  width = 250
): {readonly x: number; readonly y: number} {
  const halfW = width / 2;
  const maxLen = halfW - 36;
  const fillRatio = writingState.active ? writingState.lineProgress : 1;
  const lineIdx = Math.min(3, Math.max(0, writingState.lineIndex));
  const nibJitter = writingState.penDown ? Math.sin(writingState.lineProgress * Math.PI * 10) * 1.8 : 0;
  return {
    x: nbX + halfW + 16 + maxLen * fillRatio,
    y: nbY + 28 + lineIdx * 24 + nibJitter,
  };
}

export const StorybookFigure: React.FC<StorybookFigureProps> = ({
  x = 650,
  y = 415,
  pose = 'study',
  hoodieColor = STORYBOOK_COLORS.coatCamel,
  umbrella = false,
  dramaPose,
  walkPose,
  writingState,
  pageFlipState,
  gestureContactFrame,
  notebookBounds,
}) => {
  const {frame} = useFilm();
  const breathY = dramaPose ? dramaPose.breathY : Math.sin(frame * 0.08) * 3;
  const chestScaleY = dramaPose?.chestScaleY ?? 1;
  const shoulderDrop = dramaPose?.shoulderDrop ?? 0;
  const headPitch = dramaPose?.headPitchDeg ?? 0;
  const headTurn = dramaPose?.headTurnDeg ?? 0;
  const eyeOpen = dramaPose?.eyeOpen ?? 1;
  const browTilt = dramaPose?.browTiltDeg ?? -4;
  const browLiftY = dramaPose?.browLiftY ?? 0;
  const mouthCurve = dramaPose?.mouthCurve ?? 0;
  const resolveGesture = pose === 'resolve' && gestureContactFrame !== undefined
    ? actionAt(frame, gestureContactFrame, 'gesture', {
      drive: 9,
      prep: 18,
      settle: 22,
      lag: 4,
      anticipation: .13,
    })
    : undefined;

  if (pose === 'walk') {
    const idleStride = walkPose ? 0 : Math.sin(frame * 0.16) * 18;
    const facing = walkPose?.facing ?? 1;
    const hipBobY = walkPose ? walkPose.hipBobY : -Math.abs(Math.cos(frame * 0.16)) * 4;
    const leanDeg = (walkPose?.torsoLeanDeg ?? 6) * facing;
    const fThigh = walkPose ? walkPose.frontThighDeg : idleStride;
    const fKnee = walkPose ? walkPose.frontKneeDeg : 10 + Math.max(0, -Math.cos(frame * 0.16)) * 16;
    const bThigh = walkPose ? walkPose.backThighDeg : -idleStride;
    const bKnee = walkPose ? walkPose.backKneeDeg : 10 + Math.max(0, Math.cos(frame * 0.16)) * 16;
    const bArm = walkPose ? walkPose.backShoulderDeg : -idleStride * 0.65;
    const bElbow = walkPose ? walkPose.backElbowDeg : -14;

    const hipX = 112;
    const hipY = 305 + hipBobY;
    const [bKneeX, bKneeY] = legJoint(hipX - 10, hipY, 72, bThigh);
    const [bFootX, bFootY] = legJoint(bKneeX, bKneeY, 68, bThigh - bKnee);
    const [fKneeX, fKneeY] = legJoint(hipX + 10, hipY, 72, fThigh);
    const [fFootX, fFootY] = legJoint(fKneeX, fKneeY, 68, fThigh - fKnee);

    const [bElbowX, bElbowY] = legJoint(104, 200 + hipBobY + shoulderDrop, 54, bArm);
    const [bHandX, bHandY] = legJoint(bElbowX, bElbowY, 46, bArm + bElbow);
    const uHandX = 156;
    const uHandY = 182 + hipBobY + breathY * 0.6;

    const lookOffset = headTurn * 0.35;
    const umbTilt = facing * 7 + leanDeg * 0.5;
    const rainDropBounce = (frame % 9) / 9;
    const coatTone = hoodieColor;
    const coatShade = hoodieColor === STORYBOOK_COLORS.hoodieLight ? STORYBOOK_COLORS.hoodieShade : STORYBOOK_COLORS.coatCamelShade;

    return (
      <g transform={`translate(${x}, ${y})`}>
        <ellipse cx={112} cy={450} rx={58} ry={10} fill="#080D17" opacity={0.5} />
        <g transform={`translate(${hipX}, 0) scale(${facing}, 1) translate(${-hipX}, 0)`}>
          {/* Back leg with crisp denim rim contrast */}
          <line x1={hipX - 10} y1={hipY} x2={bKneeX} y2={bKneeY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={32} strokeLinecap="round" />
          <line x1={hipX - 10} y1={hipY} x2={bKneeX} y2={bKneeY} stroke={STORYBOOK_COLORS.denimDark} strokeWidth={27} strokeLinecap="round" />
          <line x1={bKneeX} y1={bKneeY} x2={bFootX} y2={bFootY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={28} strokeLinecap="round" />
          <line x1={bKneeX} y1={bKneeY} x2={bFootX} y2={bFootY} stroke={STORYBOOK_COLORS.denimDark} strokeWidth={23} strokeLinecap="round" />
          <ellipse cx={bFootX + 8} cy={bFootY + 4} rx={21} ry={10} fill="#2A3A52" stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.5} />
          <rect x={bFootX - 8} y={bFootY + 6} width={34} height={6} rx={2.5} fill="#EAE6D8" />

          {/* Back swinging arm */}
          <line x1={104} y1={200 + hipBobY + shoulderDrop} x2={bElbowX} y2={bElbowY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={28} strokeLinecap="round" />
          <line x1={104} y1={200 + hipBobY + shoulderDrop} x2={bElbowX} y2={bElbowY} stroke={coatShade} strokeWidth={23} strokeLinecap="round" />
          <line x1={bElbowX} y1={bElbowY} x2={bHandX} y2={bHandY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={25} strokeLinecap="round" />
          <line x1={bElbowX} y1={bElbowY} x2={bHandX} y2={bHandY} stroke={coatShade} strokeWidth={20} strokeLinecap="round" />
          <circle cx={bHandX} cy={bHandY} r={12} fill={STORYBOOK_COLORS.skinPeach} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.2} />

          {/* Front leg */}
          <line x1={hipX + 10} y1={hipY} x2={fKneeX} y2={fKneeY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={33} strokeLinecap="round" />
          <line x1={hipX + 10} y1={hipY} x2={fKneeX} y2={fKneeY} stroke={STORYBOOK_COLORS.denimLight} strokeWidth={28} strokeLinecap="round" />
          <line x1={fKneeX} y1={fKneeY} x2={fFootX} y2={fFootY} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={29} strokeLinecap="round" />
          <line x1={fKneeX} y1={fKneeY} x2={fFootX} y2={fFootY} stroke={STORYBOOK_COLORS.denimLight} strokeWidth={24} strokeLinecap="round" />
          <ellipse cx={fFootX + 9} cy={fFootY + 4} rx={22} ry={10} fill="#3A5070" stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.5} />
          <rect x={fFootX - 8} y={fFootY + 6} width={35} height={6} rx={2.5} fill="#FAF5EA" />

          <g transform={`translate(${hipX}, ${hipY}) rotate(${leanDeg * facing}) translate(${-hipX}, ${-hipY})`}>
            {/* Flowing coat tail, collar, scarf, and satchel strap */}
            <g transform={`translate(0, ${breathY + shoulderDrop}) scale(1, ${chestScaleY})`}>
              <path
                d="M 60 192 Q 86 150 142 152 Q 182 156 196 206 L 204 334 Q 130 342 52 332 Z"
                fill={coatTone}
                stroke={STORYBOOK_COLORS.inkOutline}
                strokeWidth={3}
                strokeLinejoin="round"
              />
              <path d="M 128 154 Q 178 158 196 206 L 204 334 Q 160 338 118 336 Z" fill={coatShade} />
              <path d="M 62 194 Q 72 260 60 326" fill="none" stroke="#ECC38D" strokeWidth={3} opacity={0.65} strokeLinecap="round" />
              {/* Diagonal leather satchel strap */}
              <path d="M 92 160 L 176 296 L 160 304 L 78 166 Z" fill="#4A3224" stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2} />
              {/* Knitted scarf & hanging tail */}
              <path
                d="M 76 156 Q 118 184 162 158 Q 146 138 96 140 Z"
                fill={STORYBOOK_COLORS.scarfTerracotta}
                stroke={STORYBOOK_COLORS.inkOutline}
                strokeWidth={2.5}
              />
              <path
                d="M 134 166 L 150 232 L 122 238 L 114 172 Z"
                fill={STORYBOOK_COLORS.scarfShade}
                stroke={STORYBOOK_COLORS.inkOutline}
                strokeWidth={2.4}
                strokeLinejoin="round"
              />
            </g>

            {/* Head + enveloping layered hair dome (completely covers crown) */}
            <g transform={`translate(116, ${144 + breathY}) rotate(${headPitch}) translate(-116, ${-(144 + breathY)})`}>
              <rect x={98} y={132 + breathY} width={34} height={28} rx={10} fill={STORYBOOK_COLORS.skinShadow} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.2} />
              {/* Back hair silhouette */}
              <path
                d={`M 48 ${108 + breathY} C 44 ${18 + breathY}, 184 ${14 + breathY}, 180 ${86 + breathY} C 180 ${122 + breathY}, 162 ${134 + breathY}, 148 ${128 + breathY} L 62 ${132 + breathY} C 52 ${128 + breathY}, 48 ${118 + breathY}, 48 ${108 + breathY} Z`}
                fill={STORYBOOK_COLORS.hairBrown}
                stroke={STORYBOOK_COLORS.inkOutline}
                strokeWidth={2.8}
              />
              {/* Face */}
              <ellipse cx={118} cy={96 + breathY} rx={54} ry={56} fill={STORYBOOK_COLORS.skinPeach} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.4} />
              <ellipse cx={64} cy={104 + breathY} rx={9} ry={12} fill={STORYBOOK_COLORS.skinShadow} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2} />
              {/* Front hair crown + parted bangs */}
              <path
                d={`M 54 ${96 + breathY} C 52 ${22 + breathY}, 178 ${18 + breathY}, 176 ${82 + breathY} C 162 ${62 + breathY}, 136 ${58 + breathY}, 114 ${74 + breathY} C 102 ${84 + breathY}, 94 ${112 + breathY}, 70 ${122 + breathY} C 58 ${124 + breathY}, 54 ${112 + breathY}, 54 ${96 + breathY} Z`}
                fill={STORYBOOK_COLORS.hairBrown}
                stroke={STORYBOOK_COLORS.inkOutline}
                strokeWidth={2.6}
              />
              <path
                d={`M 102 ${48 + breathY} Q 138 ${40 + breathY} 170 ${64 + breathY} Q 142 ${74 + breathY} 106 ${66 + breathY} Z`}
                fill={STORYBOOK_COLORS.hairBrown}
              />
              <path
                d={`M 74 ${50 + breathY} Q 112 ${26 + breathY} 152 ${42 + breathY}`}
                fill="none"
                stroke={STORYBOOK_COLORS.hairHighlight}
                strokeWidth={3.5}
                strokeLinecap="round"
                opacity={0.7}
              />

              <ellipse cx={142 + lookOffset} cy={112 + breathY} rx={10} ry={5.5} fill={STORYBOOK_COLORS.cheekBlush} opacity={0.62} />
              {eyeOpen < 0.28 ? (
                <>
                  <path d={`M ${118 + lookOffset} ${96 + breathY} Q ${126 + lookOffset} ${101 + breathY} ${134 + lookOffset} ${96 + breathY}`} fill="none" stroke="#231914" strokeWidth={3.5} strokeLinecap="round" />
                  <path d={`M ${146 + lookOffset} ${96 + breathY} Q ${153 + lookOffset} ${101 + breathY} ${160 + lookOffset} ${96 + breathY}`} fill="none" stroke="#231914" strokeWidth={3.5} strokeLinecap="round" />
                </>
              ) : (
                <>
                  <ellipse cx={126 + lookOffset} cy={96 + breathY} rx={5.2} ry={5.8 * eyeOpen} fill="#231914" />
                  <ellipse cx={152 + lookOffset} cy={96 + breathY} rx={5.2} ry={5.8 * eyeOpen} fill="#231914" />
                  <circle cx={128 + lookOffset} cy={94 + breathY} r={1.8} fill="#FFFFFF" />
                  <circle cx={154 + lookOffset} cy={94 + breathY} r={1.8} fill="#FFFFFF" />
                </>
              )}
              <line
                x1={115 + lookOffset}
                y1={82 + breathY + browLiftY}
                x2={135 + lookOffset}
                y2={82 + breathY + browLiftY + browTilt * 0.35}
                stroke="#231914"
                strokeWidth={3.8}
                strokeLinecap="round"
              />
              <line
                x1={143 + lookOffset}
                y1={82 + breathY + browLiftY + browTilt * 0.35}
                x2={162 + lookOffset}
                y2={82 + breathY + browLiftY}
                stroke="#231914"
                strokeWidth={3.8}
                strokeLinecap="round"
              />
              <path
                d={`M ${142 + lookOffset} ${104 + breathY} Q ${146 + lookOffset} ${108 + breathY} ${141 + lookOffset} ${111 + breathY}`}
                fill="none"
                stroke="#B87A5C"
                strokeWidth={2}
                strokeLinecap="round"
              />
              <path
                d={`M ${128 + lookOffset} ${122 + breathY} Q ${138 + lookOffset} ${122 + breathY + mouthCurve * 0.8} ${148 + lookOffset} ${121 + breathY}`}
                fill="none"
                stroke="#9E624A"
                strokeWidth={3}
                strokeLinecap="round"
              />
            </g>

            {/* Front arm holding umbrella */}
            <path
              d={`M 118 ${196 + breathY + shoulderDrop} L 136 ${236 + breathY} L ${uHandX} ${uHandY} L ${uHandX - 18} ${uHandY + 14} L 118 ${252 + breathY} L 96 ${212 + breathY} Z`}
              fill={coatTone}
              stroke={STORYBOOK_COLORS.inkOutline}
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <circle cx={uHandX} cy={uHandY} r={13} fill={STORYBOOK_COLORS.skinPeach} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.4} />

            {umbrella && (
              <g transform={`translate(${uHandX}, ${uHandY}) rotate(${umbTilt})`}>
                <line x1={0} y1={28} x2={0} y2={-210} stroke="#1B2330" strokeWidth={6} strokeLinecap="round" />
                <path d="M 0 28 C 0 44, -18 44, -18 28" fill="none" stroke="#6E4730" strokeWidth={6.5} strokeLinecap="round" />
                <path
                  d="M -166 -150 Q 0 -260 166 -150 Q 94 -168 0 -152 Q -94 -168 -166 -150 Z"
                  fill="#233C59"
                  stroke="#7FB0E0"
                  strokeWidth={2.8}
                  strokeLinejoin="round"
                />
                <path d="M -96 -160 Q 0 -248 96 -160" fill="none" stroke="#456E9C" strokeWidth={2.4} opacity={0.82} />
                <path d="M -38 -154 Q 0 -248 38 -154" fill="none" stroke="#5381B5" strokeWidth={2} opacity={0.72} />
                <path d="M -138 -158 Q -20 -238 112 -184" fill="none" stroke="#FCE1A6" strokeWidth={3} opacity={0.45} strokeLinecap="round" />
                <polygon points="-4,-204 4,-204 0,-226" fill="#2A3E57" stroke="#7FB0E0" strokeWidth={1.8} />
                {[-106, -34, 48, 118].map((rx, idx) => (
                  <circle
                    key={idx}
                    cx={rx + (idx % 2 === 0 ? -8 : 8) * rainDropBounce}
                    cy={-188 - Math.sin(rainDropBounce * Math.PI) * 14}
                    r={2.8}
                    fill="#CDE7FF"
                    opacity={1 - rainDropBounce}
                  />
                ))}
              </g>
            )}
          </g>
        </g>
      </g>
    );
  }

  // Desk study / resolve pose
  const isTurning = pageFlipState?.phase === 'turning' && pageFlipState.handReach > 0.05;
  const release = resolveGesture ? 1-seg(resolveGesture.dt,4,17) : 0;
  const gesturePose = (resolveGesture?.pose ?? 0)*release;
  const gestureFollow = (resolveGesture?.follow ?? 0)*release;
  const wristAngle = isTurning ? -12 : (writingState?.wristAngleDeg ?? -6) - gestureFollow * 9;
  const wristRad = (wristAngle * Math.PI) / 180;
  const nibOffsetX = -32 * Math.cos(wristRad) - 26 * Math.sin(wristRad);
  const nibOffsetY = -32 * Math.sin(wristRad) + 26 * Math.cos(wristRad);

  let rawHandX = -50;
  let rawHandY = 322 + Math.sin(frame * 0.18) * 2.5;
  if (isTurning && notebookBounds) {
    const nbHalfW = (notebookBounds.width ?? 250) / 2;
    const targetCornerX = notebookBounds.x + nbHalfW + pageFlipState.curlX * 0.72;
    const targetCornerY = notebookBounds.y + 18 - pageFlipState.liftY * 0.8;
    rawHandX = targetCornerX - x;
    rawHandY = targetCornerY - (y + breathY);
  } else if (isTurning) {
    rawHandX = -65 + (pageFlipState.curlX * 0.48 - 40);
    rawHandY = 315 - pageFlipState.liftY * 0.55;
  } else if (writingState?.active && notebookBounds) {
    const nibWorld = evalNotebookPenWorld(
      notebookBounds.x,
      notebookBounds.y,
      writingState,
      notebookBounds.width ?? 250
    );
    rawHandX = nibWorld.x - x - nibOffsetX;
    rawHandY = nibWorld.y - (y + breathY) - nibOffsetY - (writingState.penDown ? 0 : 12);
  } else if (writingState?.active) {
    rawHandX = -62 + writingState.penX * 0.88;
    rawHandY = 318 + writingState.penY * 0.45 - (writingState.penDown ? 0 : 12);
  }
  // The hand snaps on its own clock while the elbow and sleeve trail behind it.
  // This keeps the quiet study beat intact but gives B04 a readable, physical
  // "resolve" gesture instead of stretching the whole shot uniformly.
  // Keep the nib on the authored stroke; only a raised, unpinned hand can travel freely.
  if (!isTurning && !writingState?.active) {
    rawHandX += gesturePose * 22;
    rawHandY -= gesturePose * 46;
  }
  const elbowX = 12 + (rawHandX + 50) * 0.25 + gestureFollow * 15;
  const elbowY = 266 + (rawHandY - 322) * 0.3 - gestureFollow * 23;
  const faceLookX = headTurn * 0.42;

  return (
    <g transform={`translate(${x}, ${y + breathY})`}>
      {pose === 'study' && <rect x={152} y={168} width={118} height={195} rx={18} fill="#4D3526" stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={3} />}
      <g transform={`translate(0, ${shoulderDrop}) scale(1, ${chestScaleY})`}>
        <path
          d="M52 215 Q82 162 142 162 Q194 166 210 218 L222 365 L40 365 Z"
          fill={hoodieColor}
          stroke={STORYBOOK_COLORS.inkOutline}
          strokeWidth={3}
          strokeLinejoin="round"
        />
        <path d="M142 164 Q194 168 210 218 L222 365 L128 365 Z" fill={STORYBOOK_COLORS.coatCamelShade} />
        <path d="M74 176 Q116 206 164 178 Q144 152 104 152 Z" fill={STORYBOOK_COLORS.scarfTerracotta} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.4} />
      </g>

      <path
        d={`M 68 ${208 + shoulderDrop} L ${elbowX - 6} ${elbowY} L ${rawHandX} ${rawHandY - 12} L ${rawHandX + 12} ${rawHandY + 14} L ${elbowX + 26} ${elbowY + 22} L 94 ${238 + shoulderDrop} Z`}
        fill={hoodieColor}
        stroke={STORYBOOK_COLORS.inkOutline}
        strokeWidth={2.6}
        strokeLinejoin="round"
      />
      <circle cx={rawHandX} cy={rawHandY} r={16} fill={STORYBOOK_COLORS.skinPeach} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.4} />
      {!isTurning && (
        <g transform={`translate(${rawHandX}, ${rawHandY}) rotate(${wristAngle})`}>
          <line x1={2} y1={-12} x2={-32} y2={26} stroke="#232A38" strokeWidth={6} strokeLinecap="round" />
          <circle cx={-32} cy={26} r={2.5} fill="#5E7391" />
        </g>
      )}

      <rect x={92} y={148} width={36} height={32} rx={12} fill={STORYBOOK_COLORS.skinShadow} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.2} />
      <g transform={`translate(108, 152) rotate(${-headPitch}) translate(-108, -152)`}>
        <ellipse cx={106} cy={102} rx={60} ry={62} fill={STORYBOOK_COLORS.skinPeach} stroke={STORYBOOK_COLORS.inkOutline} strokeWidth={2.4} />
        <path
          d="M38 98 C34 10, 178 8, 178 96 C178 134, 156 154, 140 144 C138 92, 118 64, 62 76 C50 78, 42 88, 38 98 Z"
          fill={STORYBOOK_COLORS.hairBrown}
          stroke={STORYBOOK_COLORS.inkOutline}
          strokeWidth={2.6}
        />
        <path d="M52 54 Q98 34 146 50 Q114 72 60 76 Z" fill={STORYBOOK_COLORS.hairBrown} />
        <path d="M64 40 Q106 20 144 36" fill="none" stroke={STORYBOOK_COLORS.hairHighlight} strokeWidth={3.5} strokeLinecap="round" opacity={0.65} />
        <ellipse cx={72 + faceLookX} cy={120} rx={12} ry={6} fill={STORYBOOK_COLORS.cheekBlush} opacity={0.65} />

        {eyeOpen < 0.28 ? (
          <>
            <path d={`M ${63 + faceLookX} 104 Q ${72 + faceLookX} 110 ${81 + faceLookX} 104`} fill="none" stroke="#231914" strokeWidth={3.8} strokeLinecap="round" />
            <path d={`M ${99 + faceLookX} 104 Q ${108 + faceLookX} 110 ${117 + faceLookX} 104`} fill="none" stroke="#231914" strokeWidth={3.8} strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx={72 + faceLookX} cy={104} rx={5.6} ry={6.2 * eyeOpen} fill="#231914" />
            <ellipse cx={108 + faceLookX} cy={104} rx={5.6} ry={6.2 * eyeOpen} fill="#231914" />
            <circle cx={74 + faceLookX} cy={102} r={2} fill="#FFFFFF" />
            <circle cx={110 + faceLookX} cy={102} r={2} fill="#FFFFFF" />
          </>
        )}

        <line
          x1={58 + faceLookX}
          y1={89 + browLiftY - browTilt * 0.3}
          x2={82 + faceLookX}
          y2={89 + browLiftY + browTilt * 0.3}
          stroke="#231914"
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <line
          x1={96 + faceLookX}
          y1={89 + browLiftY + browTilt * 0.3}
          x2={120 + faceLookX}
          y2={89 + browLiftY - browTilt * 0.3}
          stroke="#231914"
          strokeWidth={4.2}
          strokeLinecap="round"
        />
        <path
          d={`M ${82 + faceLookX} 131 Q ${93 + faceLookX} ${131 + mouthCurve} ${105 + faceLookX} 130`}
          fill="none"
          stroke="#9E624A"
          strokeWidth={3.2}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
};

export interface StorybookNotebookPropProps {
  readonly x: number;
  readonly y: number;
  readonly writingState?: WritingState;
  readonly pageFlipState?: PageFlipState;
  readonly turnedLines?: number;
  readonly width?: number;
  readonly height?: number;
}

export const StorybookNotebookProp: React.FC<StorybookNotebookPropProps> = ({
  x,
  y,
  writingState,
  pageFlipState,
  turnedLines = 4,
  width = 250,
  height = 132,
}) => {
  const halfW = width / 2;
  const pageLines = [0, 1, 2, 3];
  const completed = writingState?.completedLines ?? 0;
  const activeIdx = writingState?.lineIndex ?? 0;
  const activeProg = writingState?.lineProgress ?? 0;
  const isTurning = pageFlipState?.phase === 'turning';
  const isAfter = pageFlipState?.phase === 'after';
  const maxLen = halfW - 36;
  const pageW = halfW - 10;

  return (
    <g transform={`translate(${x}, ${y})`}>
      <polygon points={`-10,${height + 8} ${width + 12},${height + 8} ${width + 4},10 -2,10`} fill="#192130" opacity={0.42} />
      <rect x={0} y={0} width={width} height={height} rx={6} fill="#5C4433" stroke="#2C1E14" strokeWidth={2.5} />
      <rect x={8} y={6} width={pageW} height={height - 12} rx={3} fill={STORYBOOK_COLORS.paperCream} />
      <rect x={halfW + 2} y={6} width={pageW} height={height - 12} rx={3} fill="#FFFBF2" />
      <line x1={halfW} y1={4} x2={halfW} y2={height - 4} stroke="#B89B78" strokeWidth={3} />
      <path d={`M ${halfW - 10} ${height - 4} L ${halfW - 10} ${height + 16} L ${halfW - 3} ${height + 10} L ${halfW + 4} ${height + 16} L ${halfW + 4} ${height - 4} Z`} fill="#B93B32" />

      {pageLines.map((i) => {
        const hasTurnedInk = isAfter && i < turnedLines;
        return (
          <line
            key={`l-${i}`}
            x1={22}
            y1={28 + i * 24}
            x2={hasTurnedInk ? 22 + maxLen : halfW - 22}
            y2={28 + i * 24}
            stroke={hasTurnedInk ? '#3A4C66' : '#C9B79F'}
            strokeWidth={hasTurnedInk ? 3.2 : 2.5}
            strokeLinecap="round"
          />
        );
      })}

      {pageLines.map((i) => {
        const yLine = 28 + i * 24;
        const fillRatio = isTurning
          ? 0
          : i < completed
            ? 1
            : i === activeIdx && writingState?.active
              ? activeProg
              : 0;
        return (
          <g key={`r-${i}`}>
            <line x1={halfW + 16} y1={yLine} x2={halfW + 16 + maxLen} y2={yLine} stroke="#EFE2CC" strokeWidth={2} />
            {fillRatio > 0.02 && (
              <line
                x1={halfW + 16}
                y1={yLine}
                x2={halfW + 16 + maxLen * fillRatio}
                y2={yLine}
                stroke="#3A4C66"
                strokeWidth={3.2}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {isTurning && pageFlipState && (
        <g transform={`translate(${halfW}, 6)`}>
          {pageFlipState.shadowOpacity > 0.01 && (
            <rect
              x={Math.min(0, pageFlipState.curlX)}
              y={0}
              width={Math.abs(pageFlipState.curlX) + 18}
              height={height - 12}
              fill="#1E140B"
              opacity={pageFlipState.shadowOpacity * 0.45}
            />
          )}
          <path
            d={`M 0 0 Q ${(pageFlipState.curlX * 0.4).toFixed(1)} ${(-pageFlipState.liftY * 1.15).toFixed(1)} ${pageFlipState.curlX.toFixed(1)} ${(-pageFlipState.liftY * 0.92).toFixed(1)} Q ${(pageFlipState.curlX - Math.sin(pageFlipState.progress * Math.PI) * 32).toFixed(1)} ${(height * 0.48 - pageFlipState.liftY).toFixed(1)} ${pageFlipState.curlX.toFixed(1)} ${(height - 12 - pageFlipState.liftY * 0.65).toFixed(1)} Q ${(pageFlipState.curlX * 0.4).toFixed(1)} ${(height - 12 - pageFlipState.liftY * 0.4).toFixed(1)} 0 ${height - 12} Z`}
            fill="#FFFDF8"
            stroke="#9C7E5A"
            strokeWidth={3}
          />
          {Math.abs(pageFlipState.curlX) > 10 &&
            pageLines.map((i) => {
              if (i >= turnedLines) return null;
              const ratio = pageFlipState.curlX / pageW;
              const x0 = 14 * ratio;
              const x1 = (14 + maxLen) * ratio;
              const yBase = 22 + i * 24 - pageFlipState.liftY * (0.45 + 0.1 * i);
              return (
                <line
                  key={`turn-${i}`}
                  x1={x0}
                  y1={yBase}
                  x2={x1}
                  y2={yBase - pageFlipState.liftY * 0.25}
                  stroke={pageFlipState.curlX > 0 ? '#3A4C66' : '#A9B6C9'}
                  strokeWidth={2.8}
                  strokeLinecap="round"
                  opacity={pageFlipState.curlX > 0 ? 0.88 : 0.42}
                />
              );
            })}
          <line
            x1={pageFlipState.curlX * 0.45}
            y1={-pageFlipState.liftY * 0.35}
            x2={pageFlipState.curlX * 0.85}
            y2={-pageFlipState.liftY * 0.72}
            stroke="#D9C3A3"
            strokeWidth={2.2}
          />
        </g>
      )}
    </g>
  );
};

export interface ArtifactFanStackProps {
  readonly cards: ReadonlyArray<{title: string; subtitle: string; x: number; y: number; angle: number; enterFrame: number}>;
}

export const ArtifactFanStack: React.FC<ArtifactFanStackProps> = ({cards}) => {
  const {frame} = useFilm();
  return (
    <g>
      {cards.map((c, idx) => {
        if (frame < c.enterFrame) return null;
        const pop = springTo(frame, c.enterFrame, 0, 1, SPRING.snappy);
        return (
          <g
            key={idx}
            transform={`translate(${c.x}, ${c.y + (1 - pop) * 42}) rotate(${c.angle}) scale(${0.9 + 0.1 * pop})`}
          >
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill="#08101C" opacity={0.44} transform="translate(12, 18)" />
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill={STORYBOOK_COLORS.paperCream} stroke={STORYBOOK_COLORS.certRed} strokeWidth={5} />
            <rect x={-174} y={-99} width={348} height={198} rx={5} fill="none" stroke="#D9A34E" strokeWidth={2.2} />
            <foreignObject x={-174} y={-76} width={348} height={60} overflow="visible">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  color: STORYBOOK_COLORS.certRed,
                  fontSize: 42,
                  fontWeight: 800,
                  fontFamily: FONT_SERIF,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {c.title}
              </div>
            </foreignObject>
            <foreignObject x={-174} y={-14} width={348} height={56} overflow="visible">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  color: '#342820',
                  fontSize: 40,
                  fontWeight: 600,
                  fontFamily: FONT_SERIF,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {c.subtitle}
              </div>
            </foreignObject>
            <polygon points="118,74 134,74 140,108 126,98 112,108" fill="#B93B32" />
            <circle cx={126} cy={62} r={22} fill="#E3563E" opacity={0.9} />
            <circle cx={126} cy={62} r={14} fill={STORYBOOK_COLORS.medalGold} />
          </g>
        );
      })}
    </g>
  );
};

export interface PhoneChatPropProps {
  readonly x: number;
  readonly y: number;
  readonly angle?: number;
  readonly enterFrame?: number;
  readonly messages: ReadonlyArray<{text: string; outgoing?: boolean; atFrame?: number}>;
}

export const PhoneChatProp: React.FC<PhoneChatPropProps> = ({
  x,
  y,
  angle = 8,
  enterFrame = 1,
  messages,
}) => {
  const {frame} = useFilm();
  if (frame < enterFrame) return null;
  const pop = springTo(frame, enterFrame, 0, 1, SPRING.gentle);
  return (
    <g transform={`translate(${x}, ${y + (1 - pop) * 36}) rotate(${angle})`}>
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill="#080C12" opacity={0.48} transform="translate(14, 18)" />
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill={STORYBOOK_COLORS.phoneBezel} stroke="#505868" strokeWidth={3} />
      <rect x={-128} y={-170} width={256} height={340} rx={16} fill={STORYBOOK_COLORS.phoneScreen} />
      <rect x={-38} y={-183} width={76} height={8} rx={4} fill="#14171D" />
      {messages.slice(0, 3).map((m, idx) => {
        const showAt = m.atFrame ?? enterFrame;
        if (frame < showAt) return null;
        const msgPop = springTo(frame, showAt, 0, 1, SPRING.snappy);
        const by = -142 + idx * 96;
        const bx = m.outgoing ? -102 : -118;
        return (
          <g key={idx} opacity={msgPop} transform={`translate(0, ${(1 - msgPop) * 10})`}>
            <rect
              x={bx}
              y={by}
              width={220}
              height={76}
              rx={14}
              fill={m.outgoing ? STORYBOOK_COLORS.bubbleWarm : '#FFFFFF'}
              stroke="#C9B79B"
              strokeWidth={1.8}
            />
            <foreignObject x={bx} y={by} width={220} height={76} overflow="visible">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  color: m.outgoing ? '#241910' : '#362C24',
                  fontSize: 40,
                  fontFamily: FONT_SANS,
                  fontWeight: m.outgoing ? 700 : 600,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {m.text}
              </div>
            </foreignObject>
          </g>
        );
      })}
    </g>
  );
};

export interface SpeechBubbleCrowdProps {
  readonly bubbles: ReadonlyArray<{text: string; x: number; y: number; enterFrame: number}>;
}

const PASSERSBY = [
  {x: 195, y: 785, scale: 0.92, coat: '#182438', coatShade: '#101826', umb: '#243C5A', facing: 1, scarf: '#9B483E', opacity: 0.88},
  {x: 445, y: 778, scale: 0.86, coat: '#202D42', coatShade: '#151E2E', umb: null, facing: 1, scarf: '#58708C', opacity: 0.78},
  {x: 1275, y: 780, scale: 0.88, coat: '#1B283E', coatShade: '#121B2B', umb: '#2E3B52', facing: -1, scarf: '#8B6248', opacity: 0.82},
  {x: 1470, y: 788, scale: 0.94, coat: '#162033', coatShade: '#0E1522', umb: null, facing: -1, scarf: '#A65446', opacity: 0.88},
] as const;

export const SpeechBubbleCrowd: React.FC<SpeechBubbleCrowdProps> = ({bubbles}) => {
  const {frame} = useFilm();
  return (
    <g>
      {PASSERSBY.map((p, idx) => {
        const sway = Math.sin(frame * 0.09 + idx * 1.4) * 3;
        return (
          <g
            key={idx}
            transform={`translate(${p.x}, ${p.y}) scale(${p.scale * p.facing}, ${p.scale})`}
            opacity={p.opacity}
          >
            <ellipse cx={0} cy={46} rx={48} ry={8} fill="#080D16" opacity={0.45} />
            <line x1={-12} y1={-40} x2={-18} y2={42} stroke={p.coatShade} strokeWidth={18} strokeLinecap="round" />
            <line x1={12} y1={-40} x2={18} y2={42} stroke={p.coat} strokeWidth={18} strokeLinecap="round" />
            <path d="M-46 -138 Q0 -158 46 -138 L58 -12 Q0 -4 -56 -12 Z" fill={p.coat} stroke="#0B111C" strokeWidth={2.5} />
            <path d="M4 -146 Q32 -140 46 -138 L58 -12 L8 -8 Z" fill={p.coatShade} />
            <path d="M-24 -146 Q0 -132 26 -144 L18 -116 L-18 -120 Z" fill={p.scarf} />
            <circle cx={2} cy={-186 + sway * 0.3} r={32} fill={p.coat} stroke="#0B111C" strokeWidth={2.5} />
            <path d="M-30 -186 C-30 -222, 34 -222, 34 -188 C24 -198, -14 -198, -30 -186 Z" fill="#101724" />
            {p.umb && (
              <g transform={`translate(28, -162) rotate(${8 + sway * 0.4})`}>
                <line x1={0} y1={42} x2={0} y2={-135} stroke="#1B2330" strokeWidth={4.5} strokeLinecap="round" />
                <path d="M-118 -96 Q0 -175 118 -96 Q64 -108 0 -98 Q-64 -108 -118 -96 Z" fill={p.umb} stroke="#5F86B0" strokeWidth={2} />
                <circle cx={0} cy={38} r={9} fill={p.coat} stroke="#0B111C" strokeWidth={2} />
              </g>
            )}
          </g>
        );
      })}
      {bubbles.map((b, idx) => {
        if (frame < b.enterFrame) return null;
        const pop = springTo(frame, b.enterFrame, 0, 1, SPRING.snappy);
        const pointRight = b.x < 960;
        const tailPts = pointRight ? '85,38 118,38 124,62' : '-118,38 -85,38 -124,62';
        return (
          <g key={idx} transform={`translate(${b.x}, ${b.y + (1 - pop) * 16}) scale(${0.88 + 0.12 * pop})`}>
            <rect x={-148} y={-42} width={304} height={84} rx={16} fill="#09101C" opacity={0.34} transform="translate(6, 9)" />
            <rect x={-152} y={-42} width={304} height={84} rx={16} fill={STORYBOOK_COLORS.paperCream} stroke={STORYBOOK_COLORS.paperBorder} strokeWidth={3} />
            <rect x={-144} y={-34} width={288} height={68} rx={11} fill="none" stroke="#DECBAE" strokeWidth={1.6} />
            <rect x={-142} y={-24} width={7} height={48} rx={3.5} fill={idx % 2 === 0 ? '#C75843' : '#537BA6'} />
            <polygon points={tailPts} fill={STORYBOOK_COLORS.paperCream} stroke={STORYBOOK_COLORS.paperBorder} strokeWidth={2.5} strokeLinejoin="round" />
            <foreignObject x={-136} y={-42} width={276} height={84} overflow="visible">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  color: '#251D18',
                  fontSize: 38,
                  fontWeight: 700,
                  fontFamily: FONT_SANS,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {b.text}
              </div>
            </foreignObject>
          </g>
        );
      })}
    </g>
  );
};

export const FlipCalendarProp: React.FC<{
  readonly x: number;
  readonly y: number;
  readonly tag: string;
  readonly value: string;
}> = ({x, y, tag, value}) => (
  <g transform={`translate(${x}, ${y})`}>
    <polygon points="4,132 184,132 162,10 26,10" fill="#2F3847" />
    <rect x={10} y={4} width={168} height={118} rx={8} fill={STORYBOOK_COLORS.paperCream} stroke="#8B6E4E" strokeWidth={2.2} />
    <rect x={10} y={4} width={168} height={48} rx={8} fill={STORYBOOK_COLORS.certRed} />
    {[34, 72, 116, 154].map((rx) => (
      <circle key={rx} cx={rx} cy={10} r={4.5} fill="#E4BA68" stroke="#2D231A" strokeWidth={1.8} />
    ))}
    <foreignObject x={10} y={4} width={168} height={48} overflow="visible">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          color: '#FFF7EE',
          fontSize: 40,
          fontWeight: 700,
          fontFamily: FONT_SANS,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {tag}
      </div>
    </foreignObject>
    <foreignObject x={10} y={52} width={168} height={70} overflow="visible">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: '100%',
          color: '#2A231E',
          fontSize: 44,
          fontWeight: 800,
          fontFamily: FONT_SANS,
          lineHeight: 1,
          whiteSpace: 'nowrap',
        }}
      >
        {value}
      </div>
    </foreignObject>
  </g>
);
