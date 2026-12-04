import React from 'react';
import {Img, staticFile} from 'remotion';
import {breathe, drift, useFilm} from '../../core';
import {SCREENTONE} from './palette';
import {useMangaFrame, useMangaPalette} from './stage';

const panel = 'polygon(9% 0, 100% 0, 91% 100%, 0 100%)';

function ProceduralSilhouette({facing, posePhase = 0}: {facing: 'left' | 'right'; posePhase?: number}) {
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const bob = drift(Math.round(posePhase * 17) + 5, frame, {amp: 6, rotAmp: 1.5, freq: 0.72});
  const shoulderBreath = breathe(Math.round(posePhase * 23) + 11, frame, 0.032, 0.65);
  const glintOpacity = 0.72 + 0.28 * Math.sin(frame * 0.34 + posePhase);
  return (
    <svg viewBox="0 0 590 470" width="100%" height="100%" aria-hidden="true"
      style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(${bob.dx.toFixed(1)} ${bob.dy.toFixed(1)}) rotate(${bob.rot.toFixed(2)} 295 300) scale(1 ${shoulderBreath.toFixed(4)})`}>
        <g transform={facing === 'left' ? 'translate(590 0) scale(-1 1)' : undefined}>
          <path d="M30 470L98 359 184 318 200 241 184 179 203 96 265 33 326 29 369 65
            427 70 408 101 412 145 467 213 426 225 416 277 379 313 312 307 351 351 430 373 533 470Z"
            fill={colors.ink} stroke={colors.ink} strokeWidth={12} strokeLinejoin="bevel" />
          <path d="M326 99L385 99 378 135 401 151 406 170 454 209 403 221 404 260
            373 296 313 287 278 246 253 196 269 160Z"
            fill={colors.accent} />
          <path d="M282 167L392 157 371 186 323 190 310 228 285 235 293 262 313 287 258 270 243 204Z"
            fill={colors.counter} />
          <path d="M325 175L387 163 366 188 335 188Z M354 238L405 229 398 243 347 253Z" fill={colors.ink} />
          <path d="M338 179L373 172 361 180 339 184Z" fill={colors.light} opacity={glintOpacity} />
          <path d="M203 311L285 273 325 338 416 356 444 470 311 470 274 401 145 468 56 470 113 370Z"
            fill={colors.light} stroke={colors.ink} strokeWidth={8} />
          <path d="M200 325L265 296 306 351 382 371 333 391 304 470 258 391 173 439Z
            M308 93L219 138 242 89 270 59 316 48Z M109 385L190 345 151 421 62 469Z"
            fill={colors.field} />
          <path d="M230 319l40 45m-54-38l35 43m-48-37l28 38m-100 81l72-68m-54 72l60-57"
            fill="none" stroke={colors.ink} strokeWidth={3.5} />
          <path d="M298 208l-11 8m25-8l-9 8m20-8l-9 8" fill="none" stroke={colors.ink} strokeWidth={2.5} />
        </g>
      </g>
    </svg>
  );
}

export const MangaAssetFrame: React.FC<{
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  facing?: 'left' | 'right';
  zoom?: number;
  panX?: number;
  panY?: number;
  tiltDeg?: number;
  invert?: boolean;
  posePhase?: number;
  children?: React.ReactNode;
  allowAsset?: boolean;
  assetId?: string;
}> = ({
  x, y, width, height, facing = 'right', zoom = 1, panX = 0, panY = 0,
  tiltDeg = 0, invert = false, posePhase = 0, children, allowAsset = false, assetId,
}) => {
  const frame = useMangaFrame();
  const {width: screenWidth, safeBottom, assetsManifest} = useFilm();
  const colors = useMangaPalette();
  const w = width ?? screenWidth * 0.82;
  const h = height ?? safeBottom * 0.62;
  let assetPath: string | undefined;
  if (allowAsset) {
    const asset = assetsManifest?.assets.find(({id}) => id === assetId);
    if (!assetsManifest || assetsManifest.policy === 'procedural' || !asset ||
        !['ai-image', 'image'].includes(asset.kind) || !asset.publicPath) {
      throw new Error(`MangaAssetFrame requires a staged image for unlocked asset "${assetId ?? ''}"`);
    }
    assetPath = asset.publicPath;
  }
  return (
    <div style={{
      position: 'absolute', left: x ?? (screenWidth - w) / 2, top: y ?? safeBottom * 0.20,
      width: w, height: h, clipPath: panel, background: colors.ink,
      transform: tiltDeg ? `rotate(${tiltDeg}deg)` : undefined,
      filter: invert ? 'invert(1) hue-rotate(14deg) contrast(1.12)' : undefined,
    }}>
      <div style={{position: 'absolute', inset: 0, backgroundColor: colors.counter}}>
        <div style={{
          position: 'absolute', inset: 0,
          transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
          transformOrigin: '50% 42%',
        }}>
          {assetPath
            ? <Img src={staticFile(assetPath)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            : children ?? <ProceduralSilhouette facing={facing} posePhase={posePhase} />}
        </div>
        <div style={{
          position: 'absolute', inset: 0, color: colors.ink,
          backgroundImage: SCREENTONE, backgroundSize: '7px 7px', opacity: 0.48,
          backgroundPosition: `${(frame * 0.35).toFixed(1)}px 0px`,
          clipPath: 'polygon(0 54%, 37% 42%, 64% 65%, 100% 47%, 100% 100%, 0 100%)',
          pointerEvents: 'none',
        }} />
      </div>
      <svg width={w} height={h} aria-hidden="true"
        style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        <path d={`M${w * 0.09} 0H${w}L${w * 0.91} ${h}H0Z`}
          fill="none" stroke={colors.ink} strokeWidth={12} />
      </svg>
    </div>
  );
};
