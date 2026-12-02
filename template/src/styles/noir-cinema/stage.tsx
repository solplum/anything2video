import React from 'react';
import {aspectFromDimensions, hashSeed, useFilm} from '../../core';
import {NOIR_COLORS as C, NOIR_TINTS} from './palette';

export function noirAperture(width: number, height: number) {
  const {safeBottom} = aspectFromDimensions(width, height);
  const pictureHeight = width / 2.39;
  return {width, height: pictureHeight, top: (safeBottom - pictureHeight) / 2};
}

export const FilmGrainOverlay: React.FC<{strength?: number}> = ({strength = 0.19}) => {
  const {frame} = useFilm();
  const seed = hashSeed(frame);
  const noise = React.useId();
  const tile = React.useId();
  const showScratch = seed % 37 === 0;
  const scratch = 5 + ((seed >>> 8) % 895) / 10;
  return (
    <svg aria-hidden="true" width="100%" height="100%" style={{
      position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'soft-light', opacity: strength,
    }}>
      <defs>
        <filter id={noise} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.64" numOctaves={3} seed={seed % 8191 + 1} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <pattern id={tile} width={173} height={127} x={(seed >>> 13) % 173} y={(seed >>> 22) % 127}
          patternUnits="userSpaceOnUse">
          <rect width={173} height={127} filter={`url(#${noise})`} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${tile})`} />
      {showScratch && <>
        <line x1={`${scratch}%`} x2={`${scratch}%`} y1="0%" y2="100%" stroke="#eee" strokeWidth={2} />
        <line x1={`${scratch + 0.2}%`} x2={`${scratch + 0.2}%`} y1="12%" y2="81%" stroke="#111" strokeWidth={1} />
      </>}
    </svg>
  );
};

export const LetterboxStage: React.FC<{
  children: React.ReactNode;
  tone?: keyof typeof NOIR_TINTS;
  grain?: number;
  weave?: number;
}> = ({children, tone = 'neutral', grain = 0.19, weave = 1.1}) => {
  const {frame, width, height} = useFilm();
  const picture = noirAperture(width, height);
  const x = Math.sin(frame * 0.37) * weave;
  const y = Math.cos(frame * 0.22) * weave * 0.58;
  return (
    <div style={{position: 'absolute', inset: 0, background: C.matte}}>
      <div style={{
        position: 'absolute', left: 0, ...picture, overflow: 'hidden', background: C.black, isolation: 'isolate',
      }}>
        <div style={{position: 'absolute', inset: 0, transform: `translate(${x}px, ${y}px)`}}>{children}</div>
        {tone !== 'neutral' && <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'color',
          opacity: 0.18, background: NOIR_TINTS[tone],
        }} />}
        <FilmGrainOverlay strength={grain} />
      </div>
    </div>
  );
};
