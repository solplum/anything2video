import React from 'react';
import {Img, OffthreadVideo, Sequence, staticFile} from 'remotion';
import {
  FONT_MONO,
  clamp01,
  useFilm,
  type AssetRecord,
  type AssetsManifest,
} from '../../core';
import {PRISM_COLORS} from './palette';

export type PrismMediaFit = 'cover' | 'contain';
export type PrismMediaFrameKind = 'bleed' | 'browser' | 'device' | 'logo-plate';
export type PrismMediaKind = 'image' | 'ai-image' | 'video';

export type ResolvedPrismMedia = AssetRecord & {
  readonly kind: PrismMediaKind;
  readonly publicPath: string;
};

export interface ResolvedPrismVideoPlayback {
  readonly trimBeforeFrames: number;
  readonly muted: boolean;
  readonly volume: number;
  readonly playbackRate: number;
  readonly objectPosition: string;
}

export interface PrismMediaSlot {
  readonly assetId: string;
  readonly fit?: PrismMediaFit;
  readonly frame?: PrismMediaFrameKind;
  readonly label?: string;
  readonly scrim?: number;
  readonly punchZoom?: number;
  readonly matBg?: string;
  readonly trimStartSec?: number;
  readonly muted?: boolean;
  readonly volume?: number;
  readonly playbackRate?: number;
  readonly objectPosition?: string;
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
  readonly startFrame?: number;
  readonly endFrame?: number;
}

export function resolvePrismVideoPlayback(slot: PrismMediaSlot, fps = 30): ResolvedPrismVideoPlayback {
  if (!Number.isFinite(fps) || fps <= 0) {
    throw new Error(`Invalid fps for Prism video playback: ${fps}`);
  }
  if (
    slot.trimStartSec !== undefined &&
    (!Number.isFinite(slot.trimStartSec) || slot.trimStartSec < 0)
  ) {
    throw new Error(`Invalid trimStartSec for Prism media "${slot.assetId}": ${slot.trimStartSec}`);
  }
  if (
    slot.volume !== undefined &&
    (!Number.isFinite(slot.volume) || slot.volume < 0 || slot.volume > 1)
  ) {
    throw new Error(`Invalid volume for Prism media "${slot.assetId}": ${slot.volume}`);
  }
  if (
    slot.playbackRate !== undefined &&
    (!Number.isFinite(slot.playbackRate) || slot.playbackRate <= 0)
  ) {
    throw new Error(`Invalid playbackRate for Prism media "${slot.assetId}": ${slot.playbackRate}`);
  }

  const trimBeforeFrames = Math.round((slot.trimStartSec ?? 0) * fps);
  const playbackRate = slot.playbackRate ?? 1;

  let muted: boolean;
  let volume: number;
  if (slot.muted === true) {
    muted = true;
    volume = 0;
  } else if (slot.muted === false) {
    const v = slot.volume ?? 1;
    muted = v === 0;
    volume = v;
  } else if (slot.volume !== undefined && slot.volume > 0) {
    muted = false;
    volume = slot.volume;
  } else {
    muted = true;
    volume = 0;
  }

  const objectPosition = slot.objectPosition?.trim() || 'center center';
  return {trimBeforeFrames, muted, volume, playbackRate, objectPosition};
}

