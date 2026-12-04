import React from 'react';
import {Img, staticFile} from 'remotion';
import {
  SPRING, clamp01, easeInOutCubic, fbm1, seg, springStep, useFilm, zlerp,
  type AssetsManifest, type ManifestBuilder, type SoundEvent,
} from '../../core';
import {EngravingPlate, SealRelief, type ArchivalArtworkVariant} from './artwork';
import {ARCHIVAL_COLORS as C} from './palette';
import {DustMotes} from './stage';

export type ArchivalBounds = {x: number; y: number; width: number; height: number};
export type ArchivalFrameSpan = {startFrame: number; endFrame: number};
export type ArchivalMoveSound = 'parchment_turn' | 'wax_seal' | 'archival_swell' | 'camera_focus';
export type ArchivalMoveCue = Omit<SoundEvent, 'type'> & {type: ArchivalMoveSound};

const gains: Record<ArchivalMoveSound, number> = {
  parchment_turn: 0.58, wax_seal: 0.55, archival_swell: 0.38, camera_focus: 0.44,
};

export function emitArchivalMoveEvents(manifest: ManifestBuilder, cues: readonly ArchivalMoveCue[]): void {
  for (const {gain, ...cue} of cues) manifest.event({...cue, gain: gain ?? gains[cue.type]});
}

function stagedImage(manifest: AssetsManifest | undefined, id: string | undefined, component: string) {
  if (id === undefined) return undefined;
  if (manifest?.policy !== 'real-assets' && manifest?.policy !== 'ai-images' && manifest?.policy !== 'hybrid') {
    throw new Error(`${component}: image "${id}" is locked; enable real or AI image assets before staging it`);
  }
  const asset = manifest.assets.find((record) => record.id === id);
  if (!asset) throw new Error(`${component}: asset "${id}" is missing from the assets manifest`);
  if (asset.kind !== 'image' && asset.kind !== 'ai-image') {
    throw new Error(`${component}: asset "${id}" must be an image or ai-image (received ${asset.kind})`);
  }
  if (!asset.publicPath?.trim()) throw new Error(`${component}: image "${id}" is missing a staged publicPath`);
  return staticFile(asset.publicPath);
}

const preloadImgStyle: React.CSSProperties = {
  position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none',
};

function DeterministicStagedImage({src, width, height, fit}: {
  src: string; width: number; height: number; fit: 'slice' | 'meet';
}) {
  return (
    <>
      <Img src={src} style={preloadImgStyle} />
      <svg
        aria-hidden="true"
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        style={{display: 'block'}}
      >
        <image href={src} width={width} height={height} preserveAspectRatio={`xMidYMid ${fit}`} />
      </svg>
    </>
  );
}
const cornerRivets = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'].map((point) =>
  `radial-gradient(circle at 50% 50%, #fff0b2 0.8px, #825a31 2.1px, transparent 2.7px) ${point} / 10px 10px no-repeat`,
).join(', ');

export type ArchivalKenBurnsProps = ArchivalBounds & ArchivalFrameSpan & {
  startScale: number;
  endScale: number;
  startFocus?: readonly [number, number];
  endFocus?: readonly [number, number];
  frameStyle?: 'brass' | 'vellum' | 'borderless';
  variant?: ArchivalArtworkVariant;
  assetId?: string;
  children?: React.ReactNode;
};

function focusOffset(size: number, focus: number, scale: number) {
  const available = size * (1 - scale);
  return scale < 1 ? available / 2 : Math.min(0, Math.max(available, size * (0.5 - clamp01(focus) * scale)));
}

export function ArchivalKenBurns({
  x, y, width, height, startScale, endScale, startFocus = [0.5, 0.5], endFocus = startFocus,
  startFrame, endFrame, frameStyle = 'brass', variant = 'architecture', assetId, children,
}: ArchivalKenBurnsProps) {
  const {frame, assetsManifest} = useFilm();
  const src = stagedImage(assetsManifest, assetId, 'ArchivalKenBurns');
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.24 * raw + 0.76 * easeInOutCubic(raw);
  const breath = 0.008 * fbm1(`kb-${x}-${y}`, frame / 40, 2);
  const scale = zlerp(startScale, endScale, p) + breath;
  const focusX = startFocus[0] + (endFocus[0] - startFocus[0]) * p;
  const focusY = startFocus[1] + (endFocus[1] - startFocus[1]) * p;
  const rim = frameStyle === 'brass' ? 10 : frameStyle === 'vellum' ? 14 : 0;
  const pictureWidth = width - 2 * rim;
  const pictureHeight = height - 2 * rim;
  if (![pictureWidth, pictureHeight].every((size) => Number.isFinite(size) && size > 0)) {
    throw new Error(`ArchivalKenBurns requires a positive picture area inside its ${frameStyle} frame`);
  }
  const dx = focusOffset(pictureWidth, focusX, scale);
  const dy = focusOffset(pictureHeight, focusY, scale);
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height,
      background: frameStyle === 'brass' ? `linear-gradient(138deg, #edcc8e, #856238 40%, ${C.gold} 70%, #553924)`
        : frameStyle === 'vellum' ? `linear-gradient(135deg, ${C.parchment}, ${C.vellum} 65%, #a7865f)` : undefined,
      boxShadow: rim ? '0 3px 0 #1d140e, 0 18px 32px #110c0ab8, inset 0 0 0 1px #f8db994d' : undefined,
    }}>
      <div style={{
        position: 'absolute', inset: rim, overflow: 'hidden',
        background: rim ? '#84664a' : 'transparent', outline: rim ? '1px solid #5a3d27' : undefined,
      }}>
        <div style={{
          position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
        }}>
          {src ? <DeterministicStagedImage src={src} width={pictureWidth} height={pictureHeight} fit="slice" />
            : children ?? <EngravingPlate variant={variant} />}
        </div>
        {rim > 0 && <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', boxShadow: 'inset 0 1px 17px 1px #25190e61',
        }} />}
      </div>
      {frameStyle === 'brass' && <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', background: cornerRivets,
      }} />}
    </div>
  );
}

