import React from 'react';
import {
  hashSeed,
  mulberry32,
  resolveActMood,
  useFilm,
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
  return Array.from({length: 140}, () => ({
    x: rng() * 1920,
    y: rng() * 1080,
    r: 0.9 + rng() * 1.9,
    alpha: 0.22 + rng() * 0.65,
    phase: rng() * Math.PI * 2,
    drift: 0.25 + rng() * 0.55,
  }));
})();

export const CosmicStage: React.FC<CosmicStageProps> = ({
  acts = [{frame: 1, mood: 'deep-space'}],
  showViewfinder = true,
  driftSpeed = 1,
  camera,
  children,
}) => {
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
          <radialGradient id="sf-stage-bg" cx="0.5" cy="0.52" r="0.68">
            <stop offset="0%" stopColor={mood.bgHorizon} stopOpacity="0.85" />
            <stop offset="55%" stopColor={mood.bgMid} />
            <stop offset="100%" stopColor={mood.bgTop} />
          </radialGradient>
          <radialGradient id="sf-stage-nebula" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor={mood.fog} stopOpacity="0.16" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill="url(#sf-stage-bg)" />
        <ellipse
          cx={portrait ? 540 + nebShift * 0.6 : 920 + nebShift}
          cy={portrait ? 860 : 520}
          rx={portrait ? 520 : 780}
          ry={portrait ? 480 : 340}
          fill="url(#sf-stage-nebula)"
        />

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

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camTransform}>{children}</g>
        </g>

        {showViewfinder && (
          <g stroke="rgba(255,255,255,0.28)" strokeWidth={2} fill="none">
            <polyline points="36,84 36,36 84,36" />
            <polyline points={`${vbWidth - 84},36 ${vbWidth - 36},36 ${vbWidth - 36},84`} />
            <polyline points={`36,${vbHeight - 84} 36,${vbHeight - 36} 84,${vbHeight - 36}`} />
            <polyline points={`${vbWidth - 84},${vbHeight - 36} ${vbWidth - 36},${vbHeight - 36} ${vbWidth - 36},${vbHeight - 84}`} />
          </g>
        )}
      </svg>
    </div>
  );
};
