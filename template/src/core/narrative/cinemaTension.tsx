import React, {useId} from 'react';
import type {CameraState} from '../camera';
import {useFilm} from '../film';
import {FONT_SERIF} from '../text';
import {clamp01, easeOutCubic, seg} from '../time';
import {parallaxOffset, svgCameraTransform} from './staging';

export type ImpactVariant = 'blade-cut' | 'orbital-beam' | 'paper-cut' | 'page-burst';

export interface ImpactNotanFrameProps {
  readonly polarity: 'white' | 'black';
  readonly variant?: ImpactVariant;
  readonly lightBg?: string;
  readonly darkBg?: string;
  readonly accentLight?: string;
  readonly accentDark?: string;
  readonly slashAngleDeg?: number;
  readonly children?: React.ReactNode;
}

/** Full-bleed 1920x1080 graphic Notan inversion impact frame with vermilion accent. */
export const ImpactNotanFrame: React.FC<ImpactNotanFrameProps> = ({
  polarity,
  variant = 'blade-cut',
  lightBg = '#F6F3EC',
  darkBg = '#060608',
  accentLight = '#C92018',
  accentDark = '#FF4838',
  slashAngleDeg,
  children,
}) => {
  const isWhite = polarity === 'white';
  const bg = isWhite ? lightBg : darkBg;
  const fg = isWhite ? darkBg : lightBg;
  const slash = isWhite ? accentLight : accentDark;
  const rotDeg = slashAngleDeg ?? (isWhite ? -17 : 21);

  return (
    <div
      data-impact-polarity={polarity}
      data-impact-variant={variant}
      style={{position: 'absolute', inset: 0, backgroundColor: bg, overflow: 'hidden'}}
    >
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{display: 'block'}}>
        <g transform={`translate(960, 540) rotate(${rotDeg})`}>
          <polygon points="-1150,-32 1150,-135 1150,95 -1150,42" fill={slash} />
          <polygon points="-1150,-10 1150,-78 1150,-22 -1150,14" fill={isWhite ? '#FFFDF8' : '#FFFFFF'} />
          {variant === 'orbital-beam' ? (
            <>
              <rect x={-1100} y={-220} width={2200} height={18} fill={fg} opacity={0.84} />
              <rect x={-1100} y={195} width={2200} height={18} fill={fg} opacity={0.84} />
              {[-680, -340, 0, 340, 680].map((x, idx) => (
                <circle key={idx} cx={x} cy={0} r={18} fill={fg} />
              ))}
            </>
          ) : (
            [-760, -520, -260, 210, 470, 750].map((x, idx) => (
              <polygon
                key={idx}
                points={`${x},-640 ${x + 34},-640 ${x - 22},640 ${x - 56},640`}
                fill={fg}
                opacity={0.86}
              />
            ))
          )}
        </g>

        {variant === 'blade-cut' && (
          <>
            <path d="M 450 1080 L 600 410 L 810 375 L 745 1080 Z" fill={fg} />
            <polygon points="480,370 705,248 935,355" fill={fg} />
            <path d="M 1185 1080 L 1225 465 L 1430 505 L 1480 1080 Z" fill={fg} />
          </>
        )}

        {variant === 'paper-cut' && (
          <>
            <polygon points="180,1080 420,380 780,440 620,1080" fill={fg} />
            <polygon points="1220,1080 1340,360 1740,470 1620,1080" fill={fg} />
          </>
        )}

        {variant === 'page-burst' && (
          <>
            <polygon points="160,960 540,260 920,420 720,1080" fill={fg} />
            <polygon points="1180,1080 1040,420 1440,240 1780,980" fill={fg} />
          </>
        )}

        {variant === 'orbital-beam' && (
          <>
            <circle cx={960} cy={540} r={240} fill="none" stroke={fg} strokeWidth={22} />
            <polygon points="120,1080 340,680 620,760 520,1080" fill={fg} />
            <polygon points="1360,1080 1300,760 1580,660 1820,1080" fill={fg} />
          </>
        )}

        <circle cx={960} cy={540} r={88} fill={isWhite ? '#FFFFFF' : accentDark} />
        {children}
      </svg>
    </div>
  );
};

export type OcclusionPreset = 'timber-pillars' | 'desk-vignette' | 'cockpit-struts' | 'paper-curtain';

export interface ForegroundOcclusionLayerProps {
  readonly camera: CameraState;
  readonly depth?: number;
  readonly preset?: OcclusionPreset;
  readonly fill?: string;
  readonly rimColor?: string;
  readonly opacity?: number;
}

/** Foreground silhouette framing layer driven by parallaxOffset(camera, depth > 1). */
export const ForegroundOcclusionLayer: React.FC<ForegroundOcclusionLayerProps> = ({
  camera,
  depth = 1.45,
  preset = 'timber-pillars',
  fill = '#040508',
  rimColor = '#FFE0A6',
  opacity = 0.96,
}) => {
  if (!Number.isFinite(depth) || depth <= 1.0) {
    throw new Error(`ForegroundOcclusionLayer requires depth > 1.0, got ${depth}`);
  }
  const shift = parallaxOffset(camera, depth);

  return (
    <g transform={`translate(${shift.toFixed(1)}, 0)`} opacity={opacity}>
      {preset === 'timber-pillars' && (
        <>
          <rect x={-160} y={-80} width={220} height={1260} fill={fill} />
          <line x1={60} y1={-80} x2={60} y2={1180} stroke={rimColor} strokeWidth={2.5} opacity={0.28} />
          <path d="M 1640 -40 Q 1700 420 1665 1120 L 2080 1120 L 2080 -40 Z" fill={fill} />
        </>
      )}
      {preset === 'desk-vignette' && (
        <>
          <polygon points="-220,760 280,680 180,1180 -220,1180" fill={fill} />
          <polygon points="1690,690 2180,750 2180,1180 1760,1180" fill={fill} />
        </>
      )}
      {preset === 'cockpit-struts' && (
        <>
          <polygon points="-240,-120 180,-120 60,1180 -240,1180" fill={fill} />
          <polygon points="1740,-120 2180,-120 2180,1180 1860,1180" fill={fill} />
          <line x1={180} y1={-120} x2={60} y2={1180} stroke={rimColor} strokeWidth={3} opacity={0.36} />
          <line x1={1740} y1={-120} x2={1860} y2={1180} stroke={rimColor} strokeWidth={3} opacity={0.36} />
        </>
      )}
      {preset === 'paper-curtain' && (
        <>
          <path d="M -240 -120 L 180 -120 Q 95 540 155 1180 L -240 1180 Z" fill={fill} />
          <path d="M 1740 -120 L 2180 -120 L 2180 1180 L 1765 1180 Q 1825 540 1740 -120 Z" fill={fill} />
        </>
      )}
    </g>
  );
};

