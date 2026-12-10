import React from 'react';
import {staticFile} from 'remotion';
import {
  fbm1,
  hashSeed,
  mulberry32,
  parallaxOffset,
  resolveActMood,
  svgCameraTransform,
  useFilm,
  usePreloadTexture,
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
    r: 2 + rng() * 4.5,
    vx: 0.4 + rng() * 0.9,
    vy: -0.3 - rng() * 0.6,
    phase: rng() * Math.PI * 2,
    alpha: 0.14 + rng() * 0.28,
  }));
})();

const RAIN_BACK = (() => {
  const rng = mulberry32(hashSeed('storybook-rain-back', 99));
  return Array.from({length: 72}, () => ({
    x: rng() * 2160 - 120,
    y: rng() * 880,
    len: 22 + rng() * 26,
    speed: 13 + rng() * 10,
    alpha: 0.18 + rng() * 0.16,
  }));
})();

const RAIN_FRONT = (() => {
  const rng = mulberry32(hashSeed('storybook-rain-front', 143));
  return Array.from({length: 56}, () => ({
    x: rng() * 2160 - 120,
    y: rng() * 880,
    len: 42 + rng() * 46,
    speed: 22 + rng() * 14,
    alpha: 0.34 + rng() * 0.26,
  }));
})();

const TOWN_BUILDINGS = [
  {x: -160, w: 250, h: 480, roof: 'gable', lit: [1, 0, 1], color: '#221C2A', shade: '#17131E'},
  {x: 80, w: 230, h: 410, roof: 'hip', lit: [0, 1, 1], color: '#2B2130', shade: '#1D1622'},
  {x: 300, w: 280, h: 540, roof: 'gable', lit: [1, 1, 0], color: '#211B29', shade: '#16121D', awning: true},
  {x: 570, w: 240, h: 440, roof: 'flat', lit: [0, 1, 0], color: '#292131', shade: '#1B1623'},
  {x: 800, w: 290, h: 520, roof: 'gable', lit: [1, 0, 1], color: '#1F1B2B', shade: '#15121F', awning: true},
  {x: 1080, w: 260, h: 460, roof: 'hip', lit: [1, 1, 1], color: '#2C2232', shade: '#1E1724'},
  {x: 1330, w: 280, h: 550, roof: 'gable', lit: [0, 1, 1], color: '#221B2A', shade: '#16121D', awning: true},
  {x: 1600, w: 250, h: 430, roof: 'flat', lit: [1, 0, 0], color: '#292030', shade: '#1B1522'},
  {x: 1840, w: 270, h: 500, roof: 'gable', lit: [1, 1, 0], color: '#201A28', shade: '#15111C'},
] as const;

const BOOK_PALETTE = ['#3D587A', '#7E4A3D', '#4A6B5C', '#9E6E3B', '#2F435E', '#6B4256'] as const;

