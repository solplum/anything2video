import React from 'react';
import {Img, staticFile} from 'remotion';
import {
  FONT_MONO,
  clamp01,
  resolveHybridPlate,
  useFilm,
  type AssetsManifest,
  type ResolvedHybridPlate,
} from '../../core';
import {PRISM_COLORS} from './palette';

export type PrismMediaFit = 'cover' | 'contain';
export type PrismMediaFrameKind = 'bleed' | 'browser' | 'device' | 'logo-plate';

export interface PrismMediaSlot {
  readonly assetId: string;
  readonly fit?: PrismMediaFit;
  readonly frame?: PrismMediaFrameKind;
  readonly label?: string;
  readonly scrim?: number;
  readonly punchZoom?: number;
  readonly matBg?: string;
}

export interface PrismMediaPlateProps {
  readonly slot: PrismMediaSlot;
  readonly width: number;
  readonly height: number;
  readonly radius?: number;
  readonly beatPulse?: number;
  readonly zoomProgress?: number;
  readonly accentColor?: string;
  readonly style?: React.CSSProperties;
}

export function resolvePrismMedia(
  assetsManifest: AssetsManifest | undefined,
  slot: PrismMediaSlot,
): ResolvedHybridPlate {
  return resolveHybridPlate(assetsManifest, slot.assetId, {allowedKinds: ['image', 'ai-image']});
}

export const PrismMediaPlate: React.FC<PrismMediaPlateProps> = ({
  slot,
  width,
  height,
  radius = 18,
  beatPulse = 0,
  zoomProgress = 0,
  accentColor = PRISM_COLORS.lime,
  style,
}) => {
  const {assetsManifest} = useFilm();
  const plate = resolvePrismMedia(assetsManifest, slot);
  if (width < 8 || height < 8) return null;

  const frameKind: PrismMediaFrameKind = slot.frame ?? 'bleed';
  const fit: PrismMediaFit = slot.fit ?? (frameKind === 'logo-plate' ? 'contain' : 'cover');
  const src = staticFile(plate.publicPath);

  const topChrome = frameKind === 'browser' ? 30 : 0;
  const bezelPad = frameKind === 'device' ? 6 : 0;
  const logoPadX = frameKind === 'logo-plate' ? Math.round(width * 0.16) : 0;
  const logoPadY = frameKind === 'logo-plate' ? Math.round(height * 0.16) : 0;

  const innerX = bezelPad + logoPadX;
  const innerY = topChrome + bezelPad + logoPadY;
  const innerW = Math.max(4, width - bezelPad * 2 - logoPadX * 2);
  const innerH = Math.max(4, height - topChrome - bezelPad * 2 - logoPadY * 2);

  const punchZoom = slot.punchZoom ?? 0.05;
  const zoom = 1 + clamp01(zoomProgress) * punchZoom + clamp01(beatPulse) * 0.035;
  const imgW = innerW * zoom;
  const imgH = innerH * zoom;
  const imgX = (innerW - imgW) * 0.5;
  const imgY = (innerH - imgH) * 0.5;

  const scrim = clamp01(slot.scrim ?? 0);
  const bg =
    slot.matBg ??
    (frameKind === 'logo-plate'
      ? 'rgba(16, 18, 26, 0.94)'
      : frameKind === 'browser' || frameKind === 'device'
        ? PRISM_COLORS.obsidianCard
        : PRISM_COLORS.obsidian);
  const border =
    frameKind === 'device'
      ? `1.5px solid ${accentColor}`
      : frameKind === 'browser'
        ? '1.5px solid rgba(255,255,255,0.16)'
        : frameKind === 'logo-plate'
          ? '1.5px solid rgba(255,255,255,0.2)'
          : undefined;

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        borderRadius: radius,
        overflow: 'hidden',
        backgroundColor: bg,
        border,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      <Img
        src={src}
        alt=""
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 1,
          height: 1,
          opacity: 0.01,
          pointerEvents: 'none',
        }}
      />

      {frameKind === 'browser' && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            height: topChrome,
            backgroundColor: '#161a26',
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            padding: '0 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxSizing: 'border-box',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 6}}>
            <span style={{width: 8, height: 8, borderRadius: 4, backgroundColor: PRISM_COLORS.magenta}} />
            <span style={{width: 8, height: 8, borderRadius: 4, backgroundColor: PRISM_COLORS.gold}} />
            <span style={{width: 8, height: 8, borderRadius: 4, backgroundColor: PRISM_COLORS.lime}} />
          </div>
          {slot.label && (
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 11,
                letterSpacing: '0.14em',
                color: PRISM_COLORS.mutedDark,
              }}
            >
              {slot.label}
            </span>
          )}
        </div>
      )}

      <div
        style={{
          position: 'absolute',
          left: innerX,
          top: innerY,
          width: innerW,
          height: innerH,
          borderRadius: frameKind === 'device' ? Math.max(4, radius - 6) : 0,
          overflow: 'hidden',
        }}
      >
        <svg
          width={innerW}
          height={innerH}
          viewBox={`0 0 ${innerW} ${innerH}`}
          style={{display: 'block'}}
        >
          <image
            href={src}
            x={imgX}
            y={imgY}
            width={imgW}
            height={imgH}
            preserveAspectRatio={fit === 'contain' ? 'xMidYMid meet' : 'xMidYMid slice'}
          />
        </svg>
      </div>

      {frameKind === 'device' && (
        <div
          style={{
            position: 'absolute',
            inset: 5,
            borderRadius: Math.max(4, radius - 5),
            border: '1px solid rgba(255,255,255,0.16)',
            pointerEvents: 'none',
          }}
        />
      )}

      {scrim > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(180deg, rgba(7,7,11,${Math.min(0.95, scrim * 0.82).toFixed(3)}) 0%, rgba(7,7,11,${(scrim * 0.14).toFixed(3)}) 38%, rgba(7,7,11,${(scrim * 0.34).toFixed(3)}) 66%, rgba(7,7,11,${Math.min(0.96, scrim * 1.45).toFixed(3)}) 100%)`,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};
