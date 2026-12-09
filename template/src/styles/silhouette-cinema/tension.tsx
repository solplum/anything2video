import React from 'react';
import {
  clamp01,
  DiegeticCalligraphyOverlay,
  EcuInsertFrame,
  fbm1,
  ImpactNotanFrame,
  MatchCutIris,
  type CameraState,
  type DiegeticCalligraphyOverlayProps,
  type ImpactNotanFrameProps,
  type MatchCutIrisProps,
} from '../../core';
import type {ActMoodSpec} from '../../core/narrative';

const CHAIN_SHARD_LINKS = [
  {x: 840, y: 500, r: -28},
  {x: 925, y: 455, r: 18},
  {x: 1020, y: 485, r: -42},
  {x: 1080, y: 560, r: 34},
] as const;

export type SilhouetteImpactFrameProps = Omit<ImpactNotanFrameProps, 'variant'>;

export const SilhouetteImpactFrame: React.FC<SilhouetteImpactFrameProps> = ({
  polarity,
  lightBg = '#F6F3EC',
  darkBg = '#060608',
  accentLight = '#C92018',
  accentDark = '#FF4838',
  slashAngleDeg,
  children,
}) => {
  const linkColor = polarity === 'white' ? darkBg : lightBg;
  return (
    <ImpactNotanFrame
      polarity={polarity}
      variant="blade-cut"
      lightBg={lightBg}
      darkBg={darkBg}
      accentLight={accentLight}
      accentDark={accentDark}
      slashAngleDeg={slashAngleDeg}
    >
      {CHAIN_SHARD_LINKS.map((lk, idx) => (
        <g key={idx} transform={`translate(${lk.x}, ${lk.y}) rotate(${lk.r})`}>
          <rect x={-26} y={-11} width={52} height={22} rx={9} fill="none" stroke={linkColor} strokeWidth={7} />
        </g>
      ))}
      {children}
    </ImpactNotanFrame>
  );
};

export interface SilhouetteEcuHatGlintProps {
  readonly frame: number;
  readonly mood: ActMoodSpec;
  readonly camera: CameraState;
  readonly glintProgress: number;
}

export const SilhouetteEcuHatGlint: React.FC<SilhouetteEcuHatGlintProps> = ({
  frame,
  mood,
  camera,
  glintProgress,
}) => {
  const breathe = Math.sin(frame * 0.09) * 2.5;
  const snowShift = (frame * 6) % 180;
  const glintX = -40 + clamp01(glintProgress) * 145;
  const glintOp = Math.sin(clamp01(glintProgress) * Math.PI);

  return (
    <EcuInsertFrame
      camera={camera}
      backgroundColor={mood.bgTop}
      occlusionPreset="timber-pillars"
      occlusionDepth={1.45}
      occlusionFill="#040508"
      occlusionRimColor={mood.rimLight}
    >
      <rect x={-400} y={-200} width={2720} height={1480} fill={mood.bgTop} />
      <ellipse cx={1280} cy={620} rx={780} ry={420} fill={mood.bgHorizon} opacity={0.36} />

      <g transform={`translate(930, ${(525 + breathe).toFixed(1)}) rotate(-9)`}>
        <path
          d="M -680 90 Q -120 -260 660 20 Q 110 -50 -680 90 Z"
          fill="#080A10"
          stroke={mood.rimLight}
          strokeWidth={4}
        />
        {[-520, -390, -260, -130, 0, 130, 260, 390, 520].map((rx, idx) => (
          <path
            key={idx}
            d={`M -10 -150 Q ${rx * 0.52} -55 ${rx} ${(52 - Math.abs(rx) * 0.04).toFixed(1)}`}
            fill="none"
            stroke={mood.rimLight}
            strokeWidth={1.6}
            opacity={0.22}
          />
        ))}
        <path d="M -560 70 Q 10 -35 580 18" fill="none" stroke={mood.rimLight} strokeWidth={2.4} opacity={0.55} />
        <path d="M -290 48 L -240 420 L 210 420 L 185 18 Q 20 12 -290 48 Z" fill="#080A10" />
        <path d="M -280 56 Q -90 36 165 24" fill="none" stroke="#151B26" strokeWidth={8} />

        <g transform="translate(22, 82)">
          <path d="M -78 4 Q -10 -18 68 6 Q 10 22 -78 4 Z" fill="#FF5A48" opacity={0.85 + 0.15 * glintOp} />
          <circle cx={-4} cy={3} r={9} fill="#FFFDF4" opacity={0.92} />
          <path
            d={`M ${(glintX - 45).toFixed(1)} -12 L ${(glintX + 45).toFixed(1)} 16`}
            stroke="#FFFDF6"
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={glintOp * 0.9}
          />
        </g>

        <path
          d="M -230 220 Q -120 260 220 230 L 290 460 L -290 460 Z"
          fill="#080A10"
          stroke={mood.rimLight}
          strokeWidth={3}
        />
        <path d="M -185 240 L -145 450" fill="none" stroke="#FF5A48" strokeWidth={7} opacity={0.78} />
      </g>

      {[0, 1, 2, 3, 4, 5].map((i) => {
        const sx = 220 + i * 280 - snowShift;
        const sy = 140 + ((i * 190 + frame * 7) % 820);
        return (
          <line
            key={i}
            x1={sx}
            y1={sy}
            x2={sx - 34}
            y2={sy + 26}
            stroke={mood.rimLight}
            strokeWidth={2.2}
            opacity={0.35}
          />
        );
      })}
    </EcuInsertFrame>
  );
};

