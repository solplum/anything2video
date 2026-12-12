import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  FONT_SERIF,
  ManifestBuilder,
  SPRING,
  anticipateOvershoot,
  bentoLayoutInterpolate,
  chromaticShiftOffsets,
  clamp01,
  evalAccordionWeights,
  evalBeatPulse,
  evalBeatSegment,
  hitstopWarp,
  irisBladeTransforms,
  laggedWave,
  morphRing,
  pickBeatBoundaries,
  pickBeatHitFrame,
  ringToSvgPath,
  seg,
  shockwaveRing,
  shutterSamples,
  slotRollValue,
  specularSweepX,
  splitPaneRects,
  springImpulse,
  springTo,
  useFilm,
  velocityStretch,
  wavefrontCascade,
  type BeatCueKind,
  type BeatGrid,
  type LayoutRect,
  type Vec2,
} from '../../core';
import {
  PrismMediaPlate,
  assertUniqueAudibleVideoSlots,
  resolvePrismMedia,
  type PrismMediaSlot,
} from './media';
import {PRISM_COLORS, type PrismPolarity} from './palette';

export function resolveBentoHitFrame(
  startFrame: number,
  endFrame: number,
  beatGrid?: BeatGrid | null,
): number {
  if (!beatGrid) {
    return startFrame + Math.round((endFrame - startFrame) * 0.56);
  }
  return pickBeatHitFrame(beatGrid, startFrame, endFrame, 0.56, {kind: 'auto'}).frame;
}

export function getMatchCutBoundaries(
  startFrame: number,
  endFrame: number,
  count = DEFAULT_MATCH_BEATS.length,
  beatGrid?: BeatGrid | null,
  kind: BeatCueKind | 'auto' = 'auto',
): number[] {
  const {boundaries} = pickBeatBoundaries(beatGrid, startFrame, endFrame, count, {kind});
  ManifestBuilder.recordShotSequence(boundaries, endFrame);
  return [...boundaries];
}

