import React from 'react';
import {Img, staticFile} from 'remotion';
import {useFilm} from '../../core';
import {NoirSilhouette, type NoirBounds} from './moves';
import {NOIR_COLORS as C} from './palette';

function ChiaroscuroStill() {
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', inset: 0,
      background: 'radial-gradient(ellipse at 62% 28%, #a3a0a0, #4a4950 29%, #16161b 60%, #09090b 95%)',
    }}>
      <div style={{
        position: 'absolute', inset: 0, background: '#09090bd4',
        clipPath: 'polygon(0 0, 38% 0, 24% 72%, 0 100%, 0 80%, 12% 66%)',
      }} />
      <div style={{
        position: 'absolute', left: '46%', bottom: '-12%', width: '35%', height: '105%',
        filter: 'drop-shadow(12px 0 16px #0b0b0d)',
      }}><NoirSilhouette rim="#bab8b6" /></div>
    </div>
  );
}

export const NoirStillFrame: React.FC<NoirBounds & {
  assetId?: string;
  fit?: 'contain' | 'cover';
  children?: React.ReactNode;
}> = ({x, y, width, height, assetId, fit = 'contain', children}) => {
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
      background: C.black, boxShadow: 'inset 0 0 0 1px #a0a0a041',
    }}>
      {publicPath ? <Img src={staticFile(publicPath)} style={{
        display: 'block', width: '100%', height: '100%', objectFit: fit,
        filter: 'grayscale(1) contrast(1.32) brightness(0.94)',
      }} /> : children ?? <ChiaroscuroStill />}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at 52% 40%, transparent 45%, #09090b80 100%)',
      }} />
    </div>
  );
};
