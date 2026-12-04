import React from 'react';
import {Img, staticFile} from 'remotion';
import {useFilm, type CameraState} from '../../../core';
import {DOSSIER_COLORS as C} from './palette';
import type {DossierPoint} from './moves';

const streets = [
  'M-30 158L267 160 446 102 732 140 1050 55', 'M-10 311L193 284 439 304 686 275 1040 320',
  'M-30 459L201 450 475 477 744 405 1030 439', 'M124 -20L153 162 196 284 201 450 156 620',
  'M348 -15L321 144 331 295 368 466 303 615', 'M595 -10L544 119 554 289 583 449 622 620',
  'M805 -10L790 126 751 284 744 405 824 630', 'M908 -10L915 94 916 299 942 428 976 610',
  'M33 16L96 131 39 268 95 447 81 609', 'M-20 549L201 531 340 553 585 520 782 495 1010 550',
];

export const EvidenceMap: React.FC<{
  camera?: CameraState;
  marks?: readonly DossierPoint[];
}> = ({camera = {cx: 500, cy: 300, zoom: 1}, marks = []}) => {
  const w = 1000 / camera.zoom;
  const h = 600 / camera.zoom;
  return (
    <svg aria-hidden="true" viewBox={`${camera.cx - w / 2} ${camera.cy - h / 2} ${w} ${h}`}
      preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{display: 'block', background: '#d7c7a9'}}>
      <g transform={`rotate(${camera.rot ?? 0} ${camera.cx} ${camera.cy})`}>
        <path d="M-20 10H1020V610H-20Z" fill="#c8b594" />
        {Array.from({length: 11}, (_, i) => (
          <path key={i} d={`M-70 ${35 + i * 43} Q 240 ${-98 + i * 58} 483 ${65 + i * 54} T 1080 ${i * 57 - 20}`}
            fill="none" stroke="#7d8663" strokeWidth={1.8} opacity={0.52} />
        ))}
        <g fill="none" strokeLinejoin="round">
          {streets.map((d) => <path key={d} d={d} stroke="#887556" strokeWidth={18} />)}
          {streets.map((d) => <path key={d} d={d} stroke="#e9dbbd" strokeWidth={14} />)}
        </g>
        <path d="M234 182l54-14 12 92-63 4z M625 325l83-13-7 77-69 16z M791 152l73-30 8 143-97-3z"
          fill="#9c9b73" stroke="#776b51" strokeWidth={2} />
        <path d="M42 101V42l-10 22m10-22 10 22M29 101H55M800 550h145m-145-6v12m145-12v12"
          fill="none" stroke="#594f40" strokeWidth={3} />
        {marks.map(({x, y}, i) => (
          <g key={i}>
            <circle cx={x} cy={y} r={11} fill={C.thread} stroke={C.sheet} strokeWidth={2.5} />
            <circle cx={x} cy={y} r={18} fill="none" stroke={C.thread} strokeWidth={1.8} />
          </g>
        ))}
      </g>
    </svg>
  );
};

export const EvidencePlate: React.FC<DossierPoint & {
  width: number;
  height: number;
  tilt?: number;
  assetId?: string;
  attachment?: 'clip' | 'tape';
  mapCamera?: CameraState;
  marks?: readonly DossierPoint[];
  children?: React.ReactNode;
}> = ({x, y, width, height, tilt = -1.4, assetId, attachment = 'clip', mapCamera, marks, children}) => {
  const {assetsManifest} = useFilm();
  let publicPath: string | undefined;
  if (assetId !== undefined) {
    const asset = assetsManifest?.assets.find((entry) => entry.id === assetId);
    if ((assetsManifest?.policy !== 'real-assets' && assetsManifest?.policy !== 'hybrid') ||
        asset?.kind !== 'image' || !asset.publicPath) {
      throw new Error(`EvidencePlate requires an unlocked staged image for "${assetId}"`);
    }
    publicPath = asset.publicPath;
  }

  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height, background: C.manila,
      boxShadow: '3px 6px 16px #100b08b3, inset 0 0 1px #7f6749', transform: `rotate(${tilt}deg)`,
    }}>
      <div style={{position: 'absolute', inset: 14, overflow: 'hidden', background: C.sheet}}>
        {publicPath
          ? <Img src={staticFile(publicPath)} style={{display: 'block', width: '100%', height: '100%', objectFit: 'contain'}} />
          : children ?? <EvidenceMap camera={mapCamera} marks={marks} />}
      </div>
      <div aria-hidden="true" style={attachment === 'clip' ? {
        position: 'absolute', left: '10%', top: -12, width: 22, height: 58, borderRadius: 14,
        border: '3px solid #6c6257', borderLeftColor: '#f6e4bf', transform: 'rotate(9deg)',
        boxShadow: '2px 2px 3px #28190a55',
      } : {
        position: 'absolute', right: -14, top: 10, width: 99, height: 32, background: '#e5c990a8',
        borderBlock: '1px solid #a78d5966', transform: 'rotate(32deg)',
        clipPath: 'polygon(4% 0, 96% 0, 100% 28%, 96% 65%, 100% 100%, 0 100%, 5% 67%, 0 30%)',
      }} />
    </div>
  );
};