export interface EcuInsertFrameProps {
  readonly camera: CameraState;
  readonly backgroundColor?: string;
  readonly occlusionPreset?: OcclusionPreset;
  readonly occlusionDepth?: number;
  readonly occlusionFill?: string;
  readonly occlusionRimColor?: string;
  readonly children: React.ReactNode;
}

/** Full-bleed bespoke ECU insert viewport applying svgCameraTransform and optional foreground occlusion. */
export const EcuInsertFrame: React.FC<EcuInsertFrameProps> = ({
  camera,
  backgroundColor = '#040508',
  occlusionPreset,
  occlusionDepth = 1.45,
  occlusionFill = '#040508',
  occlusionRimColor = '#FFE0A6',
  children,
}) => (
  <div style={{position: 'relative', width: 1920, height: 1080, overflow: 'hidden', backgroundColor}}>
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice" style={{display: 'block'}}>
      <g transform={svgCameraTransform(camera, 1920, 1080)}>
        {children}
        {occlusionPreset && (
          <ForegroundOcclusionLayer
            camera={camera}
            depth={occlusionDepth}
            preset={occlusionPreset}
            fill={occlusionFill}
            rimColor={occlusionRimColor}
          />
        )}
      </g>
    </svg>
  </div>
);

export interface MatchCutIrisProps {
  readonly progress: number;
  readonly cx?: number;
  readonly cy?: number;
  readonly maxRadius?: number;
  readonly ringColor?: string;
  readonly innerRingColor?: string;
  readonly ringWidth?: number;
  readonly children: React.ReactNode;
}

/** Expanding circular clipPath match-cut revealing target scene without solid blank frames. */
export const MatchCutIris: React.FC<MatchCutIrisProps> = ({
  progress,
  cx = 960,
  cy = 540,
  maxRadius = 1180,
  ringColor = '#FF7E32',
  innerRingColor = '#FFE29A',
  ringWidth = 26,
  children,
}) => {
  const rawId = useId();
  const clipId = `match-iris-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const p = clamp01(progress);
  if (p <= 0.005) return null;
  const r = Math.max(1, p * maxRadius);
  const ringOp = 1 - p * 0.4;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>{children}</g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={ringColor} strokeWidth={ringWidth} opacity={0.88 * ringOp} />
      <circle
        cx={cx}
        cy={cy}
        r={Math.max(1, r - ringWidth * 0.46)}
        fill="none"
        stroke={innerRingColor}
        strokeWidth={Math.max(2, ringWidth * 0.3)}
        opacity={0.92 * ringOp}
      />
    </g>
  );
};

export interface DiegeticCalligraphyOverlayProps {
  readonly text: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly box?: readonly [number, number, number, number];
  readonly fontSize?: number;
  readonly inkColor?: string;
  readonly borderColor?: string;
  readonly paperGradient?: string;
}

/** Centered diegetic calligraphy strip outside <svg> so high-tension reveals avoid corner HUD cards. */
export const DiegeticCalligraphyOverlay: React.FC<DiegeticCalligraphyOverlayProps> = ({
  text,
  fromFrame,
  toFrame,
  box = [560, 170, 1360, 310],
  fontSize = 58,
  inkColor = '#A81E18',
  borderColor = 'rgba(200, 40, 32, 0.55)',
  paperGradient = 'linear-gradient(90deg, rgba(255,244,218,0.12) 0%, rgba(255,244,218,0.84) 18%, rgba(255,244,218,0.84) 82%, rgba(255,244,218,0.12) 100%)',
}) => {
  const {frame} = useFilm();
  if (frame < fromFrame || frame > toFrame) return null;

  const enter = easeOutCubic(seg(frame, fromFrame, fromFrame + 10));
  const exit = frame > toFrame - 12 ? clamp01((toFrame - frame) / 12) : 1;
  const opacity = enter * exit;
  const [x0, y0, x1, y1] = box;

  return (
    <div
      style={{
        position: 'absolute',
        left: x0,
        top: y0,
        width: x1 - x0,
        height: y1 - y0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity,
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          padding: '16px 46px',
          background: paperGradient,
          borderTop: `2px solid ${borderColor}`,
          borderBottom: `2px solid ${borderColor}`,
          fontFamily: FONT_SERIF,
          fontWeight: 800,
          fontSize,
          lineHeight: 1.15,
          letterSpacing: '0.1em',
          color: inkColor,
          whiteSpace: 'nowrap',
          textShadow: '0 1px 8px rgba(255, 224, 170, 0.7)',
        }}
      >
        {text}
      </div>
    </div>
  );
};
