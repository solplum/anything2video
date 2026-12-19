import React from 'react';
import {
  EASE,
  FONT_MONO,
  FONT_NUM,
  FONT_SANS,
  FONT_SERIF,
  SPRING,
  chromaticShiftOffsets,
  evalBeatPulse,
  seg,
  specularSweepX,
  springTo,
  useFilm,
} from '../../../core';
import {PrismMediaPlate, resolvePrismMedia, type PrismMediaSlot} from '../media';
import {PRISM_COLORS} from '../palette';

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
