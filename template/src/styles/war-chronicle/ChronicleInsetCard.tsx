import React from 'react';
import {Img, staticFile} from 'remotion';
import {useFilm} from '../../core';
import {CHRONICLE_COLORS as C} from './palette';
import {TUNABLES} from './tunables';

const T = TUNABLES.furniture;

export type ChronicleInsetCardProps = {
  corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  width?: number;
  height?: number;
  margin?: number;
  assetId?: string;
};

function EngravedPlate() {
  const hatch = React.useId().replace(/:/g, '');
  const contours = [
    'M28 135Q83 74 108 88T154 73 186 52 225 56',
    'M30 144Q80 94 108 99T159 86 196 64 225 65',
    'M31 152Q76 105 111 109T163 99 199 77 225 75',
    'M35 160Q81 115 114 120T166 111 202 88 224 86',
    'M37 169Q80 126 118 129T170 122 206 99 224 98',
    'M43 174Q80 142 121 139T174 132 210 111 224 108',
  ];
  return <svg viewBox="0 0 320 208" width="100%" height="100%" aria-hidden="true" style={{display: 'block'}}>
    <defs>
      <pattern id={hatch} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(29)">
        <path d="M1 0V4" stroke={C.ridgeInk} strokeWidth="1" opacity="0.55" />
      </pattern>
    </defs>
    <rect x="9" y="9" width="302" height="190" rx="2" fill="none" stroke={C.ridgeInk} />
    <path d="M17 32V17h15m256 0h15v15m0 144v15h-15m-256 0H17v-15" fill="none" stroke={C.bronze} strokeWidth="2" />
    <path d="M26 171Q73 73 109 80T157 65 193 45 227 46L228 117Q210 119 177 137T126 148 58 177Z"
      fill={`url(#${hatch})`} opacity="0.45" />
    <g fill="none" stroke={C.ridgeInk} strokeWidth="1.05" opacity="0.78">
      {contours.map((d) => <path key={d} d={d} />)}
      <path d="M42 56L122 159M33 61l91 110M113 51l69 119M118 48l70 120M68 160h142m-142 5h142" opacity="0.47" />
    </g>
    <path d="M23 99Q71 67 102 97T153 136 223 135l69-18" fill="none" stroke={C.indigo} strokeWidth="2.2" />
    <path d="M50 150Q91 155 114 139T146 115" fill="none" stroke={C.crimson} strokeWidth="3"
      strokeDasharray="6 4" />
    <path d="M139 116l9-5-1 10M167 93l9-13 10 11-3 13-12 2Z" fill={C.paper} stroke={C.crimson} strokeWidth="2" />
    <g transform="translate(258 66)" fill="none" stroke={C.borderInk}>
      <circle r="27" /><circle r="23" strokeDasharray="1 2" />
      <path d="M0-20 4-4 17 0 4 4 0 16-4 4-17 0-4-4Z" fill={C.paper} />
      <path d="M0-20V0L-4-4Z" fill={C.crimson} />
      <circle r="2.7" fill={C.bronze} />
    </g>
    <path d="M227 163h54m-54-4v8m18-8v8m18-8v8m18-8v8m-54-4h18m18 0h18"
      fill="none" stroke={C.borderInk} strokeWidth="1.3" />
  </svg>;
}

export const ChronicleInsetCard: React.FC<ChronicleInsetCardProps> = ({
  corner = 'bottom-right', width, height, margin = 44, assetId,
}) => {
  const {width: viewportWidth, safeBottom, assetsManifest} = useFilm();
  const compact = viewportWidth < 1200;
  const cardWidth = Math.min(width ?? (compact ? 316 : 388), viewportWidth - margin * 2);
  const cardHeight = Math.min(height ?? cardWidth * 0.66, safeBottom - margin * 2);
  if (![cardWidth, cardHeight, margin].every(Number.isFinite) || margin < 0 || cardWidth <= 28 || cardHeight <= 28) {
    throw new Error('ChronicleInsetCard requires a non-negative margin and room for its frame inside the safe area');
  }

  let publicPath: string | undefined;
  if (assetId !== undefined) {
    const asset = assetsManifest?.assets.find((entry) => entry.id === assetId);
    const policy = assetsManifest?.policy;
    if ((policy !== 'real-assets' && policy !== 'ai-images' && policy !== 'hybrid') ||
        (asset?.kind !== 'image' && asset?.kind !== 'ai-image') || !asset.publicPath?.trim()) {
      throw new Error(`ChronicleInsetCard requires asset "${assetId}" to be a staged image or ai-image with publicPath under real-assets, ai-images, or hybrid policy`);
    }
    publicPath = asset.publicPath;
  }

  const top = corner.startsWith('top');
  const left = corner.endsWith('left');
  return <div style={{
    position: 'absolute', [left ? 'left' : 'right']: margin,
    top: top ? margin : safeBottom - margin - cardHeight,
    width: cardWidth, height: cardHeight, boxSizing: 'border-box', padding: T.cardPadding,
    background: `linear-gradient(142deg, ${C.paper} 22%, #dacbab, ${C.upland})`,
    border: `1px solid ${C.borderInk}`, boxShadow: 'inset 0 0 0 3px #f5e6c3, inset 0 0 0 4px #a68754, 1px 3px 0 #937952, 5px 8px 0 #261e1759',
  }}>
    <div style={{height: '100%', overflow: 'hidden', border: `2px solid ${C.borderInk}`, background: 'linear-gradient(128deg,#f9edcb,#dbc59e)', boxSizing: 'border-box'}}>
      {publicPath === undefined ? <EngravedPlate /> : <Img src={staticFile(publicPath)}
        style={{display: 'block', width: '100%', height: '100%', objectFit: 'contain', background: C.paper}} />}
    </div>
    {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => <span key={`${x}${y}`} aria-hidden="true" style={{
      position: 'absolute', [x ? 'right' : 'left']: 5, [y ? 'bottom' : 'top']: 5,
      width: 7, height: 7, borderRadius: '50%',
      background: 'radial-gradient(circle at 30% 35%, #ffeda9, #c39447 45%, #614323)', border: `1px solid ${C.ridgeInk}`, boxShadow: '1px 1px 0 #412d15a1',
    }} />)}
  </div>;
};
