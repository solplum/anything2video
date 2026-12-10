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

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface SilhouetteStageProps {
  readonly acts?: readonly ActPaletteKey[];
  readonly horizonY?: number;
  readonly panX?: number;
  readonly camera?: CameraState;
  readonly showArmy?: boolean;
  readonly nativeCoords?: boolean;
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
  camera,
  showArmy = true,
  nativeCoords = false,
  children,
}) => {
  usePreloadTexture('textures/dust.png');
  const uid = safeId(React.useId());
  const skyId = `sc-stage-sky-${uid}`;
  const auraId = `sc-stage-aura-${uid}`;
  const mistId = `sc-stage-mist-${uid}`;
  const armyId = `sc-stage-army-${uid}`;
  const smokeId = `sc-stage-smoke-${uid}`;

  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const usePortraitSlot = portrait && !nativeCoords;
  const camW = portrait && nativeCoords ? 1080 : 1920;
  const camH = portrait && nativeCoords ? 1920 : 1080;
  const mood = resolveActMood(frame, acts);
  const mistDrift = fbm1('sc-stage-mist', frame / 150, 2) * 34;
  const sunLift = fbm1('sc-stage-sun', frame / 180, 2) * 12;
  const vbWidth = portrait ? 1080 : 1920;
  const vbHeight = portrait ? 1920 : 1080;

  const camShiftFar = camera ? parallaxOffset(camera, 0.22) : panX * 0.25;
  const camShiftArmy = camera ? parallaxOffset(camera, 0.42) : panX * 0.45;
  const camShiftMid = camera ? parallaxOffset(camera, 0.65) : panX * 0.65;
  const camShiftMist = camera ? parallaxOffset(camera, 0.8) : panX * 0.8;
  const fgOffset = camera ? 0 : panX;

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
          <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={mood.bgTop} />
            <stop offset="36%" stopColor={mood.bgMid} />
            <stop offset="60%" stopColor={mood.accentSoft} />
            <stop offset="76%" stopColor={mood.bgHorizon} />
            <stop offset="100%" stopColor={mood.inkShadow} />
          </linearGradient>
          <radialGradient id={auraId} cx="0.46" cy={horizonY} r="0.58">
            <stop offset="0%" stopColor={mood.rimLight} stopOpacity="0.86" />
            <stop offset="36%" stopColor={mood.bgHorizon} stopOpacity="0.46" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={mistId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={mood.fog} stopOpacity="0" />
            <stop offset="28%" stopColor={mood.fog} stopOpacity="0.24" />
            <stop offset="68%" stopColor={mood.accent} stopOpacity="0.18" />
            <stop offset="100%" stopColor={mood.fog} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={smokeId} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor={mood.bgHorizon} stopOpacity="0.34" />
            <stop offset="48%" stopColor={mood.bgMid} stopOpacity="0.22" />
            <stop offset="100%" stopColor={mood.bgTop} stopOpacity="0" />
          </linearGradient>
          <linearGradient id={armyId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={mood.bgMid} stopOpacity="0" />
            <stop offset="22%" stopColor={mood.bgMid} stopOpacity="0.72" />
            <stop offset="78%" stopColor={mood.bgMid} stopOpacity="0.72" />
            <stop offset="100%" stopColor={mood.bgMid} stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width={vbWidth} height={vbHeight} fill={`url(#${skyId})`} />
        <rect width={vbWidth} height={vbHeight} fill={`url(#${auraId})`} transform={`translate(0, ${sunLift})`} />

        <g
          data-stage-fit={usePortraitSlot ? 'portrait-fit' : portrait ? 'portrait-native' : 'landscape'}
          transform={usePortraitSlot ? 'translate(0, 520) scale(0.5625)' : undefined}
        >
          <g transform={camera ? svgCameraTransform(camera, camW, camH) : undefined}>
            <g transform={`translate(${camShiftFar}, 0)`}>
              <path
                d="M-360 660 L-110 578 L45 604 L185 524 L310 568 L445 496 L590 562 L740 508 L895 574 L1065 512 L1230 572 L1390 486 L1540 554 L1735 492 L1920 558 L2280 540 L2280 960 L-360 960 Z"
                fill={mood.bgMid}
                opacity={0.62}
              />
              <path
                d="M1366 492 L1372 454 L1404 454 L1410 492 Z M1370 454 V444 H1380 V454 M1396 454 V444 H1406 V454"
                fill={mood.bgMid}
                opacity={0.78}
              />
            </g>

            <g transform={`translate(${mistDrift * 0.4 + camShiftArmy * 0.7}, 0)`}>
              <path
                d="M140 880 C180 760 280 680 250 560 C230 470 330 420 420 520 C490 610 450 740 510 880 Z"
                fill={`url(#${smokeId})`}
                opacity={0.7}
              />
              <path
                d="M660 880 C710 730 840 660 820 510 C800 410 920 380 995 490 C1050 580 1005 730 1060 880 Z"
                fill={`url(#${smokeId})`}
                opacity={0.65}
              />
            </g>

            {showArmy && (
              <g transform={`translate(${mistDrift * 0.25 + camShiftArmy}, 0)`}>
                <path d="M340 865 Q630 765 960 865 L960 920 L340 920 Z" fill={`url(#${armyId})`} />
                {ARMY_SPEARS.map((s, idx) => (
                  <g key={idx} opacity={s.alpha * 0.55}>
                    <line x1={s.x} y1={840} x2={s.x + s.lean} y2={840 - s.h} stroke={mood.inkShadow} strokeWidth={2.5} />
                    <ellipse cx={s.x} cy={836} rx={5.5} ry={10} fill={mood.inkShadow} />
                  </g>
                ))}
              </g>
            )}

            <g transform={`translate(${camShiftMid}, 0)`}>
              <path
                d="M-300 458 L-90 508 L75 495 L220 554 L365 628 L525 736 L-300 810 Z"
                fill={mood.bgMid}
              />
              <path
                d="M-300 662 L-80 695 L140 725 L385 772 L735 918 L-300 960 Z"
                fill={mood.inkShadow}
                opacity={0.86}
              />
              <path
                d="M2260 392 L2010 448 L1845 486 L1670 538 L1510 618 L1420 704 L2260 778 Z"
                fill={mood.bgMid}
              />
            </g>

            <g transform={`translate(${mistDrift + camShiftMist}, 0)`}>
              <path
                d="M-120 755 Q340 712 760 748 T1620 735 L1620 825 Q1120 845 640 812 T-120 825 Z"
                fill={`url(#${mistId})`}
                opacity={0.75}
              />
            </g>

            <g transform={`translate(${fgOffset}, 0)`}>
              <path
                d="M-280 828 L45 832 L165 824 L310 838 L465 836 L555 852 L595 1180 L-280 1180 Z"
                fill={mood.inkShadow}
              />
              <path
                d="M936 854 L1035 842 L1135 844 L1235 834 L1235 802 L1295 802 L1295 826 L1365 826 L1365 796 L1435 796 L1435 818 L1535 814 L1675 798 L1890 784 L2240 772 L2240 1240 L860 1240 Z"
                fill={mood.inkShadow}
              />
              <path
                d="M520 905 L655 922 L765 934 L868 912 L940 895 L940 1240 L520 1240 Z"
                fill={mood.inkShadow}
              />
              {portrait && <rect x={-280} y={1070} width={2560} height={1500} fill={mood.inkShadow} />}
              <path
                d="M-280 828 L45 832 L165 824 L310 838 L465 836 L555 852"
                fill="none"
                stroke={mood.accent}
                strokeWidth={2.4}
                opacity={0.62}
              />
              <path
                d="M936 854 L1035 842 L1135 844 L1235 834 L1235 802 L1295 802 L1295 826 L1365 826 L1365 796 L1435 796 L1435 818 L1535 814 L1675 798"
                fill="none"
                stroke={mood.rimLight}
                strokeWidth={2.8}
                opacity={0.78}
              />
              {[985, 1002, 1020, 1142, 1158].map((rx, idx) => (
                <path
                  key={idx}
                  d={`M${rx} 846 Q${rx - 14 - (idx % 2) * 8} ${804 - idx * 3} ${rx - 28} ${776 - (idx % 3) * 10}`}
                  fill="none"
                  stroke={mood.inkShadow}
                  strokeWidth={2.4}
                  strokeLinecap="round"
                />
              ))}
              {children}
            </g>
          </g>
        </g>
      </svg>

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.08,
          mixBlendMode: 'screen',
        }}
      />
    </div>
  );
};
