import React from 'react';
import {easeInOutCubic, easeOutCubic, seg, useFilm, type ManifestBuilder} from '../../../core';
import {DOSSIER_COLORS as C} from './palette';

export type DossierPoint = {x: number; y: number};
type FrameSpan = {startFrame: number; endFrame: number};

export function emitDossierMoveEvents(
  manifest: ManifestBuilder,
  cues: readonly {type: 'folder_open' | 'pin_tack' | 'yarn_pull'; frame: number; pan?: number}[],
): void {
  for (const cue of cues) manifest.event({...cue, gain: cue.type === 'pin_tack' ? 0.48 : 0.65});
}

export const ManilaFolderOpen: React.FC<DossierPoint & FrameSpan & {
  width: number;
  height: number;
  cover?: React.ReactNode;
  children?: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, cover, children}) => {
  const {frame} = useFilm();
  const progress = easeInOutCubic(seg(frame, startFrame, endFrame));
  const tab = 'polygon(0 0, 29% 0, 35% 8%, 100% 8%, 100% 100%, 0 100%)';
  const cosAngle = Math.cos(Math.PI * progress);
  const frontVisible = cosAngle >= 0;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height}}>
      <div style={{
        position: 'absolute', inset: 0, clipPath: tab, background: '#a88b61',
      }} />
      <div style={{
        position: 'absolute', inset: '11% 2.5% 2.5% 3%', background: '#cfbe9e',
        transform: 'rotate(-1deg)', boxShadow: '2px 6px 10px #34231577',
      }} />
      <div style={{
        position: 'absolute', inset: '12% 4% 4% 4%',
        background: `repeating-linear-gradient(0deg, transparent 0 29px, #a993702b 29px 30px), ${C.sheet}`,
        boxShadow: '1px 4px 7px #34231566',
      }}>
        <span aria-hidden="true" style={{
          position: 'absolute', left: '7%', top: -8, height: 55, width: 17, transform: 'rotate(9deg)',
          border: '3px solid #74664f', borderBottomColor: '#b69e7d', borderRadius: 14,
        }} />
        {children}
      </div>
      {frontVisible ? (
        <div style={{
          position: 'absolute', inset: 0, clipPath: tab,
          transformOrigin: 'left center',
          transform: `scaleX(${Math.max(0.001, cosAngle).toFixed(4)})`,
          background: `linear-gradient(90deg, #b69b72, ${C.manila} 8%, #dbcdaf)`,
        }}>
          <div aria-hidden="true" style={{position: 'absolute', inset: '14% 4% 6%', border: '1px solid #a68c65'}} />
          {cover}
        </div>
      ) : (
        <div aria-hidden="true" style={{
          position: 'absolute', inset: 0, clipPath: 'polygon(100% 0, 71% 0, 65% 8%, 0 8%, 0 100%, 100% 100%)',
          transformOrigin: 'left center',
          transform: `scaleX(${Math.min(-0.001, cosAngle).toFixed(4)})`,
          background: 'linear-gradient(90deg, #cdb992, #dfcfac 83%, #9b805a)',
        }} />
      )}
    </div>
  );
};

export type DossierLink = FrameSpan & {from: DossierPoint; to: DossierPoint; slack?: number};

export const RedYarnPinboard: React.FC<{links: readonly DossierLink[]}> = ({links}) => {
  const {frame, width, height} = useFilm();
  const visible = links.filter((link) => frame >= link.startFrame);
  const pins = new Map<string, DossierPoint>();
  for (const {from, to, endFrame} of visible) {
    pins.set(`${from.x},${from.y}`, from);
    if (frame >= endFrame) pins.set(`${to.x},${to.y}`, to);
  }
  const brass = React.useId();

  return (
    <svg width={width} height={height} aria-hidden="true"
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      <defs>
        <radialGradient id={brass} cx="31%" cy="24%">
          <stop stopColor="#fff1bd" />
          <stop offset="47%" stopColor="#daac69" />
          <stop offset="100%" stopColor="#805027" />
        </radialGradient>
      </defs>
      {visible.map(({from, to, startFrame, endFrame, slack = 62}, i) => {
        const progress = easeOutCubic(seg(frame, startFrame, endFrame));
        const x = from.x + (to.x - from.x) * progress;
        const y = from.y + (to.y - from.y) * progress;
        const path = `M ${from.x} ${from.y} Q ${(from.x + x) / 2} ${(from.y + y) / 2 + slack * (1 - progress)} ${x} ${y}`;
        return (
          <g key={i} fill="none" strokeLinecap="round" opacity={Math.min(1, progress * 8)}>
            <path d={path} stroke="#1c0f0c" strokeWidth={8} opacity={0.54} transform="translate(2 4)" />
            <path d={path} stroke={C.thread} strokeWidth={5} />
            <path d={path} stroke="#ee7770" strokeWidth={1} opacity={0.62} transform="translate(0 -1)" />
          </g>
        );
      })}
      {[...pins].map(([key, {x, y}]) => (
        <g key={key}>
          <ellipse cx={x + 3} cy={y + 6} rx={10} ry={7} fill="#28170f" opacity={0.65} />
          <circle cx={x} cy={y} r={9} fill={`url(#${brass})`} stroke={C.brass} strokeWidth={0.7} />
        </g>
      ))}
    </svg>
  );
};
