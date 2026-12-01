import React from 'react';
import {Img, staticFile} from 'remotion';
import {clamp01} from './easing';
import {fitSize} from './textfit';
import {FONT_BODY} from './Fonts';

export const SAND_PALETTE = {
  glowLight: '#f6d58e',
  glowEdge: '#e9a04a',
  sandDark: '#3a2716',
  sandMid: '#6b4a2b',
  ridge: '#24170c',
  inkLight: '#fff1cf',
  mutedLight: '#f6e2b3',
  inkDark: '#3a2716',
  mutedDark: '#4a311c',
};

export const hashStr = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

export const SandBoard: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse 68% 62% at 50% 48%, ${SAND_PALETTE.glowLight} 0%, ${SAND_PALETTE.glowEdge} 62%, #b56c24 100%)`,
      }}
    />
    <div style={{position: 'absolute', inset: 0, backgroundColor: SAND_PALETTE.sandDark, opacity: 0.84}} />
    <Img
      src={staticFile('textures/sand_thickness.png')}
      style={{position: 'absolute', inset: 0, width: 1280, height: 720, mixBlendMode: 'multiply', opacity: 0.64}}
    />
    <div
      style={{
        position: 'absolute',
        inset: 0,
        backgroundImage: `url(${staticFile('textures/sand_grain.png')})`,
        backgroundSize: '512px 512px',
        opacity: 0.6,
        pointerEvents: 'none',
      }}
    />
  </div>
);

export const SandPost: React.FC = () => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none',
      background: 'radial-gradient(ellipse 90% 84% at 50% 48%, transparent 66%, rgba(36,23,12,0.52) 100%)',
      border: '12px solid #2b1c10',
      boxSizing: 'border-box',
    }}
  />
);

export const HandShadow: React.FC<{x: number; y: number; opacity?: number}> = ({x, y, opacity = 0.2}) => {
  const op = Math.min(0.22, Math.max(0, opacity));
  if (op <= 0.01) return null;
  return (
    <div style={{position: 'absolute', left: x, top: y, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: -16,
          top: -120,
          width: 36,
          height: 240,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(246,213,142,0.42), transparent 72%)',
          filter: 'blur(9px)',
          opacity: op * 1.2,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -58,
          top: -125,
          width: 125,
          height: 250,
          borderRadius: '48%',
          background: 'radial-gradient(ellipse at 45% 45%, rgba(20,11,4,0.82), rgba(20,11,4,0) 74%)',
          transform: 'rotate(-14deg)',
          filter: 'blur(18px)',
          opacity: op,
        }}
      />
    </div>
  );
};

export const GranularSweepReveal: React.FC<{
  id?: string;
  N: number;
  startF: number;
  dur: number;
  x0: number;
  x1: number;
  y0?: number;
  y1?: number;
  reverse?: boolean;
  crispEdge?: boolean;
  seed?: number;
  children: React.ReactNode;
}> = ({id, N, startF, dur, x0, x1, y0 = 0, y1 = 720, reverse = false, crispEdge = false, seed = 7, children}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const local = N - startF;
  if (!reverse && local > dur) return <>{children}</>;
  if (reverse && local < 0) return <>{children}</>;
  if (!reverse && local < 0) return null;

  const u = clamp01(local / Math.max(1, dur));
  const front = x0 + (x1 - x0) * u;
  const band = crispEdge ? 34 : Math.max(28, Math.abs(x1 - x0) * 0.14);
  const safeId = `${id || 's'}-${uid}`;
  const maskId = `gsweep-${safeId}`;
  const filtId = `gsweepf-${safeId}`;
  const gradId = `gsweepg-${safeId}`;

  return (
    <>
      <svg width={0} height={0} style={{position: 'absolute', pointerEvents: 'none'}}>
        <defs>
          <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1={front - band} y1={0} x2={front + band} y2={0}>
            <stop offset="0%" stopColor={reverse ? '#000000' : '#ffffff'} />
            <stop offset="100%" stopColor={reverse ? '#ffffff' : '#000000'} />
          </linearGradient>
          <filter id={filtId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={crispEdge ? '0.12' : '0.16'} numOctaves="3" seed={seed} result="noise" />
            <feComposite in="SourceGraphic" in2="noise" operator="arithmetic" k1="0" k2={crispEdge ? '0.82' : '0.72'} k3={crispEdge ? '0.32' : '0.48'} k4={crispEdge ? '-0.06' : '-0.15'} result="mixed" />
            <feComponentTransfer in="mixed">
              <feFuncR type="discrete" tableValues={crispEdge ? '0 0 0 1 1' : '0 0 0.25 0.85 1'} />
              <feFuncG type="discrete" tableValues={crispEdge ? '0 0 0 1 1' : '0 0 0.25 0.85 1'} />
              <feFuncB type="discrete" tableValues={crispEdge ? '0 0 0 1 1' : '0 0 0.25 0.85 1'} />
            </feComponentTransfer>
          </filter>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={1280} height={720}>
            <rect
              x={Math.min(x0, x1) - 40}
              y={y0}
              width={Math.abs(x1 - x0) + 80}
              height={y1 - y0}
              fill={`url(#${gradId})`}
              filter={`url(#${filtId})`}
            />
          </mask>
        </defs>
      </svg>
      <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `url(#${maskId})`, maskImage: `url(#${maskId})`}}>
        {children}
      </div>
    </>
  );
};

