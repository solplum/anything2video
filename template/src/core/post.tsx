import React from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';
import {useFilm} from './film';
import {EASE, blurFromVelocity, noise1} from './motion';
import {hashSeed} from './rand';
import {clamp01, seg, stepFrame} from './time';

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

export const Vignette: React.FC<{strength?: number; color?: string}> = ({
  strength = 0.34,
  color = 'rgba(0,0,0,1)',
}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      opacity: strength,
      background: `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 54%, ${color} 100%)`,
    }}
  />
);

export const LightFalloff: React.FC<{
  x?: number;
  y?: number;
  radius?: number;
  opacity?: number;
  warmth?: string;
}> = ({x = 240, y = 160, radius = 980, opacity = 0.08, warmth = '255, 240, 210'}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background: `radial-gradient(circle ${radius}px at ${x}px ${y}px, rgba(${warmth}, ${opacity}) 0%, rgba(${warmth}, 0) 70%)`,
    }}
  />
);

const texturePromises = new Map<string, Promise<void>>();
const retainedTextureImages = new Map<string, HTMLImageElement>();
const useIsoLayoutEffect = typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect;

function ensureTextureLoaded(src: string): Promise<void> {
  const cached = texturePromises.get(src);
  if (cached) return cached;
  const p = new Promise<void>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'sync';
    retainedTextureImages.set(src, img);
    const finish = () => {
      const settle = () =>
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (typeof img.decode === 'function') {
        img.decode().then(settle, settle);
      } else {
        settle();
      }
    };
    img.onload = finish;
    img.onerror = () => {
      texturePromises.delete(src);
      retainedTextureImages.delete(src);
      reject(new Error(`Failed to preload texture: ${src}`));
    };
    img.src = src;
  });
  texturePromises.set(src, p);
  return p;
}

/** Preloads and decodes a background texture behind Remotion delayRender so CSS background-image stays deterministic across cold/warm frames. */
export function usePreloadTexture(publicPath: string): void {
  const src = staticFile(publicPath);
  useIsoLayoutEffect(() => {
    if (typeof Image === 'undefined') return;
    const handle = delayRender(`texture:${publicPath}`);
    let settled = false;
    ensureTextureLoaded(src).then(
      () => {
        if (!settled) {
          settled = true;
          continueRender(handle);
        }
      },
      (err) => {
        if (!settled) {
          settled = true;
          cancelRender(err);
        }
      }
    );
    return () => {
      if (!settled) {
        settled = true;
        continueRender(handle);
      }
    };
  }, [publicPath, src]);
}

/** Deterministic SVG turbulence film grain stepped at 12fps (integer seed). */
export const FilmGrain: React.FC<{
  strength?: number;
  stepFps?: number;
  baseFrequency?: number;
  seed?: number;
}> = ({strength = 0.08, stepFps = 12, baseFrequency = 0.75, seed = 1}) => {
  const {frame} = useFilm();
  const fid = `grain-${safeId(React.useId())}`;
  const stepped = stepFrame(frame, stepFps, 30);
  const turbSeed = (hashSeed('film-grain', seed, stepped) % 9973) + 1;
  return (
    <svg
      width="100%"
      height="100%"
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        opacity: strength,
        mixBlendMode: 'overlay',
      }}
    >
      <defs>
        <filter id={fid} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={baseFrequency}
            numOctaves={2}
            seed={turbSeed}
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>
      <rect width="100%" height="100%" filter={`url(#${fid})`} />
    </svg>
  );
};

/** Subtle mechanical projector gate weave (24/12fps film frame jitter). */
export const GateWeave: React.FC<{
  amp?: number;
  rotDeg?: number;
  seed?: number | string;
  children: React.ReactNode;
}> = ({amp = 1.6, rotDeg = 0.08, seed = 'gate', children}) => {
  const {frame} = useFilm();
  const t = frame / 30;
  const dx = noise1(`${seed}:wx`, t * 2.4) * amp;
  const dy = noise1(`${seed}:wy`, t * 2.7 + 11.3) * amp;
  const rot = noise1(`${seed}:wr`, t * 1.9 + 5.7) * rotDeg;
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(3)}deg)`,
      }}
    >
      {children}
    </div>
  );
};

/** CRT optical post overlay: scanlines, slow roll bar, bloom edge, and deterministic flicker. */
export const CrtFilter: React.FC<{
  scanlineOpacity?: number;
  flickerAmp?: number;
  rollSpeed?: number;
  bloomOpacity?: number;
  tint?: string;
}> = ({
  scanlineOpacity = 0.2,
  flickerAmp = 0.035,
  rollSpeed = 0.14,
  bloomOpacity = 0.12,
  tint = '52, 211, 153',
}) => {
  const {frame, width, height} = useFilm();
  const t = frame / 30;
  const flicker = 1 - flickerAmp * (0.5 + 0.5 * noise1('crt-flicker', t * 7.5));
  const rollY = ((t * rollSpeed) % 1.25) - 0.15;
  const rollTop = (rollY * height).toFixed(1);
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: flicker}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: scanlineOpacity,
          backgroundImage: 'repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.75) 3px, rgba(0,0,0,0.75) 4px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${rollTop}px`,
          height: Math.round(height * 0.14),
          background: `linear-gradient(to bottom, rgba(${tint}, 0), rgba(${tint}, 0.08), rgba(${tint}, 0))`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: `inset 0 0 ${Math.round(width * 0.06)}px rgba(${tint}, ${bloomOpacity})`,
        }}
      />
    </div>
  );
};

/**
 * Applies velocity-proportional directional blur to fast-moving child elements.
 * Automatically disables blur below `min` px/frame to avoid overhead on settled frames.
 */
