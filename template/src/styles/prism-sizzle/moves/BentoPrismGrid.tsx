import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_SANS,
  SPRING,
  anticipateOvershoot,
  bentoLayoutInterpolate,
  evalBeatPulse,
  hitstopWarp,
  seg,
  shockwaveRing,
  slotRollValue,
  specularSweepX,
  useFilm,
  wavefrontCascade,
} from '../../../core';
import {PrismMediaPlate, assertUniqueAudibleVideoSlots, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';
import {BentoChipRibbon, BentoKpiTile, BentoTelemetryTile, estimatePrismTextUnits} from './bentoTiles';
import {buildBentoLayouts} from './bentoLayout';
import {resolveBentoHitFrame} from './shared';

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
  const {frame, fps, width, safeBottom, time, assetsManifest} = useFilm();
  assertUniqueAudibleVideoSlots(assetsManifest, [heroMedia, tile1Media, tile2Media], fps);
  if (frame < startFrame || frame > endFrame) return null;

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

  const {pillStart, gridRects, focusRects} = buildBentoLayouts(width, safeBottom);

  const rects =
    local < hitAt - 12
      ? bentoLayoutInterpolate(pillStart, gridRects, seg(local, 0, 22), EASE.emphasizedDecel)
      : bentoLayoutInterpolate(gridRects, focusRects, seg(local, hitAt - 12, hitAt + 8), EASE.emphasizedDecel);

  const [heroR, kpiR, teleR, ribR] = rects;
  const contentAlpha = EASE.emphasizedDecel(seg(local, 0, 8)) * (1 - EASE.emphasizedAccel(seg(frame, endFrame - 7, endFrame)));
  const kpiRoll = slotRollValue(kpiValue, seg(local, 2, 34));
  const toggleOn = anticipateOvershoot(local, 14, 34, {pullback: 0.14, springCfg: SPRING.bouncy});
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
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: Math.max(
                24,
                Math.min(44, Math.floor(Math.max(180, heroR.w - 220) / estimatePrismTextUnits(heroTitle, 1.08, 0.72))),
              ),
              fontWeight: 800,
              lineHeight: 1.12,
              color: PRISM_COLORS.white,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              minWidth: 0,
            }}
          >
            {heroTitle}
          </div>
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

      <BentoKpiTile
        rect={kpiR}
        kpiLabel={kpiLabel}
        kpiValue={kpiValue}
        kpiRoll={kpiRoll}
        kpiUnit={kpiUnit}
        kpiCaption={kpiCaption}
        media={tile1Media}
        beatPulse={beatPulse}
        local={local}
        span={span}
        startFrame={startFrame}
        endFrame={endFrame}
      />
      <BentoTelemetryTile
        rect={teleR}
        telemetryLabel={telemetryLabel}
        telemetryValue={telemetryValue}
        toggleOn={toggleOn}
        media={tile2Media}
        beatPulse={beatPulse}
        wf={wf}
        local={local}
        span={span}
        startFrame={startFrame}
        endFrame={endFrame}
      />
      <BentoChipRibbon rect={ribR} local={local} chips={chips} />
    </div>
  );
};
