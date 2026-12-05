import React from 'react';
import {
  hashSeed,
  mulberry32,
  resolveActMood,
  useFilm,
  type ActPaletteKey,
} from '../../core';

export interface SilhouetteStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly horizonY?: number;
  readonly panX?: number;
  readonly showArmy?: boolean;
  readonly children?: React.ReactNode;
}

const ARMY_SPEARS = (() => {
  const rng = mulberry32(hashSeed('silhouette-cinema-army', 77));
  return Array.from({length: 28}, (_, i) => ({
    x: 410 + i * 16 + (rng() - 0.5) * 6,
    h: 24 + rng() * 44,
    lean: (rng() - 0.5) * 7,
    alpha: Math.sin(((i + 1) / 29) * Math.PI),
  }));
})();

export const SilhouetteStage: React.FC<SilhouetteStageProps> = ({
  acts = [{frame: 1, mood: 'dusk-amber'}],
  horizonY = 0.68,
  panX = 0,
  showArmy = true,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const mood = resolveActMood(frame, acts);
  const mistShift = Math.sin(frame * 0.028) * 32;
  const sunLift = Math.sin(frame * 0.022) * 14;
  const vbWidth = portrait ? 1080 : 1920;
  const vbHeight = portrait ? 1920 : 1080;

  return (
    <div style={{position: 'relative', width, height, overflow: 'hidden', backgroundColor: mood.bgTop}}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${vbWidth} ${vbHeight}`}
        preserveAspectRatio="xMidYMid slice"
        style={{position: 'absolute', inset: 0, display: 'block'}}
      >
        <defs>
          <linearGradient id="sc-stage-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mood.bgTop} />
            <stop offset="40%" stopColor={mood.bgMid} />
            <stop offset="62%" stopColor={mood.accentSoft} />
            <stop offset="76%" stopColor={mood.bgHorizon} />
            <stop offset="100%" stopColor={mood.inkShadow} />
          </linearGradient>
          <radialGradient id="sc-stage-aura" cx="0.6" cy={horizonY} r="0.48">
            <stop offset="0%" stopColor={mood.rimLight} stopOpacity="0.82" />
            <stop offset="38%" stopColor={mood.bgHorizon} stopOpacity="0.42" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sc-stage-mist" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={mood.fog} stopOpacity="0" />
            <stop offset="30%" stopColor={mood.fog} stopOpacity="0.28" />
            <stop offset="70%" stopColor={mood.accent} stopOpacity="0.2" />
            <stop offset="100%" stopColor={mood.fog} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sc-stage-army" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={mood.bgMid} stopOpacity="0" />
            <stop offset="22%" stopColor={mood.bgMid} stopOpacity="0.72" />
            <stop offset="78%" stopColor={mood.bgMid} stopOpacity="0.72" />
            <stop offset="100%" stopColor={mood.bgMid} stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill="url(#sc-stage-sky)" />
        <rect width={vbWidth} height={vbHeight} fill="url(#sc-stage-aura)" transform={`translate(0, ${sunLift})`} />

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
        <g transform={`translate(${panX * 0.25}, 0)`}>
          <path
            d="M-120 640 L180 560 L340 605 L530 535 L710 610 L920 550 L1140 602 L1340 530 L1560 588 L1750 515 L2040 568 L2040 880 L-120 880 Z"
            fill={mood.bgMid}
            opacity={0.78}
          />
        </g>

        {showArmy && (
          <g transform={`translate(${mistShift * 0.25 + panX * 0.45}, 0)`}>
            <path d="M340 865 Q630 765 960 865 L960 920 L340 920 Z" fill="url(#sc-stage-army)" />
            {ARMY_SPEARS.map((s, idx) => (
              <g key={idx} opacity={s.alpha * 0.5}>
                <line x1={s.x} y1={840} x2={s.x + s.lean} y2={840 - s.h} stroke={mood.inkShadow} strokeWidth={2.5} />
                <ellipse cx={s.x} cy={836} rx={5.5} ry={10} fill={mood.inkShadow} />
              </g>
            ))}
          </g>
        )}

        <g transform={`translate(${panX * 0.65}, 0)`}>
          <polygon points="-80,470 290,580 510,730 -80,790" fill={mood.bgMid} />
          <polygon points="-80,680 390,770 720,910 -80,940" fill={mood.inkShadow} opacity={0.82} />
          <polygon points="2000,395 1620,545 1440,695 2000,765" fill={mood.bgMid} />
        </g>

        <g transform={`translate(${mistShift + panX * 0.8}, 0)`}>
          <ellipse cx={640} cy={745} rx={580} ry={52} fill="url(#sc-stage-mist)" />
          <ellipse cx={1120} cy={805} rx={700} ry={64} fill="url(#sc-stage-mist)" />
        </g>

        <g transform={`translate(${panX}, 0)`}>
          <polygon points="1040,840 2020,775 2020,1080 960,1080" fill={mood.inkShadow} />
          {portrait && <rect x={-120} y={1070} width={2160} height={1500} fill={mood.inkShadow} />}
          <line x1={1040} y1={840} x2={2020} y2={775} stroke={mood.accent} strokeWidth={3} opacity={0.85} />
          {children}
        </g>
        </g>
      </svg>
    </div>
  );
};
