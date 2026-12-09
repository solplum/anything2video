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

export type StorybookImpactFrameProps = Omit<ImpactNotanFrameProps, 'variant'>;

export const StorybookImpactFrame: React.FC<StorybookImpactFrameProps> = ({
  polarity,
  lightBg = '#FBF5E8',
  darkBg = '#0A0E17',
  accentLight = '#D84828',
  accentDark = '#FF6842',
  slashAngleDeg,
  children,
}) => (
  <ImpactNotanFrame
    polarity={polarity}
    variant="page-burst"
    lightBg={lightBg}
    darkBg={darkBg}
    accentLight={accentLight}
    accentDark={accentDark}
    slashAngleDeg={slashAngleDeg}
  >
    {children}
  </ImpactNotanFrame>
);

export interface StorybookEcuDeskInsertProps {
  readonly frame: number;
  readonly mood: ActMoodSpec;
  readonly camera: CameraState;
  readonly glintProgress: number;
  readonly maDarkness?: number;
}

export const StorybookEcuDeskInsert: React.FC<StorybookEcuDeskInsertProps> = ({
  frame,
  mood,
  camera,
  glintProgress,
  maDarkness = 0.45,
}) => {
  const breathe = Math.sin(frame * 0.08) * 1.8;
  const gleam = Math.sin(clamp01(glintProgress) * Math.PI);

  return (
    <EcuInsertFrame
      camera={camera}
      backgroundColor="#080D16"
      occlusionPreset="desk-vignette"
      occlusionDepth={1.42}
      occlusionFill="#060911"
      occlusionRimColor={mood.rimLight}
    >
      <rect x={-400} y={-200} width={2720} height={1480} fill="#080D16" />
      <ellipse cx={1120} cy={520} rx={680} ry={390} fill={mood.accent} opacity={0.28 * (1 - maDarkness * 0.65)} />

      <g transform={`translate(960, ${(580 + breathe).toFixed(1)}) rotate(-14)`}>
        <rect x={-540} y={80} width={1080} height={420} rx={12} fill="#141B29" stroke={mood.rimLight} strokeWidth={3} />
        {[-120, -40, 40, 120].map((dy, idx) => (
          <line key={idx} x1={-460} y1={220 + dy} x2={460} y2={220 + dy} stroke={mood.rimLight} strokeWidth={1.6} opacity={0.28} />
        ))}
        <path d="M -320 -260 L -40 40 L 18 -10 L -240 -310 Z" fill="#0B101B" stroke="#FFE8BC" strokeWidth={3.2} />
        <polygon points="-40,40 48,108 18,-10" fill="#E8BA68" stroke="#FFF6DF" strokeWidth={2.4} />
        <circle cx={48} cy={108} r={10 + gleam * 18} fill="#FFF8E2" opacity={0.5 + 0.5 * gleam} />
      </g>
    </EcuInsertFrame>
  );
};

export const StorybookMatchCutPageIris: React.FC<MatchCutIrisProps> = (props) => (
  <MatchCutIris ringColor="#E8A248" innerRingColor="#FFF1CC" ringWidth={24} {...props} />
);

export const StorybookDiegeticNote: React.FC<DiegeticCalligraphyOverlayProps> = (props) => (
  <DiegeticCalligraphyOverlay
    inkColor="#241812"
    borderColor="rgba(216, 138, 60, 0.55)"
    paperGradient="linear-gradient(90deg, rgba(251,245,232,0.12) 0%, rgba(251,245,232,0.88) 18%, rgba(251,245,232,0.88) 82%, rgba(251,245,232,0.12) 100%)"
    {...props}
  />
);
