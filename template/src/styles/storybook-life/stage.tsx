import React from 'react';
import {
  hashSeed,
  mulberry32,
  resolveActMood,
  useFilm,
  type ActPaletteKey,
} from '../../core';
import {STORYBOOK_COLORS} from './palette';

export interface StorybookStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly setting?: 'library' | 'rainy-street' | 'campus-dawn' | 'quiet-room';
  readonly children?: React.ReactNode;
}

const MOTES = (() => {
  const rng = mulberry32(hashSeed('storybook-motes', 25));
  return Array.from({length: 44}, () => ({
    x: rng() * 1920,
    y: 60 + rng() * 820,
    r: 2 + rng() * 5,
    vx: 0.4 + rng() * 0.9,
    vy: -0.3 - rng() * 0.6,
    phase: rng() * Math.PI * 2,
    alpha: 0.14 + rng() * 0.28,
  }));
})();

const RAIN_DROPS = (() => {
  const rng = mulberry32(hashSeed('storybook-rain', 99));
  return Array.from({length: 56}, () => ({
    x: rng() * 1920,
    y: rng() * 900,
    len: 28 + rng() * 38,
    speed: 14 + rng() * 12,
  }));
})();

export const StorybookStage: React.FC<StorybookStageProps> = ({
  acts = [{frame: 1, mood: 'midnight-slate'}],
  setting = 'library',
  children,
}) => {
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const mood = resolveActMood(frame, acts);
  const bgDrift = Math.sin(frame * 0.025) * 18;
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
          <linearGradient id="sb-stage-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={mood.bgTop} />
            <stop offset="55%" stopColor={mood.bgMid} />
            <stop offset="100%" stopColor={mood.bgHorizon} />
          </linearGradient>
          <radialGradient id="sb-stage-desk" cx="0.45" cy="0.3" r="0.58">
            <stop offset="0%" stopColor="#E6A154" />
            <stop offset="55%" stopColor={STORYBOOK_COLORS.deskMid} />
            <stop offset="100%" stopColor={STORYBOOK_COLORS.deskDark} />
          </radialGradient>
          <filter id="sb-stage-blur" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill="url(#sb-stage-bg)" />

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
        {setting === 'library' && (
          <>
            <g filter="url(#sb-stage-blur)" opacity={0.7} transform={`translate(${bgDrift * 0.4}, 0)`}>
              {[0, 220, 440, 1180, 1420, 1660].map((sx, idx) => (
                <g key={idx}>
                  <rect x={sx} y={60} width={195} height={740} fill="#18253A" rx={6} />
                  {[140, 280, 420, 560, 700].map((sy, r) => (
                    <g key={r}>
                      <rect x={sx + 10} y={sy} width={175} height={12} fill="#101A2B" />
                      {Array.from({length: 6}, (_, b) => (
                        <rect
                          key={b}
                          x={sx + 14 + b * 27}
                          y={sy - 68 - ((b + r) % 3) * 14}
                          width={21}
                          height={68 + ((b + r) % 3) * 14}
                          rx={2}
                          fill={b % 2 === 0 ? '#273954' : '#314666'}
                        />
                      ))}
                    </g>
                  ))}
                </g>
              ))}
            </g>
            <polygon points="0,785 1140,760 1260,1080 0,1080" fill="url(#sb-stage-desk)" />
            <polygon points="0,785 1140,760 1140,780 0,806" fill="#E8AE68" opacity={0.55} />
          </>
        )}

        {setting === 'rainy-street' && (
          <>
            <g transform={`translate(${bgDrift * 0.5}, 0)`} opacity={0.48}>
              {[80, 320, 620, 960, 1280, 1580].map((bx, i) => (
                <rect
                  key={i}
                  x={bx}
                  y={210 + (i % 3) * 55}
                  width={220}
                  height={640}
                  fill={mood.inkShadow}
                  rx={4}
                />
              ))}
            </g>
            <rect x={0} y={810} width={1920} height={270} fill="#101826" />
            <g stroke="#9BB6D6" strokeWidth={2} opacity={0.34}>
              {RAIN_DROPS.map((d, i) => {
                const ry = ((d.y + frame * d.speed) % 860 + 860) % 860;
                const rx = ((d.x - frame * 2.5) % 1920 + 1920) % 1920;
                return <line key={i} x1={rx} y1={ry} x2={rx - 10} y2={ry + d.len} />;
              })}
            </g>
          </>
        )}

        {setting === 'campus-dawn' && (
          <>
            <circle cx={1420} cy={360 + bgDrift * 0.5} r={220} fill={mood.rimLight} opacity={0.26} />
            <path d="M0 780 Q520 715 1060 770 T1920 755 L1920 1080 L0 1080 Z" fill="#2A3E4E" opacity={0.78} />
          </>
        )}

        {setting === 'quiet-room' && (
          <>
            <rect x={1180} y={140} width={440} height={360} rx={8} fill={mood.bgHorizon} opacity={0.36} />
            <rect x={0} y={780} width={1920} height={300} fill={mood.inkShadow} opacity={0.84} />
          </>
        )}

        {MOTES.map((m, i) => {
          const mx = ((m.x + frame * m.vx) % 1920 + 1920) % 1920;
          const my = ((m.y + frame * m.vy) % 860 + 860) % 860;
          return (
            <circle
              key={i}
              cx={mx}
              cy={my}
              r={m.r}
              fill={mood.rimLight}
              opacity={m.alpha * (0.65 + 0.35 * Math.sin(frame * 0.09 + m.phase))}
            />
          );
        })}

        {children}
        </g>
        {portrait && (
          <rect
            x={0}
            y={1127}
            width={1080}
            height={793}
            fill={setting === 'rainy-street' ? '#101826' : setting === 'quiet-room' ? mood.inkShadow : setting === 'campus-dawn' ? '#2A3E4E' : STORYBOOK_COLORS.deskDark}
            opacity={0.9}
          />
        )}
      </svg>
    </div>
  );
};
