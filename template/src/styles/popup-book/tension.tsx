import React from 'react';
import {
  clamp01,
  DiegeticCalligraphyOverlay,
  EcuInsertFrame,
  ImpactNotanFrame,
  MatchCutIris,
  type CameraState,
  type DiegeticCalligraphyOverlayProps,
  type ImpactNotanFrameProps,
  type MatchCutIrisProps,
} from '../../core';
import type {ActMoodSpec} from '../../core/narrative';

export type PopUpImpactFrameProps = Omit<ImpactNotanFrameProps, 'variant'>;

export const PopUpImpactFrame: React.FC<PopUpImpactFrameProps> = ({
  polarity,
  lightBg = '#F7EFE0',
  darkBg = '#140D09',
  accentLight = '#C83226',
  accentDark = '#FF5844',
  slashAngleDeg,
  children,
}) => (
  <ImpactNotanFrame
    polarity={polarity}
    variant="paper-cut"
    lightBg={lightBg}
    darkBg={darkBg}
    accentLight={accentLight}
    accentDark={accentDark}
    slashAngleDeg={slashAngleDeg}
  >
    {children}
  </ImpactNotanFrame>
);

export interface PopUpEcuPaperFoldInsertProps {
  readonly frame: number;
  readonly mood: ActMoodSpec;
  readonly camera: CameraState;
  readonly foldProgress: number;
  readonly maDarkness?: number;
}

export const PopUpEcuPaperFoldInsert: React.FC<PopUpEcuPaperFoldInsertProps> = ({
  frame,
  mood,
  camera,
  foldProgress,
  maDarkness = 0.5,
}) => {
  const shift = clamp01(foldProgress) * 28;
  const flutter = Math.sin(frame * 0.09) * 2;

  return (
    <EcuInsertFrame
      camera={camera}
      backgroundColor="#160F0B"
      occlusionPreset="paper-curtain"
      occlusionDepth={1.44}
      occlusionFill="#0F0906"
      occlusionRimColor="#F3D6A4"
    >
      <rect x={-400} y={-200} width={2720} height={1480} fill="#160F0B" />
      <ellipse cx={960} cy={540} rx={740} ry={380} fill={mood.bgHorizon} opacity={0.32 * (1 - maDarkness * 0.72)} />

      <g transform={`translate(960, ${(540 + flutter).toFixed(1)})`}>
        <polygon points="-680,380 0,-280 680,380" fill="#2A1D15" stroke="#F3D6A4" strokeWidth={3.5} />
        <polygon points={`${(-440 + shift).toFixed(1)},380 0,-180 ${(440 - shift).toFixed(1)},380`} fill="#1A110C" stroke="#FFE8BE" strokeWidth={3} />
        <line x1={0} y1={-280} x2={0} y2={380} stroke="#FFE8BE" strokeWidth={2.5} opacity={0.78} />
        <path d="M -220 140 L 0 -10 L 220 140" fill="none" stroke="#C83226" strokeWidth={7} strokeLinecap="round" />
      </g>
    </EcuInsertFrame>
  );
};

export const PopUpMatchCutFoldIris: React.FC<MatchCutIrisProps> = (props) => (
  <MatchCutIris ringColor="#E29A3C" innerRingColor="#FFF0C8" ringWidth={24} {...props} />
);

export const PopUpDiegeticTitlePlate: React.FC<DiegeticCalligraphyOverlayProps> = (props) => (
  <DiegeticCalligraphyOverlay
    inkColor="#3B2316"
    borderColor="rgba(200, 50, 38, 0.62)"
    paperGradient="linear-gradient(90deg, rgba(247,239,224,0.14) 0%, rgba(247,239,224,0.92) 18%, rgba(247,239,224,0.92) 82%, rgba(247,239,224,0.14) 100%)"
    {...props}
  />
);