export const StorybookStage: React.FC<StorybookStageProps> = ({
  acts = [{frame: 1, mood: 'midnight-slate'}],
  setting = 'library',
  camera,
  children,
}) => {
  usePreloadTexture('textures/rice_paper.png');
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const mood = resolveActMood(frame, acts);
  const ambientDrift = fbm1('sb-stage-ambient', frame / 160, 2) * 14;
  const bgParallax = camera ? parallaxOffset(camera, 0.35) : ambientDrift * 0.5;
  const farParallax = bgParallax * 0.55;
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
          <radialGradient id="sb-stage-desk" cx="0.45" cy="0.28" r="0.62">
            <stop offset="0%" stopColor="#EAA95D" />
            <stop offset="52%" stopColor={STORYBOOK_COLORS.deskMid} />
            <stop offset="100%" stopColor={STORYBOOK_COLORS.deskDark} />
          </radialGradient>
          <radialGradient id="sb-rain-street-glow" cx="0.5" cy="0.35" r="0.6">
            <stop offset="0%" stopColor="#3B5478" stopOpacity="0.42" />
            <stop offset="55%" stopColor="#262840" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#141826" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sb-lamp-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#FFF0C4" stopOpacity="0.9" />
            <stop offset="32%" stopColor="#F5B65B" stopOpacity="0.44" />
            <stop offset="100%" stopColor="#F5B65B" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="sb-lamp-cone" x1="0.5" y1="0" x2="0.5" y2="1">
            <stop offset="0%" stopColor="#FFE5A3" stopOpacity="0.32" />
            <stop offset="65%" stopColor="#F0A854" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#F0A854" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="sb-asphalt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1B263B" />
            <stop offset="45%" stopColor="#141D2E" />
            <stop offset="100%" stopColor="#0E1422" />
          </linearGradient>
          <linearGradient id="sb-puddle-water" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2E4D73" stopOpacity="0.72" />
            <stop offset="55%" stopColor="#3E618C" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#1F3450" stopOpacity="0.78" />
          </linearGradient>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill="url(#sb-stage-bg)" />

        <g
          data-stage-fit={portrait ? 'portrait-fit' : 'landscape'}
          transform={portrait ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camera ? svgCameraTransform(camera, 1920, 1080) : undefined}>
            {setting === 'library' && (
              <>
                <g opacity={0.78} transform={`translate(${farParallax}, 0)`}>
                  <rect x={-320} y={-80} width={2560} height={890} fill="#141E30" />
                  <g opacity={0.45}>
                    <rect x={680} y={55} width={440} height={490} rx={12} fill="#1E304B" stroke="#2D4363" strokeWidth={8} />
                    <line x1={900} y1={55} x2={900} y2={545} stroke="#141E30" strokeWidth={10} />
                    <line x1={680} y1={285} x2={1120} y2={285} stroke="#141E30" strokeWidth={10} />
                    <circle cx={1010} cy={155} r={26} fill="#EED9A4" opacity={0.45} />
                  </g>
                </g>
                <g opacity={0.72} transform={`translate(${bgParallax}, 0)`}>
                  {[-240, 0, 230, 1180, 1420, 1660, 1900].map((sx, idx) => (
                    <g key={idx}>
                      <rect x={sx} y={32} width={206} height={776} fill="#18253A" stroke="#0F1726" strokeWidth={3} rx={6} />
                      {[144, 286, 428, 570, 712].map((sy, r) => (
                        <g key={r}>
                          <rect x={sx + 10} y={sy} width={186} height={13} fill="#0F1827" />
                          <rect x={sx + 10} y={sy} width={186} height={3} fill="#364C6D" opacity={0.5} />
                          {Array.from({length: 6}, (_, b) => {
                            const bh = 68 + ((b * 3 + r + idx) % 4) * 14;
                            const bw = 22 + ((b + idx) % 2) * 4;
                            const bookColor = BOOK_PALETTE[(b + r + idx) % BOOK_PALETTE.length];
                            return (
                              <g key={b}>
                                <rect
                                  x={sx + 15 + b * 28}
                                  y={sy - bh}
                                  width={bw}
                                  height={bh}
                                  rx={2}
                                  fill={bookColor}
                                  stroke="#101827"
                                  strokeWidth={1.5}
                                />
                                <rect x={sx + 17 + b * 28} y={sy - bh + 12} width={bw - 4} height={4} fill="#E4BA68" opacity={0.38} />
                              </g>
                            );
                          })}
                        </g>
                      ))}
                    </g>
                  ))}
                </g>
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" />
                <g stroke="#703E1A" strokeWidth={2} opacity={0.28}>
                  <line x1={-220} y1={825} x2={1060} y2={805} />
                  <line x1={-200} y1={875} x2={1110} y2={858} />
                </g>
                <polygon points="-320,785 1140,760 1140,782 -320,808" fill="#F0B76E" opacity={0.62} />
              </>
            )}

            {setting === 'rainy-street' && (
              <>
                <ellipse cx={960} cy={460} rx={980} ry={430} fill="url(#sb-rain-street-glow)" />

                {/* Distant soft misty roofline horizon */}
                <g transform={`translate(${farParallax}, 0)`} opacity={0.48}>
                  <path
                    d="M-320 790 L-320 420 L-120 350 L40 410 L210 310 L390 390 L610 295 L810 385 L1020 315 L1240 400 L1470 305 L1690 380 L1940 315 L2240 410 L2240 790 Z"
                    fill="#141828"
                  />
                </g>

                {/* Mid-ground storybook townscape with pitched roofs, illuminated windows & cafe awnings */}
                <g transform={`translate(${bgParallax}, 0)`}>
                  {TOWN_BUILDINGS.map((b, i) => {
                    const topY = 805 - b.h;
                    return (
                      <g key={i}>
                        <rect x={b.x} y={topY} width={b.w} height={b.h} fill={b.color} stroke="#100D18" strokeWidth={2.5} />
                        <rect x={b.x + b.w - 34} y={topY} width={34} height={b.h} fill={b.shade} />
                        {b.roof === 'gable' && (
                          <polygon
                            points={`${b.x - 14},${topY + 4} ${b.x + b.w * 0.5},${topY - 76} ${b.x + b.w + 14},${topY + 4}`}
                            fill="#16121F"
                            stroke="#0D0A14"
                            strokeWidth={2.5}
                          />
                        )}
                        {b.roof === 'hip' && (
                          <polygon
                            points={`${b.x - 10},${topY + 4} ${b.x + 36},${topY - 52} ${b.x + b.w - 36},${topY - 52} ${b.x + b.w + 10},${topY + 4}`}
                            fill="#181322"
                            stroke="#0D0A14"
                            strokeWidth={2.5}
                          />
                        )}
                        <rect x={b.x + b.w * 0.68} y={topY - 62} width={22} height={44} fill="#14101B" />

                        {/* Glowing warm & cool story windows with wooden mullions */}
                        {[0, 1, 2].map((row) =>
                          [0, 1].map((col) => {
                            const wx = b.x + 36 + col * (b.w * 0.44);
                            const wy = topY + 52 + row * 112;
                            const isLit = b.lit[(row + col) % 3] === 1;
                            if (wy + 72 > 760) return null;
                            return (
                              <g key={`${row}-${col}`}>
                                <rect
                                  x={wx}
                                  y={wy}
                                  width={48}
                                  height={68}
                                  rx={4}
                                  fill={isLit ? '#F3B45A' : '#293B57'}
                                  opacity={isLit ? 0.62 : 0.35}
                                  stroke="#100D18"
                                  strokeWidth={2.5}
                                />
                                <line x1={wx + 24} y1={wy} x2={wx + 24} y2={wy + 68} stroke="#191624" strokeWidth={2.5} />
                                <line x1={wx} y1={wy + 34} x2={wx + 48} y2={wy + 34} stroke="#191624" strokeWidth={2.5} />
                                <rect x={wx - 4} y={wy + 68} width={56} height={6} rx={2} fill="#15111D" />
                              </g>
                            );
                          })
                        )}

                        {'awning' in b && b.awning && (
                          <g>
                            <rect x={b.x + 24} y={668} width={b.w - 48} height={112} rx={4} fill="#F3AE52" opacity={0.22} />
                            <polygon
                              points={`${b.x + 14},660 ${b.x + b.w - 14},660 ${b.x + b.w},688 ${b.x},688`}
                              fill="#8E3B36"
                              stroke="#1D1216"
                              strokeWidth={2}
                            />
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Overhead telephone wires bridging the misty street */}
                  <path d="M-220 270 Q340 340 920 280 T2160 275" fill="none" stroke="#182030" strokeWidth={2} opacity={0.62} />
                  <path d="M-220 294 Q380 368 920 302 T2160 296" fill="none" stroke="#182030" strokeWidth={1.6} opacity={0.5} />

                  {/* Cast-iron streetlamps with warm amber cones */}
                  {[310, 960, 1610].map((lx, idx) => (
                    <g key={idx}>
                      <circle cx={lx + 24} cy={322} r={145} fill="url(#sb-lamp-halo)" opacity={0.58} />
                      <polygon
                        points={`${lx + 8},334 ${lx + 40},334 ${lx + 185},808 ${lx - 135},808`}
                        fill="url(#sb-lamp-cone)"
                      />
                      <path
                        d={`M ${lx} 808 L ${lx} 360 Q ${lx} 312 ${lx + 24} 312`}
                        fill="none"
                        stroke="#192334"
                        strokeWidth={11}
                        strokeLinecap="round"
                      />
                      <rect x={lx - 11} y={778} width={22} height={32} rx={4} fill="#151E2E" />
                      <polygon points={`${lx + 12},316 ${lx + 36},316 ${lx + 32},342 ${lx + 16},342`} fill="#FFF2C6" stroke="#1A2434" strokeWidth={2.5} />
                    </g>
                  ))}
                </g>

                {/* Sidewalk curb & wet reflective street plane */}
                <rect x={-320} y={784} width={2560} height={24} fill="#25354D" />
                <line x1={-320} y1={784} x2={2240} y2={784} stroke="#5F82AC" strokeWidth={2.5} opacity={0.6} />
                <rect x={-320} y={808} width={2560} height={380} fill="url(#sb-asphalt)" />
                <line x1={-320} y1={808} x2={2240} y2={808} stroke="#4C6B91" strokeWidth={3} opacity={0.55} />

                {/* Shimmering streetlamp reflections & organic rain puddles */}
                {[310, 960, 1610].map((lx, idx) => {
                  const shimmer = Math.sin(frame * 0.14 + idx * 1.9) * 8;
                  return (
                    <g key={idx} opacity={0.36}>
                      <ellipse cx={lx + 24 + bgParallax} cy={835} rx={68} ry={10} fill="#F6B862" />
                      <ellipse cx={lx + 18 + bgParallax + shimmer} cy={864} rx={48} ry={7} fill="#F3B05A" />
                      <ellipse cx={lx + 26 + bgParallax - shimmer * 0.6} cy={894} rx={30} ry={5} fill="#E49F4A" />
                    </g>
                  );
                })}
                {[
                  {cx: 360, cy: 842, rx: 145, ry: 17},
                  {cx: 790, cy: 856, rx: 175, ry: 19},
                  {cx: 1210, cy: 840, rx: 140, ry: 16},
                  {cx: 1580, cy: 858, rx: 165, ry: 18},
                ].map((p, idx) => (
                  <g key={idx}>
                    <ellipse cx={p.cx} cy={p.cy} rx={p.rx} ry={p.ry} fill="url(#sb-puddle-water)" />
                    <ellipse cx={p.cx} cy={p.cy} rx={p.rx - 10} ry={p.ry - 5} fill="none" stroke="#85B3E0" strokeWidth={1.6} opacity={0.42} />
                  </g>
                ))}

                {/* Distant mist rain */}
                <g stroke="#92B5DB" strokeWidth={1.5}>
                  {RAIN_BACK.map((d, i) => {
                    const ry = ((d.y + frame * d.speed) % 860 + 860) % 860;
                    const rx = ((d.x - frame * 2.2) % 2160 + 2160) % 2160 - 120;
                    return <line key={i} x1={rx} y1={ry} x2={rx - 7} y2={ry + d.len} opacity={d.alpha} />;
                  })}
                </g>
              </>
            )}

            {setting === 'campus-dawn' && (
              <>
                <circle cx={1420 + bgParallax * 0.4} cy={350} r={240} fill={mood.rimLight} opacity={0.34} />
                <g transform={`translate(${farParallax}, 0)`} opacity={0.62}>
                  <path d="M-320 780 L-320 560 L120 540 L210 470 L300 540 L640 555 L640 410 L680 330 L720 410 L720 560 L1180 545 L1460 510 L1760 560 L2240 530 L2240 780 Z" fill="#2A3E4E" />
                </g>
                <path d="M-320 780 Q520 715 1060 770 T2240 755 L2240 1180 L-320 1180 Z" fill="#223442" opacity={0.86} />
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" opacity={0.84} />
                <polygon points="-320,785 1140,760 1140,782 -320,808" fill="#F0B76E" opacity={0.55} />
              </>
            )}

            {setting === 'quiet-room' && (
              <>
                <g transform={`translate(${bgParallax * 0.5}, 0)`}>
                  <rect x={1150} y={115} width={480} height={400} rx={10} fill="#1A2B45" stroke="#362821" strokeWidth={12} />
                  <line x1={1390} y1={115} x2={1390} y2={515} stroke="#362821" strokeWidth={9} />
                  <line x1={1150} y1={315} x2={1630} y2={315} stroke="#362821" strokeWidth={9} />
                  <circle cx={1265} cy={205} r={18} fill="#FFE9AA" opacity={0.55} />
                </g>
                <rect x={-320} y={780} width={2560} height={380} fill={mood.inkShadow} opacity={0.88} />
                <polygon points="-320,785 1140,760 1260,1180 -320,1180" fill="url(#sb-stage-desk)" opacity={0.92} />
                <polygon points="-320,785 1140,760 1140,782 -320,808" fill="#F0B76E" opacity={0.58} />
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

            {setting === 'rainy-street' && (
              <g stroke="#C6E0FA" strokeWidth={2.4} strokeLinecap="round" pointerEvents="none">
                {RAIN_FRONT.map((d, i) => {
                  const ry = ((d.y + frame * d.speed) % 860 + 860) % 860;
                  const rx = ((d.x - frame * 3.4) % 2160 + 2160) % 2160 - 120;
                  return <line key={i} x1={rx} y1={ry} x2={rx - 13} y2={ry + d.len} opacity={d.alpha} />;
                })}
              </g>
            )}
          </g>
        </g>
        {portrait && (
          <rect
            x={0}
            y={1127}
            width={1080}
            height={793}
            fill={setting === 'rainy-street' ? '#0E1422' : setting === 'quiet-room' ? mood.inkShadow : setting === 'campus-dawn' ? '#223442' : STORYBOOK_COLORS.deskDark}
            opacity={0.94}
          />
        )}
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
          backgroundSize: '480px 480px',
          opacity: 0.22,
          mixBlendMode: 'soft-light',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 50% 44%, rgba(0,0,0,0) 56%, rgba(8, 12, 20, 0.42) 100%)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
};
