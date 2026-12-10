import React from 'react';
import {Img, staticFile} from 'remotion';
import {breathe, drift, useFilm} from '../../core';
import {SCREENTONE} from './palette';
import {useMangaFrame, useMangaPalette} from './stage';

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

const panel = 'polygon(8% 0, 100% 0, 92% 100%, 0 100%)';

function JojoGekigaPortrait({
  facing,
  posePhase = 0,
  colorShift = false,
}: {
  facing: 'left' | 'right';
  posePhase?: number;
  colorShift?: boolean;
}) {
  const frame = useMangaFrame();
  const colors = useMangaPalette();
  const uid = safeId(React.useId());
  const hatchId = `jojo-hatch-${uid}`;
  const bob = drift(Math.round(posePhase * 17) + 5, frame, {amp: 5, rotAmp: 1.3, freq: 0.72});
  const shoulderBreath = breathe(Math.round(posePhase * 23) + 11, frame, 0.028, 0.65);
  const glintOpacity = 0.78 + 0.22 * Math.sin(frame * 0.34 + posePhase);

  const skinLit = colorShift ? colors.altCounter : colors.skinLit;
  const skinShade = colorShift ? colors.altAccent : colors.skinShade;
  const hairFill = colorShift ? colors.altField : colors.hairTone;
  const coatFill = colorShift ? colors.field : colors.coatTone;
  const shirtFill = colorShift ? colors.light : colors.accent;

  return (
    <svg viewBox="0 0 600 520" width="100%" height="100%" aria-hidden="true" style={{position: 'absolute', inset: 0}}>
      <defs>
        <pattern id={hatchId} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-32)">
          <line x1="0" y1="0" x2="0" y2="10" stroke={colors.ink} strokeWidth={2.2} />
        </pattern>
      </defs>
      <g
        transform={`translate(${bob.dx.toFixed(1)} ${bob.dy.toFixed(1)}) rotate(${bob.rot.toFixed(2)} 300 320) scale(1 ${shoulderBreath.toFixed(4)})`}
      >
        <g transform={facing === 'left' ? 'translate(600 0) scale(-1 1)' : undefined}>
          <path
            d="M 16 520 L 68 386 L 146 332 L 182 260 L 178 196 L 194 114 L 246 50 L 322 36 L 372 64 L 424 72 L 412 114 L 426 168 L 456 218 L 422 232 L 424 276 L 392 318 L 352 332 L 444 358 L 548 456 L 568 520 Z"
            fill={colors.ink}
          />

          <path
            d="M 46 520 L 94 402 L 198 338 L 254 294 L 278 362 L 326 420 L 382 346 L 448 370 L 538 468 L 552 520 Z"
            fill={coatFill}
            stroke={colors.ink}
            strokeWidth={7}
            strokeLinejoin="miter"
          />
          <path
            d="M 218 332 L 260 282 L 306 374 L 348 342 L 382 350 L 332 456 L 268 424 Z"
            fill={shirtFill}
            stroke={colors.ink}
            strokeWidth={6}
          />
          <path
            d="M 224 318 L 236 244 L 326 254 L 318 342 L 276 376 Z"
            fill={skinLit}
            stroke={colors.ink}
            strokeWidth={6}
          />
          <path
            d="M 234 252 L 278 264 L 296 346 L 264 366 L 228 318 Z"
            fill={skinShade}
          />
          <path d="M 234 252 L 278 264 L 296 346 L 264 366 L 228 318 Z" fill={`url(#${hatchId})`} opacity={0.45} />

          <path
            d="M 244 134 L 354 114 L 404 148 L 414 190 L 446 220 L 416 234 L 414 274 L 384 312 L 316 306 L 268 262 L 238 206 Z"
            fill={skinLit}
            stroke={colors.ink}
            strokeWidth={7}
            strokeLinejoin="miter"
          />

          <path
            d="M 242 198 L 288 186 L 342 178 L 368 188 L 326 202 L 322 246 L 378 256 L 348 274 L 316 306 L 268 262 Z"
            fill={skinShade}
          />
          <path
            d="M 242 198 L 288 186 L 326 202 L 322 246 L 348 274 L 316 306 L 268 262 Z"
            fill={`url(#${hatchId})`}
            opacity={0.55}
          />

          <path
            d="M 328 158 L 404 152 L 408 176 L 364 190 L 326 178 Z"
            fill={colors.ink}
          />
          <path
            d="M 414 190 L 444 218 L 410 228 L 398 206 Z"
            fill={skinShade}
          />
          <path d="M 392 224 L 414 232 L 394 242" fill="none" stroke={colors.ink} strokeWidth={4.5} strokeLinecap="round" />

          <path d="M 332 174 L 398 164 L 386 184 L 340 186 Z" fill={colors.light} stroke={colors.ink} strokeWidth={4} />
          <circle cx={371} cy={175} r={8.5} fill={colors.ink} />
          <circle cx={374} cy={172} r={3.2} fill={colors.light} opacity={glintOpacity} />
          <path d="M 326 154 L 408 144" stroke={colors.ink} strokeWidth={7} strokeLinecap="square" />
          <path d="M 336 196 L 378 192" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" />

          <path d="M 366 254 L 412 246" stroke={colors.ink} strokeWidth={5.5} strokeLinecap="round" />
          <path d="M 374 268 Q 392 274 402 264" fill="none" stroke={colors.ink} strokeWidth={3.5} strokeLinecap="round" />

          <path
            d="M 294 214 L 336 226 M 288 228 L 330 238 M 298 244 L 334 252 M 342 292 L 382 298 M 252 176 L 274 166 M 256 188 L 280 178"
            fill="none"
            stroke={colors.ink}
            strokeWidth={3}
            strokeLinecap="round"
          />

          <path
            d="M 182 204 L 188 118 L 246 46 L 326 32 L 384 62 L 444 68 L 406 106 L 414 148 L 368 124 L 310 132 L 272 172 L 246 218 L 214 236 Z"
            fill={hairFill}
            stroke={colors.ink}
            strokeWidth={7}
            strokeLinejoin="miter"
          />
          <path
            d="M 232 96 L 306 72 L 362 84 M 214 134 L 278 114 L 324 114 M 206 172 L 252 152"
            fill="none"
            stroke={colors.counter}
            strokeWidth={4.5}
            strokeLinecap="round"
          />

          <path
            d="M 150 388 L 194 432 M 136 404 L 182 448 M 122 422 L 166 464 M 412 390 L 452 436 M 398 412 L 438 456"
            fill="none"
            stroke={colors.ink}
            strokeWidth={3.5}
            strokeLinecap="round"
          />
          <polygon points="340,362 356,348 370,366 354,380" fill={colors.accent} stroke={colors.ink} strokeWidth={4} />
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
  x,
  y,
  width,
  height,
  facing = 'right',
  zoom = 1,
  panX = 0,
  panY = 0,
  tiltDeg = 0,
  invert = false,
  posePhase = 0,
  children,
  allowAsset = false,
  assetId,
}) => {
  const frame = useMangaFrame();
  const {width: screenWidth, safeBottom, assetsManifest} = useFilm();
  const colors = useMangaPalette();
  const w = width ?? screenWidth * 0.82;
  const h = height ?? safeBottom * 0.62;
  let assetPath: string | undefined;
  if (allowAsset) {
    const asset = assetsManifest?.assets.find(({id}) => id === assetId);
    if (
      !assetsManifest ||
      assetsManifest.policy === 'procedural' ||
      !asset ||
      !['ai-image', 'image'].includes(asset.kind) ||
      !asset.publicPath
    ) {
      throw new Error(`MangaAssetFrame requires a staged image for unlocked asset "${assetId ?? ''}"`);
    }
    assetPath = asset.publicPath;
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x ?? (screenWidth - w) / 2,
        top: y ?? safeBottom * 0.2,
        width: w,
        height: h,
        clipPath: panel,
        background: colors.ink,
        transform: tiltDeg ? `rotate(${tiltDeg}deg)` : undefined,
        boxShadow: `-12px 12px 0 ${colors.ink}`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: invert
            ? `linear-gradient(148deg, ${colors.altField} 0%, ${colors.altAccent} 100%)`
            : `linear-gradient(148deg, ${colors.counter} 0%, ${colors.field} 125%)`,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
            transformOrigin: '50% 42%',
          }}
        >
          {assetPath ? (
            <Img
              src={staticFile(assetPath)}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: invert ? 'invert(1) hue-rotate(14deg) contrast(1.12)' : undefined,
              }}
            />
          ) : children ? (
            <div style={{width: '100%', height: '100%', filter: invert ? 'invert(1) hue-rotate(14deg) contrast(1.12)' : undefined}}>
              {children}
            </div>
          ) : (
            <JojoGekigaPortrait facing={facing} posePhase={posePhase} colorShift={invert} />
          )}
        </div>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            color: colors.ink,
            backgroundImage: SCREENTONE,
            backgroundSize: '7px 7px',
            opacity: 0.34,
            backgroundPosition: `${(frame * 0.35).toFixed(1)}px 0px`,
            clipPath: 'polygon(0 62%, 37% 50%, 64% 70%, 100% 54%, 100% 100%, 0 100%)',
            pointerEvents: 'none',
          }}
        />
      </div>
      <svg width={w} height={h} aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        <path d={`M${w * 0.08} 0H${w}L${w * 0.92} ${h}H0Z`} fill="none" stroke={colors.ink} strokeWidth={16} />
        <path
          d={`M${w * 0.08 + 10} 9H${w - 10}L${w * 0.92 - 10} ${h - 9}H10Z`}
          fill="none"
          stroke={colors.light}
          strokeWidth={3}
        />
      </svg>
    </div>
  );
};