function regularPolygonRing(cx: number, cy: number, r: number, sides: number, rotDeg = -90): Vec2[] {
  return Array.from({length: sides}, (_, i) => {
    const a = ((rotDeg + (360 * i) / sides) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
}

function starPolygonRing(cx: number, cy: number, outerR: number, innerR: number, points: number): Vec2[] {
  return Array.from({length: points * 2}, (_, i) => {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = ((-90 + (180 * i) / points) * Math.PI) / 180;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const;
  });
}

export interface ApertureIntroOverlayProps {
  startFrame: number;
  endFrame: number;
  teaserLabel?: string;
  logoMedia?: PrismMediaSlot;
  beatSync?: boolean;
}

/**
 * Optical C-accent opener: gunmetal housing + clipped champagne rim sweep + 8-blade mechanical camera iris reveal.
 */
export const ApertureIntroOverlay: React.FC<ApertureIntroOverlayProps> = ({
  startFrame,
  endFrame,
  teaserLabel = 'BEYOND LIGHT',
  logoMedia,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  if (logoMedia) resolvePrismMedia(assetsManifest, logoMedia, fps);
  if (frame < startFrame || frame > endFrame) return null;

  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const cx = width * 0.5;
  const cy = safeBottom * 0.5;
  const minDim = Math.min(width, safeBottom);
  const radius = Math.round(minDim * 0.24);

  const useGrid = beatSync ? time.beatGrid : null;
  const w1Lo = startFrame + Math.min(6, Math.floor(span * 0.15));
  const w1Hi = Math.max(w1Lo, Math.min(startFrame + 28, endFrame - Math.min(14, Math.floor(span * 0.35))));
  const stage1Hit = useGrid
    ? pickBeatHitFrame(useGrid, w1Lo, w1Hi, 0.45, {kind: 'beat', marginFrames: 0}).frame - startFrame
    : Math.min(16, Math.max(1, Math.floor(span * 0.3)));
  const w2Lo = Math.min(endFrame, startFrame + stage1Hit + Math.min(10, Math.max(1, Math.floor(span * 0.2))));
  const w2Hi = Math.max(w2Lo, Math.min(endFrame, endFrame - Math.min(6, Math.floor(span * 0.1))));
  const stage2Hit = useGrid
    ? pickBeatHitFrame(useGrid, w2Lo, w2Hi, 0.55, {kind: 'beat', marginFrames: 0}).frame - startFrame
    : Math.min(33, Math.max(stage1Hit + 2, Math.floor(span * 0.62)));

  const stage1 = EASE.emphasizedDecel(seg(local, stage1Hit, stage1Hit + 14)) * 0.44;
  const stage2 = EASE.emphasizedDecel(seg(local, stage2Hit, stage2Hit + 15)) * 0.56;
  const recoil1 = springImpulse(local, stage1Hit + 1, {amp: 0.045, f: 4.5, zeta: 0.45});
  const recoil2 = springImpulse(local, stage2Hit + 1, {amp: 0.055, f: 4.2, zeta: 0.42});
  const irisOpen = clamp01(stage1 + stage2 + recoil1 + recoil2);

  const blades = irisBladeTransforms(irisOpen, 8, cx, cy, radius);
  const rimSweep = specularSweepX(local, 2, 20, radius * 2.2);
  const labelAlpha = EASE.emphasizedDecel(seg(local, 6, 18)) * (1 - EASE.emphasizedAccel(seg(local, 40, 52)));
  const fadeOut = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 8, endFrame));
  const logoSize = Math.round(radius * 1.48);

  return (
    <div style={{position: 'absolute', inset: 0, opacity: fadeOut}}>
      {logoMedia && (
        <div
          style={{
            position: 'absolute',
            left: cx - logoSize * 0.5,
            top: cy - logoSize * 0.5,
            width: logoSize,
            height: logoSize,
            borderRadius: logoSize * 0.5,
            overflow: 'hidden',
            opacity: clamp01(0.18 + irisOpen * 0.82),
          }}
        >
          <PrismMediaPlate
            slot={{...logoMedia, frame: logoMedia.frame ?? 'logo-plate', fit: logoMedia.fit ?? 'contain'}}
            width={logoSize}
            height={logoSize}
            radius={logoSize * 0.5}
            zoomProgress={irisOpen}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        </div>
      )}
      <svg width={width} height={safeBottom} viewBox={`0 0 ${width} ${safeBottom}`} style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="prism-iris-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={PRISM_COLORS.goldHot} stopOpacity="0.95" />
            <stop offset="35%" stopColor={PRISM_COLORS.gold} stopOpacity="0.58" />
            <stop offset="72%" stopColor={PRISM_COLORS.sapphire} stopOpacity="0.28" />
            <stop offset="100%" stopColor={PRISM_COLORS.obsidian} stopOpacity="0" />
          </radialGradient>
          <linearGradient id="prism-rim-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={PRISM_COLORS.goldHot} stopOpacity="0" />
            <stop offset="50%" stopColor={PRISM_COLORS.goldHot} stopOpacity="0.3" />
            <stop offset="100%" stopColor={PRISM_COLORS.goldHot} stopOpacity="0" />
          </linearGradient>
          <clipPath id="prism-iris-clip">
            <circle cx={cx} cy={cy} r={radius - 3} />
          </clipPath>
        </defs>

        <circle cx={cx} cy={cy} r={radius * 0.96} fill="url(#prism-iris-core)" />
        <circle cx={cx} cy={cy} r={radius * 0.72} fill="none" stroke={PRISM_COLORS.sapphireHot} strokeWidth={1.5} opacity={0.55} />
        <circle cx={cx} cy={cy} r={radius * 0.52} fill="none" stroke={PRISM_COLORS.gold} strokeWidth={2} opacity={0.78} />

        <g clipPath="url(#prism-iris-clip)">
          {blades.map((b) => (
            <polygon
              key={b.index}
              points={b.points}
              fill={b.index % 2 === 0 ? '#11151f' : '#171c29'}
              stroke="#344056"
              strokeWidth={1.8}
            />
          ))}
          {rimSweep.active && (
            <rect
              x={cx - radius + rimSweep.x}
              y={cy - radius}
              width={radius * 0.7}
              height={radius * 2}
              fill="url(#prism-rim-grad)"
              opacity={rimSweep.alpha}
            />
          )}
        </g>

        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#3c475d" strokeWidth={4} />
        <circle cx={cx} cy={cy} r={radius + 20} fill="none" stroke="rgba(245,190,107,0.34)" strokeWidth={1.5} />
        {Array.from({length: 36}, (_, i) => {
          const a = (i * 10 * Math.PI) / 180;
          const r0 = radius + 8;
          const r1 = i % 3 === 0 ? radius + 22 : radius + 16;
          return (
            <line
              key={i}
              x1={cx + Math.cos(a) * r0}
              y1={cy + Math.sin(a) * r0}
              x2={cx + Math.cos(a) * r1}
              y2={cy + Math.sin(a) * r1}
              stroke={i % 3 === 0 ? PRISM_COLORS.gold : PRISM_COLORS.mutedDark}
              strokeWidth={i % 3 === 0 ? 2 : 1}
              opacity={0.78}
            />
          );
        })}
      </svg>

      <div
        style={{
          position: 'absolute',
          left: 48,
          right: 48,
          top: cy + radius + 40,
          textAlign: 'center',
          fontFamily: FONT_SERIF,
          fontSize: width < safeBottom ? 34 : 42,
          fontWeight: 600,
          letterSpacing: '0.42em',
          color: PRISM_COLORS.goldHot,
          opacity: labelAlpha,
        }}
      >
        {teaserLabel}
      </div>
    </div>
  );
};

export interface ChromaticSlamTitleProps {
  startFrame: number;
  endFrame: number;
  title: string;
  subtitle?: string;
  backdropMedia?: PrismMediaSlot;
  slamFrame?: number;
  beatSync?: boolean;
}

/**
 * B-backbone hero slam with shutterSamples motion echoes, diagonal prism beam, and RGB chromatic aberration.
 */
export const ChromaticSlamTitle: React.FC<ChromaticSlamTitleProps> = ({
  startFrame,
  endFrame,
  title,
  subtitle = 'NEXT-GEN LAUNCH // 2026',
  backdropMedia,
  slamFrame,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  if (backdropMedia) resolvePrismMedia(assetsManifest, backdropMedia, fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = width < safeBottom;
  const useGrid = beatSync ? time.beatGrid : null;
  const onsetFrame =
    slamFrame ??
    (useGrid
      ? pickBeatHitFrame(useGrid, startFrame, Math.min(endFrame, startFrame + 24), 0.15, {
          kind: 'auto',
          marginFrames: 0,
        }).frame
      : startFrame + 2);
  const pulseState = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 8})
    : null;
  const beatPulse = pulseState?.pulse ?? 0;

  const evalX = (f: number) => width * 0.5 - (1 - springTo(f, onsetFrame, 0, 1, SPRING.stamp)) * (width * 0.36);
  const samples = shutterSamples(frame, {shutterAngle: 220, samples: 5});
  const chroma = chromaticShiftOffsets(
    9 * (1 - EASE.emphasizedDecel(seg(frame, onsetFrame + 1, onsetFrame + 20))) + beatPulse * 3.5,
    -12,
  );
  const slashProg = EASE.emphasizedDecel(seg(frame, startFrame, Math.max(startFrame + 8, onsetFrame + 14)));
  const subAlpha = EASE.emphasizedDecel(seg(frame, onsetFrame + 6, onsetFrame + 18));
  const fadeOut = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));

  const baseTitleSize = isPortrait ? 100 : 164;
  const fittedSize = Math.floor((width * 0.76) / Math.max(1, title.length * 0.84));
  const titleSize = Math.max(40, Math.min(baseTitleSize, fittedSize));
  const titleTracking = title.length > 10 ? '0.04em' : '0.08em';
  const titleTop = safeBottom * 0.5 - titleSize * 0.62;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: fadeOut}}>
      {backdropMedia && (
        <div style={{position: 'absolute', inset: 0, opacity: 0.42 + beatPulse * 0.12}}>
          <PrismMediaPlate
            slot={{...backdropMedia, scrim: backdropMedia.scrim ?? 0.72}}
            width={width}
            height={safeBottom}
            radius={0}
            beatPulse={beatPulse}
            zoomProgress={seg(frame, startFrame, endFrame)}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        </div>
      )}
      <div
        style={{
          position: 'absolute',
          left: -width * 0.15,
          top: safeBottom * 0.44,
          width: width * 1.35 * slashProg,
          height: isPortrait ? 12 : 16,
          background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt}, ${PRISM_COLORS.lime}, ${PRISM_COLORS.magenta})`,
          transform: 'rotate(-13deg)',
          opacity: 0.84 + beatPulse * 0.16,
        }}
      />

      {samples.map((s, idx) => {
        const sx = evalX(s.frame);
        const isHead = idx === samples.length - 1;
        return (
          <div
            key={idx}
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              top: titleTop,
              textAlign: 'center',
              transform: `translateX(${(sx - width * 0.5).toFixed(1)}px)`,
              opacity: isHead ? 1 : s.weight * 0.42,
            }}
          >
            {isHead ? (
              <div style={{position: 'relative', display: 'inline-block', whiteSpace: 'nowrap'}}>
                <span
                  style={{
                    position: 'absolute',
                    left: chroma.rx,
                    top: chroma.ry,
                    fontFamily: FONT_NUM,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.magenta,
                    opacity: 0.72,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span
                  style={{
                    position: 'absolute',
                    left: chroma.bx,
                    top: chroma.by,
                    fontFamily: FONT_NUM,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.lime,
                    opacity: 0.72,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span
                  style={{
                    position: 'relative',
                    fontFamily: FONT_NUM,
                    fontSize: titleSize,
                    fontWeight: 900,
                    letterSpacing: titleTracking,
                    color: PRISM_COLORS.white,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
              </div>
            ) : (
              <span
                style={{
                  fontFamily: FONT_NUM,
                  fontSize: titleSize,
                  fontWeight: 900,
                  letterSpacing: titleTracking,
                  color: PRISM_COLORS.lime,
                  whiteSpace: 'nowrap',
                }}
              >
                {title}
              </span>
            )}
          </div>
        );
      })}

      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 40,
          top: titleTop + titleSize + 36,
          textAlign: 'center',
          fontFamily: FONT_MONO,
          fontSize: isPortrait ? 18 : 22,
          letterSpacing: '0.28em',
          color: PRISM_COLORS.lime,
          opacity: subAlpha,
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};

export interface AccordionSplitStageProps {
  startFrame: number;
  endFrame: number;
  kpiValue?: number;
  kpiUnit?: string;
  kpiCaption?: string;
  specRows?: ReadonlyArray<{label: string; value: string}>;
  latencyLabel?: string;
  paneMedia?: readonly [PrismMediaSlot | undefined, PrismMediaSlot | undefined, PrismMediaSlot | undefined];
  paneTitles?: readonly [string?, string?, string?];
  paneFooter?: string;
  weightPresets?: readonly (readonly [number, number, number])[];
  beatSync?: boolean;
}

const DEFAULT_ACCORDION_PRESETS: readonly (readonly [number, number, number])[] = [
  [1.05, 2.0, 1.15],
  [1.5, 1.7, 1.0],
  [1.08, 2.42, 0.85],
  [1.26, 1.87, 1.53],
];

/**
 * Fused B+A+C dynamic 3-pane accordion split-screen:
 * - Pane 1 (Acid Lime): rolling KPI + optional media preview + staggered equalizer
 * - Pane 2 (Obsidian): real media showcase or morphing chromatic crystal + specular sheen + 16-bar beat spectrum
 * - Pane 3 (Chalk Editorial): crisp spec table + optional framed screenshot + machined toggle
 * Adapts automatically between horizontal (16:9) and vertical (9:16).
 */
export const AccordionSplitStage: React.FC<AccordionSplitStageProps> = ({
  startFrame,
  endFrame,
  kpiValue = 10.4,
  kpiUnit = '×',
  kpiCaption = '实测吞吐跃升',
  specRows = [
    {label: 'PIPELINE', value: '4K HDR'},
    {label: 'SYNC LOCK', value: '0.4ms'},
    {label: 'COLOR DEPTH', value: '12-BIT'},
  ],
  latencyLabel = 'ZERO-JITTER CLOCK',
  paneMedia,
  paneTitles,
  paneFooter = 'PROGRAMMATIC RENDER',
  weightPresets = DEFAULT_ACCORDION_PRESETS,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, aspect, time, assetsManifest} = useFilm();
  const pane0Media = paneMedia?.[0];
  const pane1Media = paneMedia?.[1];
  const pane2Media = paneMedia?.[2];
  assertUniqueAudibleVideoSlots(assetsManifest, [pane0Media, pane1Media, pane2Media], fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = aspect === '9:16' || width < safeBottom;
  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const useGrid = beatSync ? time.beatGrid : null;

  let weights: number[];
  if (useGrid) {
    weights = evalAccordionWeights(frame, startFrame, endFrame, weightPresets, useGrid, {
      kind: 'auto',
      transitionFrames: 10,
    }).weights;
  } else {
    const wPhase1 = EASE.emphasizedDecel(seg(local, 4, Math.min(28, span * 0.25)));
    const wPhase2 = EASE.emphasizedDecel(seg(local, span * 0.3, span * 0.55));
    const wPhase3 = EASE.emphasizedDecel(seg(local, span * 0.62, span * 0.86));
    weights = [
      1.05 + 0.45 * wPhase1 - 0.42 * wPhase2 + 0.18 * wPhase3,
      2.0 - 0.3 * wPhase1 + 0.72 * wPhase2 - 0.55 * wPhase3,
      1.15 - 0.15 * wPhase1 - 0.3 * wPhase2 + 0.68 * wPhase3,
    ];
  }

  const beatPulse = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 9}).pulse
    : 0;
  const toggleHitLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.34, {kind: 'auto'}).frame - startFrame
    : Math.round(span * 0.34);
  const sheenHitLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.22, {kind: 'beat'}).frame - startFrame
    : Math.round(span * 0.2);

  const padX = isPortrait ? 44 : 64;
  const topY = isPortrait ? 86 : 74;
  const padB = isPortrait ? 44 : 52;
  const bounds: LayoutRect = {
    x: padX,
    y: topY,
    w: width - padX * 2,
    h: safeBottom - topY - padB,
    r: 22,
  };
  const panes = splitPaneRects(weights, bounds, isPortrait ? 16 : 18, isPortrait ? 'vertical' : 'horizontal');

  const kpiRoll = slotRollValue(kpiValue, seg(local, 8, Math.max(24, span * 0.42)));
  const toggleOn = anticipateOvershoot(local, toggleHitLocal, Math.max(toggleHitLocal + 12, Math.round(span * 0.55)), {
    pullback: 0.14,
    springCfg: SPRING.bouncy,
  });

  const crystalRadius = Math.min(panes[1].w, panes[1].h) * (isPortrait ? 0.27 : 0.28);
  const triRing = regularPolygonRing(0, 0, crystalRadius * 0.96, 3, -90);
  const hexRing = regularPolygonRing(0, 0, crystalRadius, 6, -90);
  const starRing = starPolygonRing(0, 0, crystalRadius * 1.12, crystalRadius * 0.52, 8);
  const half = span * 0.5;
  const activeCrystal =
    local < half
      ? morphRing(triRing, hexRing, EASE.emphasizedDecel(seg(local, 6, half - 4)), {count: 64, arcRad: 0.38})
      : morphRing(hexRing, starRing, EASE.emphasizedDecel(seg(local, half, span - 14)), {count: 64, arcRad: -0.35});
  const paneChroma = chromaticShiftOffsets(5.5 + 2.5 * Math.sin(local * 0.35) + beatPulse * 4, local * 5);
  const sheen = specularSweepX(local, sheenHitLocal, 28, panes[1].w);

  const enterOpacity = EASE.emphasizedDecel(seg(local, 0, 10));
  const exitOpacity = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));

  const pane1ShowcaseTop = isPortrait ? 56 : 62;
  const pane1SpectrumReserve = isPortrait ? 82 : 108;
  const pane1ShowcaseW = Math.max(40, Math.round(panes[1].w - 48));
  const pane1ShowcaseH = Math.max(40, Math.round(panes[1].h - pane1ShowcaseTop - pane1SpectrumReserve));
  const pane0MediaH = Math.max(40, Math.round(isPortrait ? Math.min(132, panes[0].h - 44) : Math.min(180, panes[0].h * 0.24)));
  const pane0MediaW = Math.max(40, Math.round(isPortrait ? Math.min(236, pane0MediaH * 1.65) : panes[0].w - 68));
  const pane2MediaH = Math.max(40, Math.round(isPortrait ? Math.max(76, Math.min(120, panes[2].h - 108)) : Math.min(188, panes[2].h * 0.26)));
  const pane2MediaW = Math.max(40, Math.round(isPortrait ? Math.min(220, pane2MediaH * 1.65) : panes[2].w - 68));

  return (
    <div style={{position: 'absolute', inset: 0, opacity: enterOpacity * exitOpacity}}>
      {/* Pane 1: Acid Lime Metric Accent */}
      <div
        style={{
          position: 'absolute',
          left: panes[0].x,
          top: panes[0].y,
          width: panes[0].w,
          height: panes[0].h,
          borderRadius: panes[0].r,
          backgroundColor: PRISM_COLORS.lime,
          padding: isPortrait ? '22px 28px' : '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: isPortrait ? 'row' : 'column',
          alignItems: isPortrait ? 'center' : 'stretch',
          justifyContent: 'space-between',
          gap: isPortrait ? 16 : 12,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', flexDirection: 'column', gap: isPortrait ? 6 : 10}}>
          <div style={{fontFamily: FONT_MONO, fontSize: isPortrait ? 14 : 17, fontWeight: 700, color: PRISM_COLORS.ink}}>
            {paneTitles?.[0] ?? '01 // VELOCITY'}
          </div>
          <div>
            <div
              style={{
                fontFamily: FONT_NUM,
                fontSize: isPortrait ? 62 : 84,
                fontWeight: 900,
                lineHeight: 0.95,
                color: PRISM_COLORS.ink,
              }}
            >
              {kpiRoll.toFixed(1)}
              {kpiUnit}
            </div>
            <div style={{fontSize: isPortrait ? 22 : 28, fontWeight: 800, color: PRISM_COLORS.ink, marginTop: 8}}>
              {kpiCaption}
            </div>
          </div>
        </div>

        {pane0Media && pane0MediaW >= 60 && pane0MediaH >= 60 && (
          <PrismMediaPlate
            slot={{...pane0Media, frame: pane0Media.frame ?? 'device'}}
            width={pane0MediaW}
            height={pane0MediaH}
            radius={14}
            beatPulse={beatPulse}
            zoomProgress={seg(local, 0, span)}
            accentColor={PRISM_COLORS.ink}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}

        {/* Staggered Equalizer */}
        <div style={{display: 'flex', flexDirection: 'column', gap: 14, alignItems: isPortrait ? 'flex-end' : 'stretch'}}>
          <div style={{display: 'flex', alignItems: 'flex-end', gap: 6, height: isPortrait ? 56 : 72}}>
            {Array.from({length: 8}, (_, i) => {
              const p = laggedWave(local, 8, i, 8, 22, 0.18);
              const baseWave = 0.65 + 0.35 * Math.sin(local * 0.24 + i * 0.7);
              const pulse = useGrid ? clamp01(baseWave * 0.7 + beatPulse * (0.45 - i * 0.03)) : baseWave;
              return (
                <div
                  key={i}
                  style={{
                    width: isPortrait ? 8 : 11,
                    height: 12 + (isPortrait ? 40 : 56) * p * pulse,
                    borderRadius: 3,
                    backgroundColor: i >= 6 ? PRISM_COLORS.cobalt : PRISM_COLORS.ink,
                  }}
                />
              );
            })}
          </div>
          {!isPortrait && (
            <div
              style={{
                borderTop: `2.5px solid ${PRISM_COLORS.ink}`,
                paddingTop: 12,
                fontFamily: FONT_MONO,
                fontSize: 15,
                fontWeight: 700,
                color: PRISM_COLORS.ink,
              }}
            >
              {paneFooter}
            </div>
          )}
        </div>
      </div>

      {/* Pane 2: Obsidian Prism Morph Core or Real Media Showcase */}
      <div
        style={{
          position: 'absolute',
          left: panes[1].x,
          top: panes[1].y,
          width: panes[1].w,
          height: panes[1].h,
          borderRadius: panes[1].r,
          backgroundColor: PRISM_COLORS.obsidianCard,
          border: `2px solid ${beatPulse > 0.55 ? PRISM_COLORS.lime : 'rgba(255,255,255,0.16)'}`,
          overflow: 'hidden',
        }}
      >
        {pane1Media ? (
          pane1ShowcaseW >= 60 && pane1ShowcaseH >= 60 ? (
            <div style={{position: 'absolute', left: 24, top: pane1ShowcaseTop}}>
              <PrismMediaPlate
                slot={{...pane1Media, frame: pane1Media.frame ?? 'browser'}}
                width={pane1ShowcaseW}
                height={pane1ShowcaseH}
                radius={16}
                beatPulse={beatPulse}
                zoomProgress={seg(local, 0, span)}
                accentColor={PRISM_COLORS.lime}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          ) : null
        ) : (
          <svg
            width={panes[1].w}
            height={panes[1].h}
            viewBox={`0 0 ${Math.max(1, panes[1].w)} ${Math.max(1, panes[1].h)}`}
            style={{position: 'absolute', inset: 0}}
          >
            <circle
              cx={panes[1].w * 0.5}
              cy={panes[1].h * 0.45}
              r={crystalRadius * 1.4}
              fill="none"
              stroke="rgba(245,190,107,0.22)"
              strokeWidth={1.5}
            />
            <g transform={`translate(${panes[1].w * 0.5}, ${panes[1].h * 0.45})`}>
              <path
                d={ringToSvgPath(activeCrystal, true)}
                transform={`translate(${paneChroma.rx}, ${paneChroma.ry})`}
                fill="none"
                stroke={PRISM_COLORS.magenta}
                strokeWidth={3.5}
                opacity={0.84}
              />
              <path
                d={ringToSvgPath(activeCrystal, true)}
                transform={`translate(${paneChroma.bx}, ${paneChroma.by})`}
                fill="none"
                stroke={PRISM_COLORS.cobalt}
                strokeWidth={3.5}
                opacity={0.84}
              />
              <path
                d={ringToSvgPath(activeCrystal, true)}
                fill="rgba(200,255,0,0.08)"
                stroke={PRISM_COLORS.lime}
                strokeWidth={4}
              />
            </g>
          </svg>
        )}

        <div
          style={{
            position: 'absolute',
            left: 28,
            top: 22,
            right: 28,
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: FONT_MONO,
            fontSize: 16,
            color: PRISM_COLORS.lime,
            letterSpacing: '0.14em',
          }}
        >
          <span>{paneTitles?.[1] ?? '02 // PRISM CORE'}</span>
          <span style={{color: PRISM_COLORS.goldHot}}>OPTICAL SYNC</span>
        </div>

        {/* 16-bar beat spectrum */}
        <div
          style={{
            position: 'absolute',
            left: 28,
            right: 28,
            bottom: 22,
            display: 'flex',
            alignItems: 'flex-end',
            gap: 7,
            height: isPortrait ? 48 : 68,
          }}
        >
          {Array.from({length: 16}, (_, i) => {
            const wave = 0.4 + 0.6 * Math.abs(Math.sin(local * 0.22 + i * 0.55));
            const amp = useGrid ? clamp01(wave * 0.62 + beatPulse * (0.58 - (i % 4) * 0.08)) : wave;
            const h = 12 + (isPortrait ? 34 : 52) * amp;
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: h,
                  borderRadius: 3,
                  backgroundColor: i % 3 === 0 ? PRISM_COLORS.lime : i % 3 === 1 ? PRISM_COLORS.cobalt : PRISM_COLORS.magenta,
                }}
              />
            );
          })}
        </div>

        {sheen.active && (
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              left: sheen.x,
              width: 150,
              background:
                'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.2) 50%, rgba(255,255,255,0) 100%)',
              transform: 'skewX(-18deg)',
              opacity: sheen.alpha,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      {/* Pane 3: Chalk Editorial Telemetry */}
      <div
        style={{
          position: 'absolute',
          left: panes[2].x,
          top: panes[2].y,
          width: panes[2].w,
          height: panes[2].h,
          borderRadius: panes[2].r,
          backgroundColor: PRISM_COLORS.chalk,
          padding: isPortrait ? '22px 28px' : '32px 34px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: isPortrait ? 12 : 14,
          overflow: 'hidden',
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_MONO, fontSize: isPortrait ? 14 : 17, fontWeight: 700, color: PRISM_COLORS.cobalt}}>
            {paneTitles?.[2] ?? '03 // TELEMETRY'}
          </span>
          <div
            style={{
              width: 68,
              height: 34,
              borderRadius: 17,
              backgroundColor: toggleOn > 0.5 ? PRISM_COLORS.cobalt : '#cfd6e2',
              padding: 4,
              boxSizing: 'border-box',
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 13,
                backgroundColor: PRISM_COLORS.white,
                transform: `translateX(${(clamp01(toggleOn) * 34).toFixed(1)}px)`,
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: isPortrait ? 'row' : 'column',
            alignItems: isPortrait && pane2Media ? 'center' : 'stretch',
            justifyContent: 'space-between',
            gap: isPortrait ? 16 : 14,
            flex: 1,
            minHeight: 0,
          }}
        >
          {pane2Media && pane2MediaW >= 60 && pane2MediaH >= 60 && (
            <PrismMediaPlate
              slot={{...pane2Media, frame: pane2Media.frame ?? 'device'}}
              width={pane2MediaW}
              height={pane2MediaH}
              radius={14}
              beatPulse={beatPulse}
              zoomProgress={seg(local, 0, span)}
              accentColor={PRISM_COLORS.cobalt}
              startFrame={startFrame}
              endFrame={endFrame}
            />
          )}

          <div
            style={{
              display: 'flex',
              flexDirection: isPortrait ? 'row' : 'column',
              justifyContent: 'space-between',
              gap: isPortrait ? 14 : 12,
              flex: 1,
            }}
          >
            {specRows.map((row) => (
              <div
                key={row.label}
                style={{
                  flex: isPortrait ? 1 : undefined,
                  borderBottom: isPortrait ? 'none' : '2px solid rgba(12,13,18,0.14)',
                  paddingBottom: isPortrait ? 0 : 10,
                }}
              >
                <div style={{fontFamily: FONT_MONO, fontSize: 13, color: PRISM_COLORS.mutedLight}}>{row.label}</div>
                <div
                  style={{
                    fontFamily: FONT_NUM,
                    fontSize: isPortrait ? 26 : 34,
                    fontWeight: 800,
                    color: PRISM_COLORS.ink,
                  }}
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{fontFamily: FONT_MONO, fontSize: 14, color: PRISM_COLORS.cobalt, fontWeight: 700}}>
          {latencyLabel}
        </div>
      </div>
    </div>
  );
};

export interface BentoPrismGridProps {
  startFrame: number;
  endFrame: number;
  heroTitle?: string;
  heroTag?: string;
  heroBadge?: string;
  heroStatus?: string;
  kpiLabel?: string;
  kpiValue?: number;
  kpiUnit?: string;
  kpiCaption?: string;
  telemetryLabel?: string;
  telemetryValue?: string;
  chips?: ReadonlyArray<{code: string; title: string; sub: string}>;
  heroMedia?: PrismMediaSlot;
  tile1Media?: PrismMediaSlot;
  tile2Media?: PrismMediaSlot;
  beatSync?: boolean;
}

/**
 * A-enriched Bento modular spec grid inside B/C visual language.
 * Morphs seamlessly via bentoLayoutInterpolate, triggers hitstopWarp + shockwaveRing on spotlight.
 */
export const BentoPrismGrid: React.FC<BentoPrismGridProps> = ({
  startFrame,
  endFrame,
  heroTitle = '光速重构创作',
  heroTag = 'AETHER SILICON N1',
  heroBadge = 'SILICON N1',
  heroStatus = '128-CH ACTIVE',
  kpiLabel = 'THROUGHPUT',
  kpiValue = 10.4,
  kpiUnit = '×',
  kpiCaption = '实时处理速度跃升',
  telemetryLabel = 'SYNC LOCK',
  telemetryValue = '0.4ms',
  chips = [
    {code: 'OPTICAL', title: '4K 60FPS', sub: 'ZERO-LOSS PIPELINE'},
    {code: 'SILICON', title: 'NEURAL CORE', sub: '128-CH WAVEGUIDE'},
    {code: 'LATENCY', title: '0.4ms SYNC', sub: 'DETERMINISTIC CLOCK'},
    {code: 'RUNTIME', title: 'OPEN SDK', sub: 'PROGRAMMATIC API'},
  ],
  heroMedia,
  tile1Media,
  tile2Media,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, aspect, time, assetsManifest} = useFilm();
  assertUniqueAudibleVideoSlots(assetsManifest, [heroMedia, tile1Media, tile2Media], fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = aspect === '9:16' || width < safeBottom;
  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const useGrid = beatSync ? time.beatGrid : null;
  const hitAt = useGrid
    ? resolveBentoHitFrame(startFrame, endFrame, useGrid) - startFrame
    : Math.round(span * 0.56);
  const hit = hitstopWarp(local, [{at: hitAt, holdFrames: 3}]);
  const wf = hit.warpedFrame;
  const beatPulse = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 8}).pulse
    : 0;

  const padX = isPortrait ? 44 : 84;
  const topY = isPortrait ? 86 : 78;
  const botY = safeBottom - (isPortrait ? 44 : 52);
  const w = width - padX * 2;
  const h = botY - topY;
  const gap = isPortrait ? 16 : 20;

  const pillStart: LayoutRect[] = [
    {x: width * 0.5 - 240, y: topY + h * 0.5 - 70, w: 480, h: 140, r: 70},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
    {x: width * 0.5, y: topY + h * 0.5, w: 0, h: 0, r: 24},
  ];

  const gridRects: LayoutRect[] = isPortrait
    ? [
        {x: padX, y: topY, w, h: Math.round(h * 0.44), r: 26},
        {x: padX, y: topY + Math.round(h * 0.44) + gap, w: Math.round((w - gap) * 0.5), h: Math.round(h * 0.25), r: 24},
        {
          x: padX + Math.round((w - gap) * 0.5) + gap,
          y: topY + Math.round(h * 0.44) + gap,
          w: Math.round((w - gap) * 0.5),
          h: Math.round(h * 0.25),
          r: 24,
        },
        {x: padX, y: topY + Math.round(h * 0.69) + gap * 2, w, h: h - Math.round(h * 0.69) - gap * 2, r: 24},
      ]
    : [
        {x: padX, y: topY, w: Math.round(w * 0.6), h: Math.round(h * 0.74), r: 28},
        {x: padX + Math.round(w * 0.6) + gap, y: topY, w: w - Math.round(w * 0.6) - gap, h: Math.round(h * 0.355), r: 26},
        {
          x: padX + Math.round(w * 0.6) + gap,
          y: topY + Math.round(h * 0.355) + gap,
          w: w - Math.round(w * 0.6) - gap,
          h: Math.round(h * 0.74) - Math.round(h * 0.355) - gap,
          r: 26,
        },
        {x: padX, y: topY + Math.round(h * 0.74) + gap, w, h: h - Math.round(h * 0.74) - gap, r: 22},
      ];

  const focusRects: LayoutRect[] = isPortrait
    ? [
        {x: padX, y: topY, w, h: Math.round(h * 0.51), r: 26},
        {x: padX, y: topY + Math.round(h * 0.51) + gap, w: Math.round((w - gap) * 0.5), h: Math.round(h * 0.22), r: 24},
        {
          x: padX + Math.round((w - gap) * 0.5) + gap,
          y: topY + Math.round(h * 0.51) + gap,
          w: Math.round((w - gap) * 0.5),
          h: Math.round(h * 0.22),
          r: 24,
        },
        {x: padX, y: topY + Math.round(h * 0.73) + gap * 2, w, h: h - Math.round(h * 0.73) - gap * 2, r: 24},
      ]
    : [
        {x: padX, y: topY, w: Math.round(w * 0.7), h: Math.round(h * 0.78), r: 28},
        {x: padX + Math.round(w * 0.7) + gap, y: topY, w: w - Math.round(w * 0.7) - gap, h: Math.round(h * 0.28), r: 24},
        {
          x: padX + Math.round(w * 0.7) + gap,
          y: topY + Math.round(h * 0.28) + gap,
          w: w - Math.round(w * 0.7) - gap,
          h: Math.round(h * 0.78) - Math.round(h * 0.28) - gap,
          r: 24,
        },
        {x: padX, y: topY + Math.round(h * 0.78) + gap, w, h: h - Math.round(h * 0.78) - gap, r: 20},
      ];

  const rects =
    local < hitAt - 12
      ? bentoLayoutInterpolate(pillStart, gridRects, seg(local, 0, 22), EASE.emphasizedDecel)
      : bentoLayoutInterpolate(gridRects, focusRects, seg(local, hitAt - 12, hitAt + 8), EASE.emphasizedDecel);

  const [heroR, kpiR, teleR, ribR] = rects;
  const contentAlpha = EASE.emphasizedDecel(seg(local, 10, 24)) * (1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame)));
  const kpiRoll = slotRollValue(kpiValue, seg(local, 16, 48));
  const toggleOn = anticipateOvershoot(local, 24, 44, {pullback: 0.14, springCfg: SPRING.bouncy});
  const shock = shockwaveRing(local, hitAt, {durationFrames: 18, baseRadius: 38, maxRadius: 270, maxStroke: 8, minStroke: 1});
  const sheen = specularSweepX(local, hitAt - 2, 22, heroR.w);

  const coreX = heroR.w * 0.5;
  const coreY = heroR.h * 0.47;
  const coreR = Math.min(heroR.w, heroR.h) * 0.25;
  const ringRot = wf * 1.1;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: contentAlpha}}>
      {/* Tile 0: Dark Titanium Optical Silicon Hero or Real Product Hero */}
      <div
        style={{
          position: 'absolute',
          left: heroR.x,
          top: heroR.y,
          width: heroR.w,
          height: heroR.h,
          borderRadius: heroR.r,
          backgroundColor: PRISM_COLORS.obsidianCard,
          border: `2px solid ${local >= hitAt ? PRISM_COLORS.orange : 'rgba(255,255,255,0.16)'}`,
          boxShadow: '0 24px 56px rgba(0, 0, 0, 0.24)',
          overflow: 'hidden',
        }}
      >
        {heroMedia ? (
          <>
            <PrismMediaPlate
              slot={{...heroMedia, punchZoom: heroMedia.punchZoom ?? 0.08, scrim: heroMedia.scrim ?? 0.68}}
              width={Math.max(1, Math.round(heroR.w))}
              height={Math.max(1, Math.round(heroR.h))}
              radius={Math.max(0, heroR.r ?? 24)}
              beatPulse={beatPulse}
              zoomProgress={seg(local, 0, span)}
              accentColor={local >= hitAt ? PRISM_COLORS.orange : PRISM_COLORS.lime}
              startFrame={startFrame}
              endFrame={endFrame}
            />
            <svg
              width={Math.max(1, heroR.w)}
              height={Math.max(1, heroR.h)}
              viewBox={`0 0 ${Math.max(1, heroR.w)} ${Math.max(1, heroR.h)}`}
              style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}
            >
              <line
                x1={((wf * 14) % (heroR.w + 160)) - 80}
                y1={0}
                x2={((wf * 14) % (heroR.w + 160)) - 80}
                y2={heroR.h}
                stroke="rgba(200,255,0,0.16)"
                strokeWidth={2}
              />
              {shock.active && (
                <circle
                  cx={coreX}
                  cy={coreY}
                  r={shock.radius}
                  fill="none"
                  stroke={PRISM_COLORS.goldHot}
                  strokeWidth={shock.strokeWidth}
                  opacity={shock.opacity}
                />
              )}
            </svg>
          </>
        ) : (
          <>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  'radial-gradient(circle at 50% 48%, rgba(255,90,31,0.22) 0%, rgba(43,89,255,0.14) 46%, rgba(16,18,26,0) 76%)',
              }}
            />
            <svg
              width={Math.max(1, heroR.w)}
              height={Math.max(1, heroR.h)}
              viewBox={`0 0 ${Math.max(1, heroR.w)} ${Math.max(1, heroR.h)}`}
              style={{position: 'absolute', inset: 0}}
            >
              <line
                x1={0}
                y1={coreY}
                x2={heroR.w}
                y2={coreY}
                stroke="rgba(255,90,31,0.28)"
                strokeWidth={2}
                strokeDasharray="18 14"
                strokeDashoffset={-wf * 4.5}
              />
              <line
                x1={coreX}
                y1={0}
                x2={coreX}
                y2={heroR.h}
                stroke="rgba(43,89,255,0.28)"
                strokeWidth={2}
                strokeDasharray="14 16"
                strokeDashoffset={wf * 4.5}
              />
              <g transform={`translate(${coreX}, ${coreY})`}>
                <circle r={coreR * 1.15} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} />
                <circle
                  r={coreR}
                  fill="none"
                  stroke={PRISM_COLORS.orange}
                  strokeWidth={3}
                  strokeDasharray="44 16 12 16"
                  transform={`rotate(${ringRot})`}
                />
                <circle
                  r={coreR * 0.62}
                  fill="none"
                  stroke={PRISM_COLORS.lime}
                  strokeWidth={2.5}
                  strokeDasharray="24 12"
                  transform={`rotate(${-ringRot * 1.4})`}
                />
                <circle r={coreR * 0.34} fill={PRISM_COLORS.orange} opacity={0.94} />
                <circle r={coreR * 0.14} fill={PRISM_COLORS.white} />
              </g>
              {shock.active && (
                <circle
                  cx={coreX}
                  cy={coreY}
                  r={shock.radius}
                  fill="none"
                  stroke={PRISM_COLORS.goldHot}
                  strokeWidth={shock.strokeWidth}
                  opacity={shock.opacity}
                />
              )}
            </svg>
          </>
        )}

        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            top: heroMedia?.frame === 'browser' ? 38 : 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: FONT_MONO,
            fontSize: 14,
            color: heroMedia ? PRISM_COLORS.white : PRISM_COLORS.mutedDark,
            letterSpacing: '0.14em',
            backgroundColor: heroMedia ? 'rgba(7,7,11,0.72)' : undefined,
            padding: heroMedia ? '6px 12px' : undefined,
            borderRadius: heroMedia ? 8 : undefined,
          }}
        >
          <span>{heroTag}</span>
          <span style={{color: PRISM_COLORS.lime}}>{heroStatus}</span>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            bottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            backgroundColor: heroMedia ? 'rgba(7,7,11,0.82)' : undefined,
            padding: heroMedia ? '10px 16px' : undefined,
            borderRadius: heroMedia ? 12 : undefined,
          }}
        >
          <div style={{fontSize: isPortrait ? 34 : 46, fontWeight: 800, color: PRISM_COLORS.white}}>{heroTitle}</div>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 14,
              color: PRISM_COLORS.goldHot,
              backgroundColor: heroMedia ? 'rgba(7,7,11,0.72)' : undefined,
              padding: '6px 14px',
              borderRadius: 999,
              border: '1px solid rgba(245,190,107,0.4)',
              whiteSpace: 'nowrap',
            }}
          >
            {heroBadge}
          </span>
        </div>

        {sheen.active && (
          <div
            style={{
              position: 'absolute',
              top: -40,
              bottom: -40,
              left: sheen.x,
              width: 160,
              background:
                'linear-gradient(105deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.22) 50%, rgba(255,255,255,0) 100%)',
              transform: 'skewX(-18deg)',
              opacity: sheen.alpha,
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      {/* Tile 1: International Signal Orange KPI */}
      {kpiR.w > 24 && kpiR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: kpiR.x,
            top: kpiR.y,
            width: kpiR.w,
            height: kpiR.h,
            borderRadius: kpiR.r,
            backgroundColor: PRISM_COLORS.orange,
            padding: isPortrait ? '20px 22px' : '24px 30px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            overflow: 'hidden',
          }}
        >
          {tile1Media && (
            <div style={{position: 'absolute', inset: 0, opacity: 0.28}}>
              <PrismMediaPlate
                slot={{...tile1Media, scrim: tile1Media.scrim ?? 0.55}}
                width={Math.round(kpiR.w)}
                height={Math.round(kpiR.h)}
                radius={kpiR.r ?? 22}
                beatPulse={beatPulse}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          )}
          <div style={{position: 'relative', fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.94)'}}>
            {kpiLabel}
          </div>
          <div
            style={{
              position: 'relative',
              fontFamily: FONT_NUM,
              fontSize: isPortrait ? 58 : 74,
              fontWeight: 900,
              color: PRISM_COLORS.white,
              lineHeight: 0.95,
            }}
          >
            {Number.isInteger(kpiValue) ? Math.round(kpiRoll) : kpiRoll.toFixed(1)}
            {kpiUnit}
          </div>
          <div style={{position: 'relative', fontSize: isPortrait ? 16 : 18, fontWeight: 700, color: PRISM_COLORS.white}}>
            {kpiCaption}
          </div>
        </div>
      )}

      {/* Tile 2: Ceramic Telemetry or Framed Real Asset */}
      {teleR.w > 24 && teleR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: teleR.x,
            top: teleR.y,
            width: teleR.w,
            height: teleR.h,
            borderRadius: teleR.r,
            backgroundColor: PRISM_COLORS.white,
            border: `1.5px solid ${PRISM_COLORS.hairlineLight}`,
            padding: isPortrait ? '18px 20px' : '22px 26px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 10,
            overflow: 'hidden',
          }}
        >
          <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
            <span style={{fontFamily: FONT_MONO, fontSize: 14, color: PRISM_COLORS.mutedLight, fontWeight: 700}}>
              {telemetryLabel}
            </span>
            <div
              style={{
                width: 62,
                height: 32,
                borderRadius: 16,
                backgroundColor: toggleOn > 0.5 ? PRISM_COLORS.cobalt : '#cfd6e2',
                padding: 4,
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: PRISM_COLORS.white,
                  transform: `translateX(${(clamp01(toggleOn) * 30).toFixed(1)}px)`,
                }}
              />
            </div>
          </div>

          {tile2Media ? (
            <div style={{display: 'flex', justifyContent: 'center'}}>
              <PrismMediaPlate
                slot={{...tile2Media, frame: tile2Media.frame ?? 'device'}}
                width={Math.max(40, Math.round(teleR.w - (isPortrait ? 40 : 52)))}
                height={Math.max(36, Math.round(teleR.h - (isPortrait ? 116 : 132)))}
                radius={14}
                beatPulse={beatPulse}
                zoomProgress={seg(local, 0, span)}
                accentColor={PRISM_COLORS.cobalt}
                startFrame={startFrame}
                endFrame={endFrame}
              />
            </div>
          ) : (
            <svg width="100%" height={isPortrait ? 64 : 84} viewBox="0 0 420 84" preserveAspectRatio="none">
              <path
                d={(() => {
                  const pts: string[] = [];
                  for (let x = 0; x <= 420; x += 14) {
                    const env = Math.exp(-Math.pow((x - 240) / 110, 2));
                    const y = 62 - (10 + 38 * env) * (0.55 + 0.45 * Math.sin(x * 0.055 - wf * 0.25));
                    pts.push(`${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`);
                  }
                  return pts.join(' ');
                })()}
                fill="none"
                stroke={PRISM_COLORS.cobalt}
                strokeWidth="4"
                strokeLinecap="round"
              />
            </svg>
          )}

          <div style={{fontFamily: FONT_NUM, fontSize: isPortrait ? 28 : 34, fontWeight: 800, color: PRISM_COLORS.ink}}>
            {telemetryValue}
          </div>
        </div>
      )}

      {/* Tile 3: Spec Ribbon (4-col in 16:9, 2x2 grid in 9:16) */}
      {ribR.w > 24 && ribR.h > 24 && (
        <div
          style={{
            position: 'absolute',
            left: ribR.x,
            top: ribR.y,
            width: ribR.w,
            height: ribR.h,
            borderRadius: ribR.r,
            backgroundColor: PRISM_COLORS.white,
            border: `1.5px solid ${PRISM_COLORS.hairlineLight}`,
            padding: isPortrait ? 14 : '16px 22px',
            boxSizing: 'border-box',
            display: 'grid',
            gridTemplateColumns: isPortrait ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: isPortrait ? 12 : 16,
            overflow: 'hidden',
          }}
        >
          {chips.map((chip, idx) => {
            const wfItem = wavefrontCascade(local, idx, {startFrame: 16, speedCellsPerFrame: 0.26, settleFrames: 12});
            return (
              <div
                key={chip.code}
                style={{
                  borderRadius: 14,
                  backgroundColor: PRISM_COLORS.ceramic,
                  border: `1px solid ${PRISM_COLORS.hairlineLight}`,
                  padding: isPortrait ? '12px 14px' : '12px 18px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  opacity: wfItem.progress,
                  transform: `translateY(${((1 - wfItem.progress) * 18).toFixed(1)}px)`,
                }}
              >
                <div
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 12,
                    color: idx === 1 ? PRISM_COLORS.orange : PRISM_COLORS.cobalt,
                    fontWeight: 700,
                  }}
                >
                  0{idx + 1} // {chip.code}
                </div>
                <div
                  style={{
                    fontFamily: FONT_NUM,
                    fontSize: isPortrait ? 22 : 26,
                    fontWeight: 800,
                    color: PRISM_COLORS.ink,
                    marginTop: 2,
                  }}
                >
                  {chip.title}
                </div>
                <div style={{fontFamily: FONT_MONO, fontSize: 11, color: PRISM_COLORS.mutedLight, marginTop: 2}}>
                  {chip.sub}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface MatchCutBeat {
  polarity: PrismPolarity;
  tag: string;
  word: string;
  motif: 'grid' | 'radar' | 'bars' | 'burst';
  media?: PrismMediaSlot;
}

export interface MatchCutApertureBurstProps {
  startFrame: number;
  endFrame: number;
  beats?: ReadonlyArray<MatchCutBeat>;
  beatKind?: BeatCueKind | 'auto';
  beatSync?: boolean;
}

const DEFAULT_MATCH_BEATS: ReadonlyArray<MatchCutBeat> = [
  {polarity: 'obsidian', tag: 'BEAT 01 // SPEED', word: 'VELOCITY', motif: 'grid'},
  {polarity: 'chalk', tag: 'BEAT 02 // OPTICS', word: 'PRECISION', motif: 'radar'},
  {polarity: 'lime', tag: 'BEAT 03 // LATENCY', word: '0.4ms', motif: 'bars'},
  {polarity: 'obsidian', tag: 'BEAT 04 // IGNITE', word: 'AETHER', motif: 'burst'},
];

export function getMatchCutPolarity(
  frame: number,
  startFrame: number,
  endFrame: number,
  beats: ReadonlyArray<MatchCutBeat> = DEFAULT_MATCH_BEATS,
  beatGrid?: BeatGrid | null,
  beatKind: BeatCueKind | 'auto' = 'auto',
): PrismPolarity {
  if (frame < startFrame || frame > endFrame) return 'obsidian';
  const segState = evalBeatSegment(frame, startFrame, endFrame, beats.length, beatGrid, {kind: beatKind});
  return beats[segState.index].polarity;
}

/**
 * Rapid beat-synced match-cut polarity burst around a screen-locked central aperture reticle.
 */
export const MatchCutApertureBurst: React.FC<MatchCutApertureBurstProps> = ({
  startFrame,
  endFrame,
  beats = DEFAULT_MATCH_BEATS,
  beatKind = 'auto',
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  for (const beat of beats) {
    if (beat.media) resolvePrismMedia(assetsManifest, beat.media, fps);
  }
  if (frame < startFrame || frame > endFrame) return null;

  const useGrid = beatSync ? time.beatGrid : null;
  const segState = evalBeatSegment(frame, startFrame, endFrame, beats.length, useGrid, {kind: beatKind});
  const idx = segState.index;
  const segLocal = segState.segmentLocal;
  const segLen = segState.segmentLength;
  const segStart = frame - segLocal;
  const segEnd = segStart + segLen - 1;
  const active = beats[idx];

  const cx = width * 0.5;
  const cy = safeBottom * 0.5;
  const reticleR = Math.round(Math.min(width, safeBottom) * 0.23);
  const stretch = velocityStretch(38 * (1 - clamp01(segLocal / Math.max(1, segLen))), 0, {
    gain: 0.015,
    maxStretch: 1.48,
  });
  const shock = shockwaveRing(segLocal, 0, {
    durationFrames: Math.max(6, Math.round(segLen * 0.8)),
    baseRadius: reticleR * 0.45,
    maxRadius: reticleR * 2.1,
    maxStroke: 10,
  });
  const beatPulse = 1 - clamp01(segLocal / 8);

  const fg =
    active.polarity === 'chalk'
      ? PRISM_COLORS.cobalt
      : active.polarity === 'lime'
        ? PRISM_COLORS.ink
        : idx === beats.length - 1
          ? PRISM_COLORS.magenta
          : PRISM_COLORS.lime;
  const sub = active.polarity === 'chalk' || active.polarity === 'lime' ? PRISM_COLORS.ink : PRISM_COLORS.white;
  const baseWordSize = width < safeBottom ? 96 : 148;
  const fittedWordSize = Math.floor((width * 0.82) / Math.max(1, active.word.length * 0.72));
  const wordSize = Math.max(44, Math.min(baseWordSize, fittedWordSize));

  return (
    <div style={{position: 'absolute', inset: 0}}>
      {active.media && (
        <div style={{position: 'absolute', inset: 0}}>
          <PrismMediaPlate
            slot={{...active.media, scrim: active.media.scrim ?? 0.56}}
            width={width}
            height={safeBottom}
            radius={0}
            beatPulse={beatPulse}
            zoomProgress={segState.segmentProgress}
            startFrame={segStart}
            endFrame={segEnd}
          />
        </div>
      )}
      <svg width={width} height={safeBottom} viewBox={`0 0 ${width} ${safeBottom}`} style={{position: 'absolute', inset: 0}}>
        {active.motif === 'grid' &&
          Array.from({length: 12}, (_, i) => (
            <line
              key={i}
              x1={i * (width / 10)}
              y1={0}
              x2={i * (width / 10) - 220}
              y2={safeBottom}
              stroke={PRISM_COLORS.lime}
              strokeOpacity={0.18}
              strokeWidth={3}
            />
          ))}
        {active.motif === 'radar' &&
          [0.75, 1.2, 1.65, 2.1].map((mult, i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={reticleR * mult + segLocal * 4.5}
              fill="none"
              stroke={PRISM_COLORS.cobalt}
              strokeOpacity={0.28}
              strokeWidth={3}
            />
          ))}
        {active.motif === 'bars' &&
          Array.from({length: 8}, (_, i) => (
            <rect
              key={i}
              x={(width / 8) * i + 24}
              y={safeBottom * (i % 2 === 0 ? 0.16 : 0.78)}
              width={width / 12}
              height={14}
              fill={PRISM_COLORS.ink}
              opacity={0.24}
            />
          ))}
        {shock.active && (
          <circle
            cx={cx}
            cy={cy}
            r={shock.radius}
            fill="none"
            stroke={fg}
            strokeWidth={shock.strokeWidth}
            opacity={shock.opacity}
          />
        )}
        <circle cx={cx} cy={cy} r={reticleR} fill="none" stroke={fg} strokeWidth={5} opacity={0.92} />
        <circle cx={cx} cy={cy} r={reticleR + 26} fill="none" stroke={fg} strokeWidth={1.5} strokeDasharray="12 10" />
      </svg>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${stretch.sx.toFixed(3)}, ${stretch.sy.toFixed(3)})`,
        }}
      >
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: width < safeBottom ? 18 : 22,
            letterSpacing: '0.26em',
            color: sub,
            marginBottom: 14,
          }}
        >
          {active.tag}
        </div>
        <div
          style={{
            fontFamily: FONT_NUM,
            fontSize: wordSize,
            fontWeight: 900,
            letterSpacing: '0.06em',
            color: fg,
            lineHeight: 1,
          }}
        >
          {active.word}
        </div>
      </div>
    </div>
  );
};

