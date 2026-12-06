import React from 'react';
import {
  fbm1,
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
  const pulse = flicker ? 0.94 + 0.06 * fbm1('sb-lamp-pulse', frame / 14, 2) : 1;
  return (
    <g transform={`translate(${x - 215}, ${y - 768})`}>
      <defs>
        <linearGradient id="sb-cone-grad" x1="0.2" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor={STORYBOOK_COLORS.bulbCore} stopOpacity={0.74 * pulse} />
          <stop offset="48%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity={0.34 * pulse} />
          <stop offset="100%" stopColor={STORYBOOK_COLORS.lampGold} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="325,455 780,865 110,865" fill="url(#sb-cone-grad)" />
      <rect x={170} y={765} width={100} height={22} rx={10} fill="#252E3D" />
      <line x1={215} y1={768} x2={175} y2={605} stroke="#2C3748" strokeWidth={14} strokeLinecap="round" />
      <line x1={175} y1={605} x2={290} y2={445} stroke="#364357" strokeWidth={12} strokeLinecap="round" />
      <circle cx={175} cy={605} r={10} fill="#46556B" />
      <path d="M265 420 L355 415 L385 470 L255 475 Z" fill="#2A3445" />
      <ellipse cx={322} cy={472} rx={48} ry={12} fill={STORYBOOK_COLORS.bulbCore} opacity={0.92 * pulse} />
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
  hoodieColor = STORYBOOK_COLORS.hoodieLight,
  umbrella = false,
  dramaPose,
  walkPose,
  writingState,
  pageFlipState,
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

    const [bElbowX, bElbowY] = legJoint(108, 200 + hipBobY + shoulderDrop, 56, bArm);
    const [bHandX, bHandY] = legJoint(bElbowX, bElbowY, 48, bArm + bElbow);
    const uHandX = 152;
    const uHandY = 175 + hipBobY + breathY * 0.6;

    const lookOffset = headTurn * 0.35;
    const umbTilt = facing * 7 + leanDeg * 0.5;
    const rainDropBounce = (frame % 9) / 9;

    return (
      <g transform={`translate(${x}, ${y})`}>
        <g transform={`translate(${hipX}, 0) scale(${facing}, 1) translate(${-hipX}, 0)`}>
          <line x1={hipX - 10} y1={hipY} x2={bKneeX} y2={bKneeY} stroke="#1B2436" strokeWidth={28} strokeLinecap="round" />
          <line x1={bKneeX} y1={bKneeY} x2={bFootX} y2={bFootY} stroke="#1B2436" strokeWidth={24} strokeLinecap="round" />
          <ellipse cx={bFootX + 8} cy={bFootY + 4} rx={19} ry={9} fill="#2A364B" />
          <rect x={bFootX - 8} y={bFootY + 5} width={33} height={5} rx={2} fill="#E6ECF5" />

          <line x1={108} y1={200 + hipBobY + shoulderDrop} x2={bElbowX} y2={bElbowY} stroke={STORYBOOK_COLORS.hoodieShade} strokeWidth={24} strokeLinecap="round" />
          <line x1={bElbowX} y1={bElbowY} x2={bHandX} y2={bHandY} stroke={STORYBOOK_COLORS.hoodieShade} strokeWidth={21} strokeLinecap="round" />
          <circle cx={bHandX} cy={bHandY} r={12} fill={STORYBOOK_COLORS.skinPeach} />

          <line x1={hipX + 10} y1={hipY} x2={fKneeX} y2={fKneeY} stroke="#232E44" strokeWidth={29} strokeLinecap="round" />
          <line x1={fKneeX} y1={fKneeY} x2={fFootX} y2={fFootY} stroke="#232E44" strokeWidth={25} strokeLinecap="round" />
          <ellipse cx={fFootX + 9} cy={fFootY + 4} rx={20} ry={9} fill="#36455E" />
          <rect x={fFootX - 8} y={fFootY + 5} width={34} height={5} rx={2} fill="#F2F6FC" />

          <g transform={`translate(${hipX}, ${hipY}) rotate(${leanDeg * facing}) translate(${-hipX}, ${-hipY})`}>
            <g transform={`translate(0, ${breathY + shoulderDrop}) scale(1, ${chestScaleY})`}>
              <path d="M 64 195 Q 92 152 140 154 Q 178 158 188 206 L 194 318 L 58 318 Z" fill={hoodieColor} />
              <path d="M 122 156 Q 174 162 188 206 L 194 318 L 116 318 Z" fill={STORYBOOK_COLORS.hoodieShade} />
              <path d="M 80 166 Q 116 190 156 168 Q 138 144 100 146 Z" fill="#525761" />
            </g>

            <g transform={`translate(116, ${144 + breathY}) rotate(${headPitch}) translate(-116, ${-(144 + breathY)})`}>
              <rect x={98} y={134 + breathY} width={32} height={28} rx={10} fill="#EAC0A0" />
              <ellipse cx={116} cy={94 + breathY} rx={58} ry={60} fill={STORYBOOK_COLORS.skinPeach} />
              <path
                d={`M 56 ${92 + breathY} C 56 ${14 + breathY}, 176 ${14 + breathY}, 172 ${74 + breathY} C 154 ${58 + breathY}, 126 ${60 + breathY}, 102 ${78 + breathY} C 92 ${114 + breathY}, 78 ${132 + breathY}, 62 ${124 + breathY} Z`}
                fill={STORYBOOK_COLORS.hairBrown}
              />
              <path
                d={`M 96 ${56 + breathY} Q 134 ${46 + breathY} 166 ${66 + breathY} Q 138 ${74 + breathY} 102 ${70 + breathY} Z`}
                fill={STORYBOOK_COLORS.hairBrown}
              />
              <ellipse cx={142 + lookOffset} cy={112 + breathY} rx={10} ry={5} fill={STORYBOOK_COLORS.cheekBlush} opacity={0.6} />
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
                strokeWidth={4}
                strokeLinecap="round"
              />
              <line
                x1={143 + lookOffset}
                y1={82 + breathY + browLiftY + browTilt * 0.35}
                x2={162 + lookOffset}
                y2={82 + breathY + browLiftY}
                stroke="#231914"
                strokeWidth={4}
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

            <path
              d={`M 122 ${198 + breathY + shoulderDrop} L 136 ${240 + breathY} L ${uHandX} ${uHandY} L ${uHandX - 18} ${uHandY + 14} L 118 ${252 + breathY} L 98 ${212 + breathY} Z`}
              fill={hoodieColor}
            />
            <circle cx={uHandX} cy={uHandY} r={13} fill={STORYBOOK_COLORS.skinPeach} />

            {umbrella && (
              <g transform={`translate(${uHandX}, ${uHandY}) rotate(${umbTilt})`}>
                <line x1={0} y1={28} x2={0} y2={-196} stroke="#1B2330" strokeWidth={6} strokeLinecap="round" />
                <path d="M 0 28 C 0 42, -16 42, -16 28" fill="none" stroke="#4D3629" strokeWidth={6} strokeLinecap="round" />
                <path d="M -154 -152 Q 0 -248 154 -152 Q 86 -166 0 -154 Q -86 -166 -154 -152 Z" fill="#1F344D" stroke="#6B98C9" strokeWidth={2.5} />
                <path d="M -88 -160 Q 0 -238 88 -160" fill="none" stroke="#36577D" strokeWidth={2} opacity={0.75} />
                {[-96, -24, 54, 112].map((rx, idx) => (
                  <circle
                    key={idx}
                    cx={rx + (idx % 2 === 0 ? -8 : 8) * rainDropBounce}
                    cy={-186 - Math.sin(rainDropBounce * Math.PI) * 14}
                    r={2.5}
                    fill="#BBE0FF"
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
  const wristAngle = isTurning ? -12 : writingState?.wristAngleDeg ?? -6;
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
  const elbowX = 12 + (rawHandX + 50) * 0.25;
  const elbowY = 266 + (rawHandY - 322) * 0.3;
  const faceLookX = headTurn * 0.42;

  return (
    <g transform={`translate(${x}, ${y + breathY})`}>
      {pose === 'study' && <rect x={152} y={168} width={118} height={195} rx={18} fill="#4D3526" />}
      <g transform={`translate(0, ${shoulderDrop}) scale(1, ${chestScaleY})`}>
        <path d="M52 215 Q82 162 142 162 Q194 166 210 218 L222 365 L40 365 Z" fill={hoodieColor} />
        <path d="M142 164 Q194 168 210 218 L222 365 L128 365 Z" fill={STORYBOOK_COLORS.hoodieShade} />
        <path d="M74 176 Q116 206 164 178 Q144 152 104 152 Z" fill="#525761" />
      </g>

      <path
        d={`M 68 ${208 + shoulderDrop} L ${elbowX - 6} ${elbowY} L ${rawHandX} ${rawHandY - 12} L ${rawHandX + 12} ${rawHandY + 14} L ${elbowX + 26} ${elbowY + 22} L 94 ${238 + shoulderDrop} Z`}
        fill={hoodieColor}
      />
      <circle cx={rawHandX} cy={rawHandY} r={16} fill={STORYBOOK_COLORS.skinPeach} />
      {!isTurning && (
        <g transform={`translate(${rawHandX}, ${rawHandY}) rotate(${wristAngle})`}>
          <line x1={2} y1={-12} x2={-32} y2={26} stroke="#232A38" strokeWidth={6} strokeLinecap="round" />
          <circle cx={-32} cy={26} r={2.5} fill="#5E7391" />
        </g>
      )}

      <rect x={92} y={148} width={36} height={32} rx={12} fill="#EAC0A0" />
      <g transform={`translate(108, 152) rotate(${-headPitch}) translate(-108, -152)`}>
        <ellipse cx={106} cy={102} rx={64} ry={66} fill={STORYBOOK_COLORS.skinPeach} />
        <path
          d="M40 96 C38 12, 174 10, 174 96 C174 134, 154 154, 140 144 C138 92, 118 66, 62 76 C52 78, 44 86, 40 96 Z"
          fill={STORYBOOK_COLORS.hairBrown}
        />
        <path d="M52 56 Q96 36 142 52 Q112 72 60 76 Z" fill={STORYBOOK_COLORS.hairBrown} />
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
          strokeWidth={4.4}
          strokeLinecap="round"
        />
        <line
          x1={96 + faceLookX}
          y1={89 + browLiftY + browTilt * 0.3}
          x2={120 + faceLookX}
          y2={89 + browLiftY - browTilt * 0.3}
          stroke="#231914"
          strokeWidth={4.4}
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
      <polygon points={`-10,${height + 8} ${width + 12},${height + 8} ${width + 4},10 -2,10`} fill="#192130" opacity={0.38} />
      <rect x={0} y={0} width={width} height={height} rx={6} fill="#5C4433" />
      <rect x={8} y={6} width={pageW} height={height - 12} rx={3} fill={STORYBOOK_COLORS.paperCream} />
      <rect x={halfW + 2} y={6} width={pageW} height={height - 12} rx={3} fill="#FFFBF2" />
      <line x1={halfW} y1={4} x2={halfW} y2={height - 4} stroke="#B89B78" strokeWidth={3} />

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
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill="#08101C" opacity={0.42} transform="translate(12, 18)" />
            <rect x={-190} y={-115} width={380} height={230} rx={10} fill={STORYBOOK_COLORS.paperCream} stroke={STORYBOOK_COLORS.certRed} strokeWidth={5} />
            <rect x={-174} y={-99} width={348} height={198} rx={5} fill="none" stroke="#D9A34E" strokeWidth={2} />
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
            <circle cx={126} cy={62} r={22} fill="#E3563E" opacity={0.85} />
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
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill="#080C12" opacity={0.45} transform="translate(14, 18)" />
      <rect x={-145} y={-195} width={290} height={390} rx={28} fill={STORYBOOK_COLORS.phoneBezel} stroke="#454C59" strokeWidth={3} />
      <rect x={-128} y={-170} width={256} height={340} rx={16} fill={STORYBOOK_COLORS.phoneScreen} />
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

export const SpeechBubbleCrowd: React.FC<SpeechBubbleCrowdProps> = ({bubbles}) => {
  const {frame} = useFilm();
  return (
    <g>
      {[280, 520, 1340, 1580].map((cx, idx) => (
        <g key={idx} transform={`translate(${cx}, 690)`} opacity={0.86}>
          <ellipse cx={0} cy={-165} rx={36} ry={40} fill="#0D1420" />
          <path d="M-64 -115 Q0 -132 64 -115 L78 140 L-78 140 Z" fill="#0D1420" />
        </g>
      ))}
      {bubbles.map((b, idx) => {
        if (frame < b.enterFrame) return null;
        const pop = springTo(frame, b.enterFrame, 0, 1, SPRING.snappy);
        return (
          <g key={idx} transform={`translate(${b.x}, ${b.y + (1 - pop) * 16}) scale(${0.88 + 0.12 * pop})`}>
            <rect x={-150} y={-40} width={300} height={80} rx={20} fill="#F9F6EE" />
            <polygon points="-14,40 12,40 -8,58" fill="#F9F6EE" />
            <foreignObject x={-150} y={-40} width={300} height={80} overflow="visible">
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '100%',
                  height: '100%',
                  color: '#1E2430',
                  fontSize: 40,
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
    <rect x={10} y={4} width={168} height={118} rx={8} fill={STORYBOOK_COLORS.paperCream} />
    <rect x={10} y={4} width={168} height={48} rx={8} fill={STORYBOOK_COLORS.certRed} />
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