export function resolvePrismMedia(
  assetsManifest: AssetsManifest | undefined,
  slot: PrismMediaSlot,
  fps = 30,
): ResolvedPrismMedia {
  const trimmed = slot.assetId.trim();
  if (!trimmed) {
    throw new Error('resolvePrismMedia() requires a non-empty assetId');
  }
  if (!assetsManifest || assetsManifest.policy === 'procedural') {
    throw new Error(
      `Prism media "${trimmed}" requires staged assets (--allow-real-assets, --assets-dir, or --allow-ai-images); procedural policy cannot render media plates`,
    );
  }
  const asset = assetsManifest.assets.find((entry) => entry.id === trimmed);
  if (!asset) {
    throw new Error(`Prism media "${trimmed}" not found in assetsManifest`);
  }
  if (asset.kind !== 'image' && asset.kind !== 'ai-image' && asset.kind !== 'video') {
    throw new Error(`Prism media "${trimmed}" must be image, ai-image, or video, received "${asset.kind}"`);
  }
  if (asset.kind === 'ai-image' && assetsManifest.policy !== 'ai-images' && assetsManifest.policy !== 'hybrid') {
    throw new Error(
      `AI Prism media "${trimmed}" requires policy "ai-images" or "hybrid" (got "${assetsManifest.policy}")`,
    );
  }
  if (
    (asset.kind === 'image' || asset.kind === 'video') &&
    assetsManifest.policy !== 'real-assets' &&
    assetsManifest.policy !== 'hybrid'
  ) {
    throw new Error(
      `Real Prism media "${trimmed}" requires policy "real-assets" or "hybrid" (got "${assetsManifest.policy}")`,
    );
  }
  if (!asset.publicPath || !asset.publicPath.trim()) {
    throw new Error(`Prism media "${trimmed}" is missing staged publicPath`);
  }
  if (asset.kind === 'video') {
    if (
      asset.durationSec === undefined ||
      !Number.isFinite(asset.durationSec) ||
      asset.durationSec <= 0 ||
      typeof asset.hasAudio !== 'boolean'
    ) {
      throw new Error(`Prism video "${trimmed}" is missing probed durationSec/hasAudio metadata; re-register the video asset`);
    }
    const playback = resolvePrismVideoPlayback(slot, fps);
    const trimSec = slot.trimStartSec ?? 0;
    const quantizedStartSec = playback.trimBeforeFrames / fps;
    if (trimSec >= asset.durationSec || quantizedStartSec >= asset.durationSec) {
      throw new Error(
        `Prism video "${trimmed}" trimStartSec (${trimSec}s -> ${quantizedStartSec.toFixed(4)}s) exceeds video duration (${asset.durationSec}s)`,
      );
    }
    if (asset.hasAudio === false && !playback.muted) {
      throw new Error(`Prism video "${trimmed}" has no audio stream; set muted: true or omit volume`);
    }
  }
  return {
    ...asset,
    kind: asset.kind,
    publicPath: asset.publicPath,
  };
}

export function assertUniqueAudibleVideoSlots(
  assetsManifest: AssetsManifest | undefined,
  slots: ReadonlyArray<PrismMediaSlot | undefined>,
  fps = 30,
): void {
  const audibleIds = new Set<string>();
  for (const slot of slots) {
    if (!slot) continue;
    const plate = resolvePrismMedia(assetsManifest, slot, fps);
    if (plate.kind !== 'video') continue;
    const playback = resolvePrismVideoPlayback(slot, fps);
    if (playback.muted || playback.volume <= 0) continue;
    if (audibleIds.has(plate.id)) {
      throw new Error(
        `Prism video "${plate.id}" cannot play unmuted audio in multiple concurrent slots; mute duplicates or use distinct clips`,
      );
    }
    audibleIds.add(plate.id);
  }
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
  startFrame,
  endFrame,
}) => {
  const {assetsManifest, fps} = useFilm();
  const plate = resolvePrismMedia(assetsManifest, slot, fps);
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

  const playback = plate.kind === 'video' ? resolvePrismVideoPlayback(slot, fps) : null;
  const clipStart = Math.max(1, Math.round(startFrame ?? 1));
  const clipFrom = clipStart - 1;
  const clipDuration = endFrame !== undefined ? Math.max(1, Math.round(endFrame) - clipStart + 1) : undefined;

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
      {plate.kind !== 'video' && (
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
      )}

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
        {playback ? (
          <Sequence from={clipFrom} durationInFrames={clipDuration} layout="none">
            <OffthreadVideo
              src={src}
              trimBefore={playback.trimBeforeFrames > 0 ? playback.trimBeforeFrames : undefined}
              muted={playback.muted}
              volume={playback.volume}
              playbackRate={playback.playbackRate}
              style={{
                position: 'absolute',
                left: Math.round(imgX),
                top: Math.round(imgY),
                width: Math.max(4, Math.round(imgW)),
                height: Math.max(4, Math.round(imgH)),
                objectFit: fit,
                objectPosition: playback.objectPosition,
                display: 'block',
              }}
            />
          </Sequence>
        ) : (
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
        )}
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