export interface SilhouetteEcuGripChainProps {
  readonly frame: number;
  readonly camera: CameraState;
  readonly tensionP: number;
  readonly maDarkness: number;
  readonly maLocked?: boolean;
  readonly maHeartbeatFrame?: number;
  readonly maGlintStartFrame?: number;
}

export const SilhouetteEcuGripChain: React.FC<SilhouetteEcuGripChainProps> = ({
  frame,
  camera,
  tensionP,
  maDarkness,
  maLocked = false,
  maHeartbeatFrame = 184,
  maGlintStartFrame = 203,
}) => {
  const tremor = maLocked ? 0 : fbm1('ecu-grip', frame / 8, 2) * (1 + tensionP * 3.5);
  const bgAlpha = clamp01(1 - maDarkness * 0.8);
  const glintU = maLocked ? 0 : clamp01((tensionP - 0.35) / 0.55);
  const preStrikePin = maLocked && frame >= maGlintStartFrame ? clamp01((frame - (maGlintStartFrame - 1)) / 4) : 0;
  const heartbeatPulse =
    maLocked && (frame === maHeartbeatFrame || frame === maHeartbeatFrame + 1) ? 0.55 : 0;

  return (
    <EcuInsertFrame
      camera={camera}
      backgroundColor="#040508"
      occlusionPreset="cockpit-struts"
      occlusionDepth={1.48}
      occlusionFill="#030406"
      occlusionRimColor="#FFE0A6"
    >
      <rect x={-400} y={-200} width={2720} height={1480} fill="#040508" />
      <ellipse cx={960} cy={560} rx={620} ry={340} fill="#B82824" opacity={0.34 * bgAlpha} />
      {heartbeatPulse > 0 && <circle cx={960} cy={610} r={14} fill="#FF5A48" opacity={heartbeatPulse} />}

      <g transform={`translate(${(960 + tremor).toFixed(1)}, ${(595 + tremor * 0.5).toFixed(1)}) rotate(-12)`}>
        <path
          d="M -640 240 Q -260 120 -60 40 L 18 -38 L 95 28 L -115 240 Z"
          fill="#06080D"
          stroke="#FFE0A6"
          strokeWidth={3.2}
          opacity={0.96}
        />
        <path
          d="M 28 -36 Q 310 -220 740 -385 L 765 -352 Q 340 -175 68 8 Z"
          fill="#101520"
          stroke="#FFF6DF"
          strokeWidth={3.5}
        />
        <line
          x1={48}
          y1={-22}
          x2={748}
          y2={-370}
          stroke="#FFFFFF"
          strokeWidth={2.4 + preStrikePin * 1.4}
          opacity={0.55 + 0.45 * Math.max(glintU, preStrikePin)}
        />
        {glintU > 0.05 && (
          <circle
            cx={65 + glintU * 520}
            cy={-28 - glintU * 260}
            r={12 + Math.sin(glintU * Math.PI) * 14}
            fill="#FFFDF5"
            opacity={Math.sin(glintU * Math.PI) * 0.92}
          />
        )}
        <rect x={-16} y={-58} width={24} height={96} rx={6} fill="#06080D" stroke="#FFE0A6" strokeWidth={2.8} />
        <path d="M -175 95 L -10 8 L 28 48 L -138 145 Z" fill="#0B0F17" stroke="#FFE0A6" strokeWidth={2.6} />
        {[0, 1, 2, 3].map((k) => (
          <ellipse
            key={k}
            cx={-110 + k * 28}
            cy={78 - k * 14}
            rx={17}
            ry={24}
            fill="#06080D"
            stroke="#FFE0A6"
            strokeWidth={2.4}
          />
        ))}
      </g>

      <g transform={`translate(0, ${(maLocked ? 0 : 12 * (1 - tensionP)).toFixed(1)})`}>
        {[-3, -2, -1, 0, 1, 2, 3, 4].map((idx) => {
          const lx = 860 + idx * 112;
          const ly = 720 + idx * 14 + (idx % 2) * 8;
          return (
            <g key={idx} transform={`translate(${lx}, ${ly}) rotate(${idx * 4 - 8})`}>
              <rect x={-48} y={-22} width={96} height={44} rx={18} fill="none" stroke="#05070B" strokeWidth={18} />
              <rect
                x={-48}
                y={-22}
                width={96}
                height={44}
                rx={18}
                fill="none"
                stroke="#FFE0A6"
                strokeWidth={3.2}
                opacity={0.78 + 0.2 * preStrikePin}
              />
            </g>
          );
        })}
      </g>
    </EcuInsertFrame>
  );
};

export const SilhouetteMatchCutIris: React.FC<MatchCutIrisProps> = (props) => (
  <MatchCutIris ringColor="#FF7E32" innerRingColor="#FFE29A" ringWidth={26} {...props} />
);

export const SilhouetteDiegeticSeal: React.FC<DiegeticCalligraphyOverlayProps> = (props) => (
  <DiegeticCalligraphyOverlay {...props} />
);
