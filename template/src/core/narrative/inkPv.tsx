import React from 'react';
import {useFilm} from '../film';
import type {ManifestBuilder} from '../manifest';
import {SPRING, springTo} from '../motion';
import {hashSeed, mulberry32} from '../rand';
import {FONT_SERIF} from '../text';
import {clamp01, seg} from '../time';
import {DeterministicStagedPlate, resolveHybridPlate} from './hybridAsset';

export type InkPvSound = 'blade_ink_slash' | 'brush_stroke' | 'seal_thud' | 'ink_bloom';

export function emitInkPvEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: InkPvSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.65,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

const INK_CLOUDS = (() => {
  const rng = mulberry32(hashSeed('ink-pv-clouds', 108));
  return Array.from({length: 14}, (_, i) => ({
    cx: 180 + rng() * 1560,
    cy: 150 + rng() * 620,
    rx: 150 + rng() * 250,
    ry: 58 + rng() * 96,
    opacity: 0.14 + rng() * 0.22,
    phase: rng() * Math.PI * 2,
    jade: i % 5 === 0,
  }));
})();

export interface InkPortraitPVStageProps {
  readonly accentColor?: string;
  readonly haloCenterX?: number;
  readonly children?: React.ReactNode;
}

export const InkPortraitPVStage: React.FC<InkPortraitPVStageProps> = ({
  accentColor = '#5AF0C8',
  haloCenterX = 0.36,
  children,
}) => {
  const {frame, width, height, safeBottom} = useFilm();

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        overflow: 'hidden',
        background: 'radial-gradient(circle at 38% 46%, #272B2E 0%, #111316 58%, #07080A 100%)',
      }}
    >
      {/* Full-bleed Xuan-paper glow with zero circular div clipping */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at ${haloCenterX * 100}% 43%, rgba(242, 238, 226, 0.88) 0%, rgba(215, 222, 214, 0.36) 24%, rgba(16, 18, 22, 0) 52%)`,
          pointerEvents: 'none',
        }}
      />

      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        style={{position: 'absolute', inset: 0, display: 'block', pointerEvents: 'none'}}
      >
        <defs>
          <filter id="ink-pv-cloud-blur" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="28" />
          </filter>
          <radialGradient id="ink-pv-accent-aura" cx={haloCenterX} cy="0.44" r="0.38">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.26" />
            <stop offset="55%" stopColor="#1F6B5D" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#0D0F12" stopOpacity="0" />
          </radialGradient>
          <clipPath id="ink-pv-safe-stage">
            <rect x={0} y={0} width={width} height={safeBottom - 15} />
          </clipPath>
        </defs>

        <rect width={width} height={height} fill="url(#ink-pv-accent-aura)" />

        <g clipPath="url(#ink-pv-safe-stage)">
          {INK_CLOUDS.map((m, i) => (
            <ellipse
              key={i}
              cx={((m.cx / 1920) * width) + Math.sin(frame * 0.025 + m.phase) * 28}
              cy={((m.cy / 1080) * safeBottom) + Math.cos(frame * 0.02 + m.phase) * 14}
              rx={(m.rx / 1920) * width}
              ry={(m.ry / 1080) * safeBottom}
              fill={m.jade ? '#2D7D6D' : '#D9D7CE'}
              opacity={m.opacity}
              filter="url(#ink-pv-cloud-blur)"
            />
          ))}
          <line
            x1={width * 0.08}
            y1={safeBottom - 50}
            x2={width * 0.82}
            y2={safeBottom * 0.15}
            stroke={accentColor}
            strokeWidth={2.5}
            opacity={0.34}
          />
          <line
            x1={width * 0.42}
            y1={safeBottom - 30}
            x2={width * 0.92}
            y2={safeBottom * 0.3}
            stroke="#E4E1D6"
            strokeWidth={3}
            opacity={0.2}
          />
        </g>
      </svg>

      {children}
    </div>
  );
};

export interface InkPortraitLayerProps {
  readonly assetId: string;
  readonly x?: number;
  readonly y?: number;
  readonly width?: number;
  readonly height?: number;
  readonly depth?: number;
  readonly startFrame?: number;
  readonly endFrame?: number;
  readonly scaleFrom?: number;
  readonly scaleTo?: number;
}

export const InkPortraitLayer: React.FC<InkPortraitLayerProps> = ({
  assetId,
  x,
  y,
  width: boxW,
  height: boxH,
  depth = 1,
  startFrame = 1,
  endFrame = 240,
  scaleFrom = 0.98,
  scaleTo = 1.05,
}) => {
  const {frame, width, height, safeBottom, assetsManifest} = useFilm();
  const plate = resolveHybridPlate(assetsManifest, assetId, {allowedKinds: ['image', 'ai-image']});

  const p = seg(frame, startFrame, endFrame);
  const scale = scaleFrom + (scaleTo - scaleFrom) * p * depth;
  const floatY = Math.sin(frame * 0.06) * 7 * depth;
  const targetH = boxH ?? Math.min(safeBottom - 36, Math.round(height * 0.78));
  const targetW = boxW ?? Math.round(targetH * 0.75);
  const left = x ?? (width < 1200 ? Math.round((width - targetW) / 2) : Math.round(width * 0.14));
  const top = y ?? Math.max(12, Math.round((safeBottom - targetH) * 0.45));

  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: top + floatY,
        transform: `scale(${scale})`,
        transformOrigin: 'center center',
        pointerEvents: 'none',
      }}
    >
      <DeterministicStagedPlate publicPath={plate.publicPath} width={targetW} height={targetH} />
    </div>
  );
};

export interface InkCalligraphyImpactProps {
  readonly text: string;
  readonly sealText?: string;
  readonly x?: number;
  readonly y?: number;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly fontSize?: number;
}

export const InkCalligraphyImpact: React.FC<InkCalligraphyImpactProps> = ({
  text,
  sealText,
  x,
  y,
  fromFrame,
  toFrame,
  fontSize = 124,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const splatters = React.useMemo(() => {
    const rng = mulberry32(hashSeed('ink-callig-splatter', text));
    return Array.from({length: 26}, () => ({
      dx: (rng() - 0.5) * 460,
      dy: (rng() - 0.5) * 340,
      r: 2 + rng() * 8.5,
    }));
  }, [text]);

  if (frame < fromFrame || frame > toFrame) return null;

  const impactScale = springTo(frame, fromFrame, 1.42, 1, SPRING.stamp);
  const exitFade = toFrame - fromFrame > 18 ? clamp01((toFrame - frame) / 8) : 1;
  const cx = x ?? (width < 1200 ? width * 0.5 : width * 0.69);
  const cy = y ?? (width < 1200 ? safeBottom * 0.24 : safeBottom * 0.43);

  return (
    <svg
      width={width}
      height={safeBottom}
      viewBox={`0 0 ${width} ${safeBottom}`}
      style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none', opacity: exitFade}}
    >
      <g transform={`translate(${cx}, ${cy}) scale(${impactScale})`}>
        {splatters.map((sp, i) => (
          <circle key={i} cx={sp.dx} cy={sp.dy} r={sp.r} fill="#08090C" opacity={0.82} />
        ))}
        <text
          x={0}
          y={-28}
          textAnchor="middle"
          fill="#F4F2EA"
          fontSize={width < 1200 ? Math.max(76, fontSize * 0.72) : fontSize}
          fontWeight={900}
          fontFamily={FONT_SERIF}
          letterSpacing="0.08em"
        >
          {text}
        </text>
        {sealText && (
          <g transform="translate(155, 18)">
            <rect x={0} y={0} width={72} height={72} rx={6} fill="#B82B2B" />
            <text x={36} y={49} textAnchor="middle" fill="#FAF4EA" fontSize={40} fontWeight={900} fontFamily={FONT_SERIF}>
              {sealText}
            </text>
          </g>
        )}
      </g>
    </svg>
  );
};

export const InkWashWipe: React.FC<{
  readonly startFrame: number;
  readonly durationFrames?: number;
}> = ({startFrame, durationFrames = 14}) => {
  const {frame, width, height} = useFilm();
  const endFrame = startFrame + durationFrames;
  if (frame < startFrame || frame > endFrame) return null;
  const p = seg(frame, startFrame, endFrame);
  const sweepX = -width * 0.35 + p * (width * 1.7);
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
    >
      <defs>
        <radialGradient id="ink-pv-wipe-grad" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#07080A" stopOpacity="0.96" />
          <stop offset="56%" stopColor="#0A0C10" stopOpacity="0.82" />
          <stop offset="82%" stopColor="#0A0C10" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#07080A" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={sweepX} cy={height * 0.5} rx={width * 0.44} ry={height * 0.78} fill="url(#ink-pv-wipe-grad)" />
    </svg>
  );
};
