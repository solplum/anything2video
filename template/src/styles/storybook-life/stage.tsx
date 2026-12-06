import React from 'react';
import {
  fbm1,
  hashSeed,
  mulberry32,
  parallaxOffset,
  resolveActMood,
  svgCameraTransform,
  useFilm,
  type ActPaletteKey,
  type CameraState,
} from '../../core';
import {STORYBOOK_COLORS} from './palette';

export interface StorybookStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly setting?: 'library' | 'rainy-street' | 'campus-dawn' | 'quiet-room';
  readonly camera?: CameraState;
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
  return Array.from({length: 64}, () => ({
    x: rng() * 2100 - 90,
    y: rng() * 900,
    len: 28 + rng() * 38,
    speed: 16 + rng() * 14,
  }));
})();

export const StorybookStage: React.FC<StorybookStageProps> = ({
  acts = [{frame: 1, mood: 'midnight-slate'}],
  setting = 'library',
  camera,
  children,
}) => {
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const mood = resolveActMood(frame, acts);
  const ambientDrift = fbm1('sb-stage-ambient', frame / 160, 2) * 14;
  const bgParallax = camera ? parallaxOffset(camera, 0.35) : ambientDrift * 0.5;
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
        </defs>

        <rect width={vbWidth} height={vbHeight} fill="url(#sb-stage-bg)" />

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camera ? svgCameraTransform(camera, 1920, 1080) : undefined}>
            {setting === 'library' && (
              <>
                <g opacity={0.55} transform={`translate(${bgParallax}, 0)`}>
                  {[-240, 0, 220, 440, 1180, 1420, 1660, 1900].map((sx, idx) => (
                    <g key={idx}>
                      <rect x={sx} y={40} width={195} height={760} fill="#18253A" rx={6} />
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
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" />
                <polygon points="-320,785 1140,760 1140,780 -320,806" fill="#E8AE68" opacity={0.55} />
              </>
            )}

            {setting === 'rainy-street' && (
              <>
                <g transform={`translate(${bgParallax}, 0)`} opacity={0.54}>
                  {[-180, 80, 320, 620, 960, 1280, 1580, 1880].map((bx, i) => (
                    <g key={i}>
                      <rect
                        x={bx}
                        y={200 + (i % 3) * 55}
                        width={220}
                        height={640}
                        fill={mood.inkShadow}
                        rx={4}
                      />
                      <rect
                        x={bx + 42}
                        y={300 + (i % 3) * 55}
                        width={42}
                        height={54}
                        rx={3}
                        fill="#45658E"
                        opacity={0.28}
                      />
                      <rect
                        x={bx + 126}
                        y={360 + (i % 2) * 55}
                        width={42}
                        height={54}
                        rx={3}
                        fill="#D49A56"
                        opacity={i % 2 === 0 ? 0.24 : 0.12}
                      />
                    </g>
                  ))}
                  {[360, 960, 1560].map((lx, idx) => (
                    <g key={idx} opacity={0.42}>
                      <line x1={lx} y1={340} x2={lx} y2={815} stroke="#1B283A" strokeWidth={10} />
                      <circle cx={lx} cy={340} r={14} fill="#FFE2A8" />
                      <polygon points={`${lx - 18},352 ${lx + 18},352 ${lx + 120},820 ${lx - 120},820`} fill="#FFE2A8" opacity={0.14} />
                    </g>
                  ))}
                </g>
                <rect x={-320} y={810} width={2560} height={380} fill="#101826" />
                <line x1={-320} y1={812} x2={2240} y2={812} stroke="#4C6B91" strokeWidth={3} opacity={0.55} />
                {[320, 740, 1140, 1540].map((px, idx) => (
                  <ellipse
                    key={idx}
                    cx={px}
                    cy={844 + (idx % 2) * 14}
                    rx={125 + (idx % 2) * 35}
                    ry={16}
                    fill="#34567A"
                    opacity={0.42}
                  />
                ))}
                <g stroke="#A6C4E6" strokeWidth={2} opacity={0.38}>
                  {RAIN_DROPS.map((d, i) => {
                    const ry = ((d.y + frame * d.speed) % 860 + 860) % 860;
                    const rx = ((d.x - frame * 2.8) % 2100 + 2100) % 2100 - 90;
                    return <line key={i} x1={rx} y1={ry} x2={rx - 10} y2={ry + d.len} />;
                  })}
                </g>
              </>
            )}

            {setting === 'campus-dawn' && (
              <>
                <circle cx={1420 + bgParallax * 0.4} cy={350} r={220} fill={mood.rimLight} opacity={0.28} />
                <path d="M-320 780 Q520 715 1060 770 T2240 755 L2240 1180 L-320 1180 Z" fill="#2A3E4E" opacity={0.82} />
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" opacity={0.72} />
              </>
            )}

            {setting === 'quiet-room' && (
              <>
                <rect x={1180 + bgParallax * 0.5} y={140} width={440} height={360} rx={8} fill={mood.bgHorizon} opacity={0.36} />
                <rect x={-320} y={780} width={2560} height={380} fill={mood.inkShadow} opacity={0.86} />
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" opacity={0.85} />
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