export type ParallaxCutoutProps = ArchivalBounds & ArchivalFrameSpan & {
  assetId?: string;
  rim?: 'paper' | 'brass';
  float?: number;
  children?: React.ReactNode;
};

export function ParallaxCutout({
  x, y, width, height, startFrame, endFrame, assetId, rim = 'paper', float = 5, children,
}: ParallaxCutoutProps) {
  const {frame, fps = 30, assetsManifest} = useFilm();
  const src = stagedImage(assetsManifest, assetId, 'ParallaxCutout');
  if (frame < startFrame) return null;
  const spanSec = Math.max(0.3, (endFrame - startFrame) / fps);
  const p = springStep(Math.max(0, (frame - startFrame) / fps) * (0.95 / spanSec), SPRING.gentle);
  const driftX = float * 0.48 * fbm1(`cutout-x-${x}`, frame / 34, 2);
  const driftY = float * 0.85 * fbm1(`cutout-y-${y}`, frame / 28, 2);
  const slideY = 26 * (1 - p) - driftY;
  const contour = rim === 'brass' ? C.gold : C.parchment;
  const revealClip = Math.max(0, Math.min(100, 100 * (1 - Math.min(1, p * 2.1))));
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height,
      clipPath: revealClip > 0.2 ? `inset(0 0 ${revealClip.toFixed(1)}% 0)` : undefined,
      transformOrigin: '50% 90%', transform: `translate(${driftX.toFixed(2)}px, ${slideY.toFixed(2)}px) scale(${(0.96 + 0.04 * p).toFixed(4)})`,
      filter: 'drop-shadow(2px 6px 3px #1a100bd9) drop-shadow(8px 14px 8px #130d0b99)',
    }}>
      <div style={{
        width: '100%', height: '100%',
        filter: `drop-shadow(0 -1px 0 ${contour}) drop-shadow(-1px 1px 0 ${contour}) drop-shadow(2px 1px 0 #8f6d43)`,
      }}>
        {src ? <DeterministicStagedImage src={src} width={width} height={height} fit="meet" /> : children ?? <SealRelief />}
      </div>
    </div>
  );
}

export type ArchivalFocusRingProps = ArchivalBounds & ArchivalFrameSpan & {
  ink?: 'vermilion' | 'gold';
  toFrame?: number;
};

export function ArchivalFocusRing({
  x, y, width, height, startFrame, endFrame, ink = 'vermilion', toFrame = Infinity,
}: ArchivalFocusRingProps) {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const spanSec = Math.max(0.25, (endFrame - startFrame) / fps);
  const p = clamp01(springStep(Math.max(0, (frame - startFrame) / fps) * (1.1 / spanSec), SPRING.snappy));
  const breath = 1 + 0.018 * fbm1(`ring-${x}`, frame / 18, 2);
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', left: x, top: y, width, height, pointerEvents: 'none',
      transform: `scale(${breath.toFixed(4)})`,
    }}>
      <div style={{
        position: 'absolute', inset: '-28%', opacity: Math.min(1, p * 1.4),
        background: 'radial-gradient(ellipse at 49% 48%, #ffe3a84f, #f4bf6d26 32%, #ffcf6d0b 51%, transparent 70%)',
      }} />
      <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" style={{overflow: 'visible'}}>
        <g fill="none" opacity={Math.min(1, p * 9)} strokeLinecap="round" strokeLinejoin="round">
          <path d="M68 11C45-1 14 10 8 37S10 84 31 92 77 95 89 70 102 24 71 13"
            pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - p} vectorEffect="non-scaling-stroke"
            stroke={C.parchment} strokeWidth="9.5" opacity="0.62" />
          <path d="M68 11C45-1 14 10 8 37S10 84 31 92 77 95 89 70 102 24 71 13"
            pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - p} vectorEffect="non-scaling-stroke"
            stroke={C[ink]} strokeWidth="5.8" />
          <path d="M62 9C34 4 15 14 8 39M15 77Q22 91 39 94M76 92Q90 83 93 67"
            pathLength="1" strokeDasharray="1 1" strokeDashoffset={1 - p} vectorEffect="non-scaling-stroke"
            stroke={C[ink]} strokeWidth="2.1" opacity="0.78" />
        </g>
      </svg>
    </div>
  );
}

export type ArchivalDustCurtainProps = Partial<ArchivalBounds> & {seed?: number | string; opacity?: number};

export function ArchivalDustCurtain({x = 0, y = 0, width, height, seed = 'curtain', opacity = 0.68}: ArchivalDustCurtainProps) {
  const {frame, width: screenWidth, safeBottom} = useFilm();
  const drift = 50 + 9 * Math.sin(frame / 133);
  const w = width ?? screenWidth;
  const h = height ?? safeBottom;
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', left: x, top: y, width: w, height: h, pointerEvents: 'none', opacity,
      background: [
        `radial-gradient(ellipse 44% 34% at ${drift}% 73%, ${C.mist}, transparent 100%)`,
        'radial-gradient(ellipse 48% 15% at 69% 81%, #fbc67e1f, transparent 100%)',
      ].join(', '),
    }}>
      <DustMotes width={w} height={h} count={31} seed={seed} intensity={0.9} />
    </div>
  );
}