export interface ArchitectureCompareSplitProps {
  startFrame: number;
  endFrame: number;
  leftTitle?: string;
  leftMetric?: string;
  leftCaption?: string;
  leftBarPct?: number;
  leftMedia?: PrismMediaSlot;
  rightTitle?: string;
  rightMetric?: string;
  rightBadge?: string;
  rightCaption?: string;
  rightBarPct?: number;
  rightMedia?: PrismMediaSlot;
  beatSync?: boolean;
}

/**
 * Dual-pane product benchmark comparison (left/right in 16:9, top/bottom in 9:16).
 */
export const ArchitectureCompareSplit: React.FC<ArchitectureCompareSplitProps> = ({
  startFrame,
  endFrame,
  leftTitle = 'LEGACY PIPELINE',
  leftMetric = '1.0×',
  leftCaption = '离线批处理 · 帧间手工对齐',
  leftBarPct = 14,
  leftMedia,
  rightTitle = 'AETHER N1 ENGINE',
  rightMetric = '10.4×',
  rightBadge = 'REALTIME',
  rightCaption = '纯数学驱动 · 确定性零抖动输出',
  rightBarPct = 96,
  rightMedia,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, aspect, time, assetsManifest} = useFilm();
  assertUniqueAudibleVideoSlots(assetsManifest, [leftMedia, rightMedia], fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = aspect === '9:16' || width < safeBottom;
  const local = frame - startFrame;
  const span = Math.max(1, endFrame - startFrame);
  const useGrid = beatSync ? time.beatGrid : null;
  const barPeakLocal = useGrid
    ? pickBeatHitFrame(useGrid, startFrame, endFrame, 0.45, {kind: 'auto'}).frame - startFrame
    : 48;
  const beatPulse = useGrid
    ? evalBeatPulse(frame, startFrame, endFrame, useGrid, {kind: 'beat', decayFrames: 8}).pulse
    : 0;
  const enter = EASE.emphasizedDecel(seg(local, 0, 18));
  const exit = 1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame));
  const padX = isPortrait ? 44 : 72;
  const topY = isPortrait ? 86 : 78;
  const bounds: LayoutRect = {
    x: padX,
    y: topY,
    w: width - padX * 2,
    h: safeBottom - topY - (isPortrait ? 44 : 52),
    r: 26,
  };
  const panes = splitPaneRects([1, 1.18], bounds, 18, isPortrait ? 'vertical' : 'horizontal');
  const barProg = EASE.emphasizedDecel(seg(local, 10, Math.max(24, barPeakLocal)));
  const mediaH0 = Math.max(60, Math.round(panes[0].h * (isPortrait ? 0.30 : 0.35)));
  const mediaH1 = Math.max(60, Math.round(panes[1].h * (isPortrait ? 0.30 : 0.36)));
  const pad0 = isPortrait ? 24 : 36;
  const pad1 = isPortrait ? 24 : 36;

  return (
    <div style={{position: 'absolute', inset: 0, opacity: enter * exit}}>
      {/* Left/Top: Legacy baseline */}
      <div
        style={{
          position: 'absolute',
          left: panes[0].x,
          top: panes[0].y,
          width: panes[0].w,
          height: panes[0].h,
          borderRadius: panes[0].r,
          backgroundColor: '#12141c',
          border: '1.5px solid rgba(255,255,255,0.12)',
          padding: pad0,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{fontFamily: FONT_MONO, fontSize: 16, letterSpacing: '0.16em', color: PRISM_COLORS.mutedDark}}>
          BEFORE // {leftTitle}
        </div>
        <div>
          <div style={{fontFamily: FONT_NUM, fontSize: isPortrait ? 62 : 84, fontWeight: 800, color: '#646d82'}}>
            {leftMetric}
          </div>
          <div style={{marginTop: 14, height: 16, borderRadius: 8, backgroundColor: '#1f2433', overflow: 'hidden'}}>
            <div style={{width: `${(leftBarPct * barProg).toFixed(1)}%`, height: '100%', backgroundColor: '#566077'}} />
          </div>
        </div>
        {leftMedia && (
          <PrismMediaPlate
            slot={{...leftMedia, punchZoom: leftMedia.punchZoom ?? 0.06, frame: leftMedia.frame ?? 'device'}}
            width={Math.max(40, Math.round(panes[0].w - pad0 * 2))}
            height={mediaH0}
            radius={14}
            zoomProgress={seg(local, 0, span)}
            accentColor="#566077"
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}
        <div style={{fontSize: isPortrait ? 20 : 24, color: PRISM_COLORS.mutedDark}}>{leftCaption}</div>
      </div>

      {/* Right/Bottom: Modern Engine */}
      <div
        style={{
          position: 'absolute',
          left: panes[1].x,
          top: panes[1].y,
          width: panes[1].w,
          height: panes[1].h,
          borderRadius: panes[1].r,
          backgroundColor: PRISM_COLORS.chalk,
          border: `3px solid ${beatPulse > 0.5 ? PRISM_COLORS.orange : PRISM_COLORS.lime}`,
          padding: pad1,
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <span style={{fontFamily: FONT_MONO, fontSize: 16, letterSpacing: '0.16em', color: PRISM_COLORS.cobalt, fontWeight: 700}}>
            NOW // {rightTitle}
          </span>
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              color: PRISM_COLORS.ink,
              backgroundColor: PRISM_COLORS.lime,
              padding: '5px 12px',
              borderRadius: 999,
            }}
          >
            {rightBadge}
          </span>
        </div>
        <div>
          <div style={{fontFamily: FONT_NUM, fontSize: isPortrait ? 68 : 92, fontWeight: 900, color: PRISM_COLORS.ink}}>
            {rightMetric}
          </div>
          <div style={{marginTop: 14, height: 16, borderRadius: 8, backgroundColor: '#dde2ec', overflow: 'hidden'}}>
            <div
              style={{
                width: `${Math.min(100, rightBarPct * barProg + beatPulse * 3.5).toFixed(1)}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt}, ${PRISM_COLORS.orange})`,
              }}
            />
          </div>
        </div>
        {rightMedia && (
          <PrismMediaPlate
            slot={{...rightMedia, punchZoom: rightMedia.punchZoom ?? 0.08, frame: rightMedia.frame ?? 'browser'}}
            width={Math.max(40, Math.round(panes[1].w - pad1 * 2))}
            height={mediaH1}
            radius={14}
            beatPulse={beatPulse}
            zoomProgress={seg(local, 0, span)}
            accentColor={PRISM_COLORS.cobalt}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        )}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{fontSize: isPortrait ? 22 : 26, fontWeight: 700, color: PRISM_COLORS.ink}}>
            {rightCaption}
          </span>
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: beatPulse > 0.35 ? PRISM_COLORS.orange : PRISM_COLORS.cobalt,
              transform: `scale(${(1 + beatPulse * 0.45).toFixed(2)})`,
            }}
          />
        </div>
      </div>
    </div>
  );
};

