import React from 'react';
import {Img, staticFile} from 'remotion';
import {useFilm} from '../../core';
import type {NoirBounds} from './moves/types';
import {NoirSilhouette} from './moves/NoirSilhouette';
import {StageContext} from './stageGeometry';
import {NOIR_COLORS as C} from './palette';

function ChiaroscuroStill() {
  const {frame} = useFilm();
  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0}}>
      <svg viewBox="0 0 1000 420" preserveAspectRatio="none" width="100%" height="100%">
        <path fill={C.charcoal} opacity=".46" d="M0 0H537L464 349H0Z" />
        <path fill={C.silver} opacity=".18" d="M537 0H916V307L464 349Z" />
        <path stroke={C.black} strokeWidth="9" fill="none"
          d="M532 0L462 349 916 307V0 M721 0L693 327 M511 100L916 91 M491 204L916 184" />
        <path stroke={C.silver} opacity=".52" strokeWidth="2" fill="none" d="M538 0L468 343 913 302" />
        {Array.from({length: 9}, (_, i) => {
          const y = (frame*(4+i%3)+i*71)%294;
          return <path key={i} d={`M${870-i*27-y*.16} ${y}l-3 16`} stroke={C.ivory} opacity=".32" />;
        })}
        <path fill={C.obsidian} d="M921 0H1000V420H0V386L921 311Z" />
        <path fill={C.shade} d="M215 371L1000 304V420H286Z" opacity=".52" />
        <path fill={C.silver} opacity=".26" d="M445 374L905 329 819 351Z M729 380L944 359 863 377Z M507 395L720 380 625 394Z" />
      </svg>
      <div style={{position: 'absolute', left: '42%', bottom: '-12%', width: '39%', height: '105%'}}>
        <NoirSilhouette rim={C.silver} />
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(99deg,#030303 16%,#171717 28%,#50504e 29%,#070707 30%)',
        clipPath: 'polygon(0 0,33% 0,25% 94%,46% 100%,0 100%)'}} />
    </div>
  );
}

export const NoirStillFrame: React.FC<NoirBounds & {
  assetId?: string;
  fit?: 'contain' | 'cover';
  children?: React.ReactNode;
}> = ({x, y, width, height, assetId, fit = 'contain', children}) => {
  const stage = React.useContext(StageContext);
  const {assetsManifest} = useFilm();
  let publicPath: string | undefined;
  if (assetId !== undefined) {
    const asset = assetsManifest?.assets.find((entry) => entry.id === assetId);
    const kindAllowed = asset?.kind === 'image'
      ? assetsManifest?.policy === 'real-assets' || assetsManifest?.policy === 'hybrid'
      : asset?.kind === 'ai-image' && (assetsManifest?.policy === 'ai-images' || assetsManifest?.policy === 'hybrid');
    if (!kindAllowed || !asset?.publicPath) {
      throw new Error(`NoirStillFrame requires an unlocked staged still for "${assetId}"`);
    }
    publicPath = asset.publicPath;
  }
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height, overflow: 'hidden',
      background: publicPath ? C.black : stage ? undefined :
        'radial-gradient(ellipse at 69% 28%, #d2d1cb, #454544 44%, #090909 95%)',
    }}>
      {publicPath ? <Img src={staticFile(publicPath)} style={{
        display: 'block', width: '100%', height: '100%', objectFit: fit,
        filter: 'grayscale(1) contrast(1.12) brightness(0.97)',
      }} /> : children ?? <ChiaroscuroStill />}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        boxShadow: 'inset 0 0 0 1px #a0a0a041',
        background: 'radial-gradient(ellipse at 52% 40%, transparent 45%, #09090980 100%)',
        opacity: stage ? 0.46 : 1,
      }} />
    </div>
  );
};
