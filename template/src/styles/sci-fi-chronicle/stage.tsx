import React from 'react';
import {staticFile} from 'remotion';
import {
  hashSeed,
  mulberry32,
  resolveActMood,
  useFilm,
  usePreloadTexture,
  type ActPaletteKey,
  type CameraState,
} from '../../core';
import {svgCameraTransform} from '../../core/narrative';
import {SCIFI_COLORS} from './palette';

export interface CosmicStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly showViewfinder?: boolean;
  readonly driftSpeed?: number;
  readonly camera?: CameraState;
  readonly children?: React.ReactNode;
}

const STARS = (() => {
  const rng = mulberry32(hashSeed('scifi-starfield', 2035));
  return Array.from({length: 165}, () => ({
    x: rng() * 1920,
    y: rng() * 1080,
    r: 0.8 + rng() * 2.0,
    alpha: 0.24 + rng() * 0.68,
    phase: rng() * Math.PI * 2,
    drift: 0.22 + rng() * 0.55,
  }));
})();

const SPARKLE_STARS = [
  {x: 240, y: 185, s: 12},
  {x: 1660, y: 195, s: 14},
  {x: 1730, y: 740, s: 11},
  {x: 195, y: 790, s: 10},
  {x: 980, y: 135, s: 13},
] as const;

export const CosmicStage: React.FC<CosmicStageProps> = ({
  acts = [{frame: 1, mood: 'deep-space'}],
  showViewfinder = true,
  driftSpeed = 1,
  camera,
  children,
}) => {
  usePreloadTexture('textures/dust.png');
  const uid = React.useId().replace(/:/g, '');
  const bgGradId = `sf-stage-bg-${uid}`;
  const nebGradId = `sf-stage-nebula-${uid}`;
  const nebWarmGradId = `sf-stage-nebula-warm-${uid}`;
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const mood = resolveActMood(frame, acts);
  const nebShift = camera ? -(camera.cx - 960) * 0.14 : Math.sin(frame * 0.025) * 45;
  const starParallax = camera ? -(camera.cx - 960) * 0.08 : 0;
  const camTransform = camera ? svgCameraTransform(camera) : undefined;
  const vbWidth = portrait ? 1080 : 1920;
  const vbHeight = portrait ? 1920 : 1080;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: SCIFI_COLORS.spaceDeep}}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="xMidYMid slice"
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <defs>
          <radialGradient id={bgGradId} cx="0.5" cy="0.48" r="0.72">
            <stop offset="0%" stopColor={mood.bgHorizon} stopOpacity="0.88" />
            <stop offset="56%" stopColor={mood.bgMid} />
            <stop offset="100%" stopColor={mood.bgTop} />
          </radialGradient>
          <radialGradient id={nebGradId} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor={mood.fog} stopOpacity="0.22" />
            <stop offset="60%" stopColor="#1B4F82" stopOpacity="0.1" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={nebWarmGradId} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor={mood.rimLight} stopOpacity="0.14" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill={`url(#${bgGradId})`} />
        <ellipse
          cx={portrait ? 540 + nebShift * 0.6 : 920 + nebShift}
          cy={portrait ? 860 : 510}
          rx={portrait ? 560 : 860}
          ry={portrait ? 500 : 390}
          fill={`url(#${nebGradId})`}
        />
        <ellipse
          cx={portrait ? 480 - nebShift * 0.4 : 1320 - nebShift * 0.5}
          cy={portrait ? 940 : 420}
          rx={portrait ? 400 : 540}
          ry={portrait ? 340 : 280}
          fill={`url(#${nebWarmGradId})`}
        />
        {/* Subtle orbital telemetry arc across deep space background */}
        <ellipse
          cx={vbWidth / 2}
          cy={vbHeight * 1.18}
          rx={vbWidth * 0.72}
          ry={vbHeight * 0.42}
          fill="none"
          stroke={SCIFI_COLORS.fresnelCyan}
          strokeWidth={1.2}
          strokeDasharray="6 14"
          opacity={0.14}
        />

        {/* Keep STARS as the first <circle> elements in the SVG for pan-parallax telemetry tests */}
        {STARS.map((s, i) => {
          const sx = ((((s.x + frame * s.drift * driftSpeed + starParallax) % 1920) + 1920) % 1920) * (vbWidth / 1920);
          const sy = s.y * (vbHeight / 1080);
          return (
            <circle
              key={i}
              cx={sx}
              cy={sy}
              r={s.r}
              fill={SCIFI_COLORS.star}
              opacity={s.alpha * (0.7 + 0.3 * Math.sin(frame * 0.08 + s.phase))}
            />
          );
        })}

        {/* 4-point diffraction flares on hero background stars */}
        {SPARKLE_STARS.map((sp, i) => {
          const sx = ((((sp.x + starParallax * 1.1) % 1920) + 1920) % 1920) * (vbWidth / 1920);
          const sy = sp.y * (vbHeight / 1080);
          const pulse = 0.75 + 0.25 * Math.sin(frame * 0.09 + i * 1.3);
          const d = sp.s * pulse;
          return (
            <path
              key={i}
              d={`M ${sx - d} ${sy} L ${sx - 1.5} ${sy - 1.5} L ${sx} ${sy - d} L ${sx + 1.5} ${sy - 1.5} L ${sx + d} ${sy} L ${sx + 1.5} ${sy + 1.5} L ${sx} ${sy + d} L ${sx - 1.5} ${sy + 1.5} Z`}
              fill="#EAF3FF"
              opacity={0.58 * pulse}
            />
          );
        })}

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camTransform}>{children}</g>
        </g>

        {showViewfinder && (
          <g stroke="rgba(126, 230, 255, 0.36)" strokeWidth={2} fill="none">
            <polyline points="32,88 32,32 88,32" />
            <polyline points={`${vbWidth - 88},32 ${vbWidth - 32},32 ${vbWidth - 32},88`} />
            <polyline points={`32,${vbHeight - 88} 32,${vbHeight - 32} 88,${vbHeight - 32}`} />
            <polyline points={`${vbWidth - 88},${vbHeight - 32} ${vbWidth - 32},${vbHeight - 32} ${vbWidth - 32},${vbHeight - 88}`} />
            <line x1={vbWidth / 2 - 22} y1={28} x2={vbWidth / 2 + 22} y2={28} strokeWidth={1.6} opacity={0.55} />
            <line x1={vbWidth / 2} y1={22} x2={vbWidth / 2} y2={34} strokeWidth={1.6} opacity={0.55} />
          </g>
        )}
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '460px 460px',
          opacity: 0.14,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 58%, rgba(2, 5, 12, 0.56) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
