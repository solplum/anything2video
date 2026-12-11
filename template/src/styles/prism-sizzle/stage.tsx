import React from 'react';
import {staticFile} from 'remotion';
import {
  FONT_MONO,
  FONT_SANS,
  Vignette,
  anamorphicFlareLayers,
  cameraCssTransform,
  clamp01,
  useFilm,
  usePreloadTexture,
  type CameraState,
} from '../../core';
import {PRISM_COLORS, getPrismPolarity, type PrismPolarity} from './palette';

export interface AnamorphicFlareOverlayProps {
  intensity: number;
  cx?: number;
  cy?: number;
  tint?: 'sapphire' | 'prism' | 'gold';
}

export const AnamorphicFlareOverlay: React.FC<AnamorphicFlareOverlayProps> = ({
  intensity,
  cx,
  cy,
  tint = 'sapphire',
}) => {
  const {width, safeBottom} = useFilm();
  const amp = clamp01(intensity);
  if (amp <= 0.01) return null;

  const fx = cx ?? width * 0.5;
  const fy = cy ?? safeBottom * 0.5;
  const flare = anamorphicFlareLayers(fx, fy, amp, width);

  const streakGrad =
    tint === 'prism'
      ? `linear-gradient(90deg, rgba(43,89,255,0) 0%, rgba(43,89,255,0.75) 28%, rgba(200,255,0,0.92) 50%, rgba(255,42,133,0.75) 72%, rgba(255,42,133,0) 100%)`
      : tint === 'gold'
        ? `linear-gradient(90deg, rgba(245,190,107,0) 0%, rgba(245,190,107,0.72) 34%, rgba(255,230,184,0.96) 50%, rgba(245,190,107,0.72) 66%, rgba(245,190,107,0) 100%)`
        : `linear-gradient(90deg, rgba(74,158,255,0) 0%, rgba(74,158,255,0.72) 34%, rgba(255,230,184,0.95) 50%, rgba(74,158,255,0.72) 66%, rgba(74,158,255,0) 100%)`;

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: flare.alpha}}>
      <div
        style={{
          position: 'absolute',
          left: fx - flare.coreRadius,
          top: fy - flare.coreRadius,
          width: flare.coreRadius * 2,
          height: flare.coreRadius * 2,
          borderRadius: flare.coreRadius,
          background:
            tint === 'prism'
              ? 'radial-gradient(circle, rgba(255,255,255,0.45) 0%, rgba(200,255,0,0.2) 45%, rgba(43,89,255,0) 75%)'
              : 'radial-gradient(circle, rgba(255,230,184,0.44) 0%, rgba(74,158,255,0.22) 46%, rgba(74,158,255,0) 76%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: flare.streakX,
          top: flare.streakY,
          width: flare.streakW,
          height: flare.streakH,
          background: streakGrad,
        }}
      />
      {flare.ghosts.map((g, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: g.x - g.r,
            top: g.y - g.r,
            width: g.r * 2,
            height: g.r * 2,
            borderRadius: g.r,
            border: '1.5px solid rgba(158, 203, 255, 0.42)',
            background: 'radial-gradient(circle, rgba(74,158,255,0.12) 0%, rgba(74,158,255,0) 72%)',
            opacity: g.alpha,
          }}
        />
      ))}
    </div>
  );
};

export interface PrismStageProps {
  polarity?: PrismPolarity;
  cam?: CameraState;
  reelLabel?: string;
  showViewfinder?: boolean;
  flareIntensity?: number;
  flareTint?: 'sapphire' | 'prism' | 'gold';
  vignetteStrength?: number;
  children?: React.ReactNode;
}

export const PrismStage: React.FC<PrismStageProps> = ({
  polarity = 'obsidian',
  cam,
  reelLabel = 'LAUNCH // REEL 26',
  showViewfinder = true,
  flareIntensity = 0,
  flareTint = 'sapphire',
  vignetteStrength = 0.22,
  children,
}) => {
  usePreloadTexture('textures/dust.png');
  const {frame, fps, width, height, safeBottom} = useFilm();
  const pal = getPrismPolarity(polarity);
  const isPortrait = width < height;

  const totalSec = Math.floor((frame - 1) / fps);
  const subFrame = (frame - 1) % fps;
  const timecode = `00:00:${String(totalSec).padStart(2, '0')}:${String(subFrame).padStart(2, '0')}`;
  const isLightBg = polarity === 'chalk' || polarity === 'lime' || polarity === 'titanium';

  return (
    <div
      style={{
        width,
        height,
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: pal.bg,
        fontFamily: FONT_SANS,
      }}
    >
      {/* Subtle daylight or dark-stage ambient gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: isLightBg
            ? 'radial-gradient(ellipse 110% 70% at 50% 18%, rgba(255,255,255,0.68) 0%, rgba(255,255,255,0) 72%)'
            : 'radial-gradient(ellipse 90% 62% at 50% 48%, rgba(74,158,255,0.12) 0%, rgba(245,190,107,0.06) 44%, rgba(7,7,11,0) 78%)',
          pointerEvents: 'none',
        }}
      />

      {/* Preloaded dust texture */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: isLightBg ? 0.04 : 0.08,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '512px 512px',
          mixBlendMode: isLightBg ? 'multiply' : 'screen',
          pointerEvents: 'none',
        }}
      />

      {/* Safe-area stage container (respects safeBottom and optional camera transform) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width,
          height: safeBottom,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: cam ? cameraCssTransform(cam, width, safeBottom) : undefined,
            transformOrigin: '0 0',
          }}
        >
          {children}
        </div>
        <AnamorphicFlareOverlay intensity={flareIntensity} tint={flareTint} />
      </div>

      {/* Persistent broadcast viewfinder strip */}
      {showViewfinder && (
        <div
          style={{
            position: 'absolute',
            left: isPortrait ? 36 : 48,
            right: isPortrait ? 36 : 48,
            top: isPortrait ? 28 : 26,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: FONT_MONO,
            fontSize: isPortrait ? 15 : 16,
            letterSpacing: '0.16em',
            color: isLightBg ? PRISM_COLORS.ink : PRISM_COLORS.mutedDark,
            opacity: isLightBg ? 0.72 : 0.84,
            pointerEvents: 'none',
          }}
        >
          <span>{timecode}</span>
          <span>{reelLabel}</span>
        </div>
      )}

      <Vignette strength={vignetteStrength} />
    </div>
  );
};