export const DirectionalBlur: React.FC<{
  vx: number;
  vy: number;
  shutter?: number;
  cap?: number;
  min?: number;
  children: React.ReactNode;
}> = ({vx, vy, shutter = 0.5, cap = 12, min = 6, children}) => {
  const fid = `dirblur-${safeId(React.useId())}`;
  const spec = blurFromVelocity(vx, vy, {shutter, cap, min});
  if (!spec) return <>{children}</>;
  const rad = (spec.angle * Math.PI) / 180;
  const sx = Math.abs(spec.stdX * Math.cos(rad));
  const sy = Math.abs(spec.stdX * Math.sin(rad));
  return (
    <>
      <svg width={0} height={0} style={{position: 'absolute', pointerEvents: 'none'}}>
        <defs>
          <filter id={fid} x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={`${sx.toFixed(2)} ${sy.toFixed(2)}`} />
          </filter>
        </defs>
      </svg>
      <div style={{position: 'absolute', inset: 0, filter: `url(#${fid})`}}>{children}</div>
    </>
  );
};

export interface TransitionWindow {
  /** Normalized progress in [0, 1] across the transition window. */
  p: number;
  /** True during the transition overlap window. */
  active: boolean;
  /** Outgoing layer should render (always overlaps incoming by >= 4 frames). */
  showOut: boolean;
  /** Incoming layer should render. */
  showIn: boolean;
}

/**
 * Computes an overlap-guaranteed transition window centered around `at` with duration `dur` (>= 6 frames).
 */
export function transitionWindow(frame: number, at: number, dur = 12): TransitionWindow {
  const safeDur = Math.max(6, dur);
  const start = at - Math.floor(safeDur / 2);
  const end = start + safeDur;
  const p = seg(frame, start, end);
  return {
    p,
    active: frame >= start && frame <= end,
    showOut: frame <= end,
    showIn: frame >= start,
  };
}

export const WhipPan: React.FC<{
  at: number;
  dur?: number;
  direction?: 'left' | 'right' | 'up' | 'down';
  outgoing: React.ReactNode;
  incoming: React.ReactNode;
}> = ({at, dur = 12, direction = 'left', outgoing, incoming}) => {
  const {frame, width, height} = useFilm();
  const win = transitionWindow(frame, at, dur);
  const e = EASE.glide(win.p);
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const horiz = direction === 'left' || direction === 'right';
  const span = horiz ? width : height;
  const outOffset = sign * e * span;
  const inOffset = sign * (e - 1) * span;
  // Approximate instantaneous pixel velocity across the transition curve.
  const ePrev = EASE.glide(clamp01(win.p - 1 / Math.max(6, dur)));
  const vel = (e - ePrev) * span;
  const vx = horiz ? sign * vel : 0;
  const vy = horiz ? 0 : sign * vel;
  const outX = horiz ? outOffset : 0;
  const outY = horiz ? 0 : outOffset;
  const inX = horiz ? inOffset : 0;
  const inY = horiz ? 0 : inOffset;

  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      {win.showOut && (
        <DirectionalBlur vx={vx} vy={vy} min={8} cap={14}>
          <div style={{position: 'absolute', inset: 0, transform: `translate(${outX.toFixed(1)}px, ${outY.toFixed(1)}px)`}}>
            {outgoing}
          </div>
        </DirectionalBlur>
      )}
      {win.showIn && (
        <DirectionalBlur vx={vx} vy={vy} min={8} cap={14}>
          <div style={{position: 'absolute', inset: 0, transform: `translate(${inX.toFixed(1)}px, ${inY.toFixed(1)}px)`}}>
            {incoming}
          </div>
        </DirectionalBlur>
      )}
    </div>
  );
};

export const PushTransition: React.FC<{
  at: number;
  dur?: number;
  direction?: 'left' | 'right' | 'up' | 'down';
  outgoing: React.ReactNode;
  incoming: React.ReactNode;
}> = ({at, dur = 14, direction = 'left', outgoing, incoming}) => {
  const {frame, width, height} = useFilm();
  const win = transitionWindow(frame, at, dur);
  const e = EASE.emphasizedDecel(win.p);
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const horiz = direction === 'left' || direction === 'right';
  const span = horiz ? width : height;
  const outOffset = sign * e * span;
  const inOffset = sign * (e - 1) * span;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      {win.showOut && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate(${(horiz ? outOffset : 0).toFixed(1)}px, ${(horiz ? 0 : outOffset).toFixed(1)}px)`,
          }}
        >
          {outgoing}
        </div>
      )}
      {win.showIn && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate(${(horiz ? inOffset : 0).toFixed(1)}px, ${(horiz ? 0 : inOffset).toFixed(1)}px)`,
          }}
        >
          {incoming}
        </div>
      )}
    </div>
  );
};

export const IrisTransition: React.FC<{
  at: number;
  dur?: number;
  cx?: number;
  cy?: number;
  outgoing: React.ReactNode;
  incoming: React.ReactNode;
}> = ({at, dur = 16, cx, cy, outgoing, incoming}) => {
  const {frame, width, height} = useFilm();
  const win = transitionWindow(frame, at, dur);
  const ox = cx ?? width / 2;
  const oy = cy ?? height / 2;
  const maxR = Math.hypot(Math.max(ox, width - ox), Math.max(oy, height - oy));
  const r = EASE.emphasizedDecel(win.p) * maxR;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      {win.showOut && <div style={{position: 'absolute', inset: 0}}>{outgoing}</div>}
      {win.showIn && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            clipPath: win.p >= 1 ? undefined : `circle(${r.toFixed(1)}px at ${ox.toFixed(1)}px ${oy.toFixed(1)}px)`,
          }}
        >
          {incoming}
        </div>
      )}
    </div>
  );
};
