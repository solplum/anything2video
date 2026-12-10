import React from 'react';
import {staticFile} from 'remotion';
import {aspectFromDimensions, hashSeed, useFilm, usePreloadTexture} from '../../core';
import {NOIR_COLORS as C, NOIR_TINTS} from './palette';

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function noirAperture(width: number, height: number) {
  const {safeBottom} = aspectFromDimensions(width, height);
  if (height > width) {
    const pictureHeight = Math.round(safeBottom * 0.56);
    return {width, height: pictureHeight, top: 88};
  }
  const pictureHeight = width / 2.39;
  return {width, height: pictureHeight, top: (safeBottom - pictureHeight) / 2};
}

export const FilmGrainOverlay: React.FC<{strength?: number}> = ({strength = 0.24}) => {
  usePreloadTexture('textures/dust.png');
  const {frame} = useFilm();
  const seed = hashSeed(frame);
  const uid = safeId(React.useId());
  const noise = `noir-noise-${uid}`;
  const tile = `noir-tile-${uid}`;
  const showScratch = seed % 29 === 0;
  const scratch = 6 + ((seed >>> 8) % 880) / 10;
  const dustX = (seed % 420);
  const dustY = ((seed >>> 10) % 420);

  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '420px 420px',
          backgroundPosition: `${dustX}px ${dustY}px`,
          mixBlendMode: 'screen',
          opacity: strength * 0.62,
        }}
      />
      <svg
        aria-hidden="true"
        width="100%"
        height="100%"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          mixBlendMode: 'soft-light',
          opacity: strength,
        }}
      >
        <defs>
          <filter id={noise} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.72"
              numOctaves={3}
              seed={(seed % 8191) + 1}
              stitchTiles="stitch"
            />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <pattern
            id={tile}
            width={173}
            height={127}
            x={(seed >>> 13) % 173}
            y={(seed >>> 22) % 127}
            patternUnits="userSpaceOnUse"
          >
            <rect width={173} height={127} filter={`url(#${noise})`} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${tile})`} />
        {showScratch && (
          <>
            <line x1={`${scratch}%`} x2={`${scratch}%`} y1="0%" y2="100%" stroke="#eae6dc" strokeWidth={1.4} opacity={0.45} />
            <line x1={`${scratch + 0.18}%`} x2={`${scratch + 0.18}%`} y1="14%" y2="84%" stroke="#0b0b0e" strokeWidth={1} opacity={0.65} />
          </>
        )}
      </svg>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          opacity: Math.min(1, Math.max(0, strength * 3.8)),
          background: 'radial-gradient(ellipse at 50% 48%, rgba(244,240,231,0.03) 42%, rgba(5,5,7,0.52) 100%)',
        }}
      />
    </div>
  );
};

export const LetterboxStage: React.FC<{
  children: React.ReactNode;
  tone?: keyof typeof NOIR_TINTS;
  grain?: number;
  weave?: number;
}> = ({children, tone = 'neutral', grain = 0.24, weave = 1.1}) => {
  const {frame, width, height} = useFilm();
  const picture = noirAperture(width, height);
  const x = Math.sin(frame * 0.37) * weave;
  const y = Math.cos(frame * 0.22) * weave * 0.58;
  return (
    <div style={{position: 'absolute', inset: 0, background: C.matte}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          ...picture,
          overflow: 'hidden',
          background: C.black,
          isolation: 'isolate',
          boxShadow: 'inset 0 1px 0 rgba(244, 240, 231, 0.22), inset 0 -1px 0 rgba(244, 240, 231, 0.22)',
        }}
      >
        <div style={{position: 'absolute', inset: 0, transform: `translate(${x}px, ${y}px)`}}>{children}</div>
        {tone !== 'neutral' && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              mixBlendMode: 'color',
              opacity: 0.18,
              background: NOIR_TINTS[tone],
            }}
          />
        )}
        <FilmGrainOverlay strength={grain} />
      </div>
    </div>
  );
};
