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

export type SciFiImpactFrameProps = Omit<ImpactNotanFrameProps, 'variant'>;

export const SciFiImpactFrame: React.FC<SciFiImpactFrameProps> = ({
  polarity,
  lightBg = '#F2F8FF',
  darkBg = '#04070E',
  accentLight = '#D82030',
  accentDark = '#FF3B48',
  slashAngleDeg,
  children,
}) => (
  <ImpactNotanFrame
    polarity={polarity}
    variant="orbital-beam"
    lightBg={lightBg}
    darkBg={darkBg}
    accentLight={accentLight}
    accentDark={accentDark}
    slashAngleDeg={slashAngleDeg}
  >
    {children}
  </ImpactNotanFrame>
);

export interface SciFiEcuVisorInsertProps {
  readonly frame: number;
  readonly mood: ActMoodSpec;
  readonly camera: CameraState;
  readonly lockProgress: number;
  readonly maDarkness?: number;
}

export const SciFiEcuVisorInsert: React.FC<SciFiEcuVisorInsertProps> = ({
  frame,
  mood,
  camera,
  lockProgress,
  maDarkness = 0.55,
}) => {
  const pulse = Math.sin(clamp01(lockProgress) * Math.PI);
  const scanX = -220 + clamp01(lockProgress) * 440;

  return (
    <EcuInsertFrame
      camera={camera}
      backgroundColor="#03060C"
      occlusionPreset="cockpit-struts"
      occlusionDepth={1.46}
      occlusionFill="#020408"
      occlusionRimColor="#6CE2FF"
    >
      <rect x={-400} y={-200} width={2720} height={1480} fill="#03060C" />
      <ellipse cx={960} cy={540} rx={720} ry={340} fill={mood.accentSoft} opacity={0.22 * (1 - maDarkness * 0.72)} />

      <g transform="translate(960, 540)">
        <path
          d="M -420 -130 Q 0 -220 420 -130 L 360 150 Q 0 210 -360 150 Z"
          fill="#07101E"
          stroke="#6CE2FF"
          strokeWidth={3.5}
        />
        <circle cx={0} cy={0} r={145 - pulse * 24} fill="none" stroke="#6CE2FF" strokeWidth={2.5} opacity={0.72} />
        <circle cx={0} cy={0} r={54} fill="none" stroke="#FF4A4A" strokeWidth={3} opacity={0.85} />
        <line x1={-190} y1={0} x2={190} y2={0} stroke="#6CE2FF" strokeWidth={2} opacity={0.55} />
        <line x1={0} y1={-190} x2={0} y2={190} stroke="#6CE2FF" strokeWidth={2} opacity={0.55} />
        <line
          x1={scanX}
          y1={-150}
          x2={scanX + 45}
          y2={150}
          stroke="#E8FCFF"
          strokeWidth={4}
          opacity={0.45 + 0.45 * pulse}
        />
        <circle cx={0} cy={0} r={8 + (frame % 2)} fill="#FF5A48" opacity={0.9} />
      </g>
    </EcuInsertFrame>
  );
};

export const SciFiMatchCutAperture: React.FC<MatchCutIrisProps> = (props) => (
  <MatchCutIris ringColor="#3CE0FF" innerRingColor="#E8FCFF" ringWidth={24} {...props} />
);

export const SciFiDiegeticCallout: React.FC<DiegeticCalligraphyOverlayProps> = (props) => (
  <DiegeticCalligraphyOverlay
    inkColor="#E8FCFF"
    borderColor="rgba(108, 226, 255, 0.72)"
    paperGradient="linear-gradient(90deg, rgba(6,16,32,0.18) 0%, rgba(10,24,48,0.88) 18%, rgba(10,24,48,0.88) 82%, rgba(6,16,32,0.18) 100%)"
    {...props}
  />
);