export const SandWipe: React.FC<{
  N: number;
  from: number;
  to: number;
  isFirst?: boolean;
  isLast?: boolean;
  children: React.ReactNode;
}> = ({N, from, to, isFirst, isLast, children}) => {
  const wipeDur = 14;
  const wipeStart = to - wipeDur + 1;
  const inWipe = !isLast && to - from > 20 && N >= wipeStart;
  const inOp = isFirst ? 1 : 0.86 + 0.14 * clamp01((N - from + 1) / 4);

  if (!inWipe) {
    return <div style={{position: 'absolute', inset: 0, opacity: inOp}}>{children}</div>;
  }

  const u = clamp01((N - wipeStart) / Math.max(1, wipeDur - 1));
  const xFront = -60 + u * 1400;

  return (
    <>
      <GranularSweepReveal id={`wipe-${from}`} N={N} startF={wipeStart} dur={wipeDur} x0={-60} x1={1340} y0={0} y1={720} reverse crispEdge seed={7 + (from % 97)}>
        <div style={{position: 'absolute', inset: 0}}>
          <SandBoard />
          {children}
        </div>
      </GranularSweepReveal>
      <div
        style={{
          position: 'absolute',
          left: xFront - 28,
          top: 0,
          width: 56,
          height: 720,
          pointerEvents: 'none',
          background: `linear-gradient(90deg, rgba(58,39,22,0) 0%, ${SAND_PALETTE.sandDark} 36%, ${SAND_PALETTE.glowEdge} 52%, rgba(246,213,142,0.92) 64%, rgba(58,39,22,0) 100%)`,
          opacity: 0.94 * Math.sin(u * Math.PI),
        }}
      />
      <HandShadow x={xFront} y={345} opacity={0.2 * Math.sin(u * Math.PI)} />
    </>
  );
};

export const SandSubtitle: React.FC<{text: string}> = ({text}) => {
  if (!text) return null;
  const fs = fitSize(text, 1080, 31, 22);
  return (
    <div
      style={{
        position: 'absolute',
        left: 640,
        bottom: 28,
        transform: 'translateX(-50%)',
        maxWidth: 1120,
        padding: '7px 22px',
        borderRadius: 14,
        background: 'rgba(36,23,12,0.9)',
        border: '1.5px solid rgba(246,213,142,0.42)',
        fontFamily: FONT_BODY,
        fontWeight: 700,
        fontSize: fs,
        color: SAND_PALETTE.inkLight,
        whiteSpace: 'nowrap',
        textShadow: '0 2px 6px rgba(20,11,4,0.85)',
      }}
    >
      {text}
    </div>
  );
};
