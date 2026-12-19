import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_SERIF,
  clamp01,
  evalBeatPulse,
  irisBladeTransforms,
  pickBeatHitFrame,
  seg,
  specularSweepX,
  springImpulse,
  useFilm,
} from '../../../core';
import {PrismMediaPlate, resolvePrismMedia, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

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