export interface PrismLockupCardProps {
  startFrame: number;
  endFrame: number;
  brandTitle: string;
  tagline?: string;
  badge?: string;
  logoMedia?: PrismMediaSlot;
  beatSync?: boolean;
}

/**
 * B+C Ma stillness finale lockup: serene obsidian stage, expanding prism-to-gold horizon hairline, and monumental brand title.
 */
export const PrismLockupCard: React.FC<PrismLockupCardProps> = ({
  startFrame,
  endFrame,
  brandTitle,
  tagline = '光速重构每一帧创作',
  badge = 'BRAND SIZZLE · 2026.12',
  logoMedia,
  beatSync = true,
}) => {
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  if (logoMedia) resolvePrismMedia(assetsManifest, logoMedia, fps);
  if (frame < startFrame || frame > endFrame) return null;

  const isPortrait = width < safeBottom;
  const local = frame - startFrame;
  const expand = 0.25 + 0.75 * EASE.emphasizedDecel(seg(local, 0, 26));
  const textAlpha = 0.3 + 0.7 * EASE.emphasizedDecel(seg(local, 0, 24));
  const dy = (1 - textAlpha) * 16;
  const beatPulse = beatSync && time.beatGrid
    ? evalBeatPulse(frame, startFrame, endFrame, time.beatGrid, {kind: 'downbeat', decayFrames: 12}).pulse
    : 0;

  const baseTitleSize = isPortrait ? 72 : 112;
  const fittedSize = Math.floor((width * 0.82) / Math.max(1, brandTitle.length * 0.82));
  const titleSize = Math.max(42, Math.min(baseTitleSize, fittedSize));
  const logoSize = isPortrait ? 128 : 144;

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isPortrait ? '0 44px' : '0 96px',
        boxSizing: 'border-box',
        textAlign: 'center',
      }}
    >
      {logoMedia && (
        <div
          style={{
            marginBottom: 26,
            opacity: textAlpha,
            transform: `translateY(${dy.toFixed(1)}px)`,
          }}
        >
          <PrismMediaPlate
            slot={{...logoMedia, frame: logoMedia.frame ?? 'logo-plate', fit: logoMedia.fit ?? 'contain'}}
            width={logoSize}
            height={logoSize}
            radius={28}
            beatPulse={beatPulse}
            zoomProgress={expand}
            accentColor={PRISM_COLORS.goldHot}
            startFrame={startFrame}
            endFrame={endFrame}
          />
        </div>
      )}

      <div
        style={{
          fontFamily: FONT_NUM,
          fontSize: titleSize,
          fontWeight: 900,
          letterSpacing: brandTitle.length > 10 ? '0.14em' : '0.24em',
          paddingLeft: brandTitle.length > 10 ? '0.14em' : '0.24em',
          color: PRISM_COLORS.white,
          opacity: textAlpha,
          transform: `translateY(${dy.toFixed(1)}px)`,
        }}
      >
        {brandTitle}
      </div>

      <div
        style={{
          width: (isPortrait ? 520 : 820) * expand,
          height: 4,
          borderRadius: 2,
          margin: '26px 0 22px',
          background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt} 0%, ${PRISM_COLORS.lime} 42%, ${PRISM_COLORS.goldHot} 68%, ${PRISM_COLORS.magenta} 100%)`,
        }}
      />

      <div
        style={{
          fontSize: isPortrait ? 32 : 40,
          fontWeight: 700,
          letterSpacing: '0.14em',
          color: PRISM_COLORS.goldHot,
          opacity: textAlpha,
          marginBottom: 24,
        }}
      >
        {tagline}
      </div>

      <div
        style={{
          fontFamily: FONT_MONO,
          fontSize: isPortrait ? 16 : 19,
          fontWeight: 700,
          letterSpacing: '0.22em',
          color: PRISM_COLORS.ink,
          backgroundColor: PRISM_COLORS.lime,
          padding: '10px 26px',
          borderRadius: 999,
          opacity: textAlpha,
        }}
      >
        {badge}
      </div>
    </div>
  );
};
