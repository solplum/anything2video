import React from 'react';
import {actionAt} from '../../../core/narrative/action';
import {clamp01, easeOutCubic, seg, useFilm} from '../../../core';
import {cutProgress, StageContext} from '../stageGeometry';
import {TUNABLES} from '../tunables';
import type {NoirCut} from './types';

const picture = {position: 'absolute', inset: 0} as const;

const {slant, margin} = TUNABLES.shutter;
export const shutterEdge = (progress: number) => progress * (100 + slant + 2*margin) - slant - margin;

export const MontageCutTransition: React.FC<{
  mode: NoirCut;
  startFrame: number;
  endFrame?: number;
  outgoing: React.ReactNode;
  children: React.ReactNode;
}> = ({mode, startFrame, endFrame = startFrame + 12, outgoing, children}) => {
  const film = useFilm();
  const {frame} = film;
  const {width, height} = React.useContext(StageContext) ?? film;
  if (frame < startFrame) return <div style={picture}>{outgoing}</div>;
  if (mode === 'hard') {
    const flash = clamp01(1 - (frame - startFrame) / 3);
    return (
      <>
        <div style={picture}>{children}</div>
        {flash > 0 && <div aria-hidden="true" style={{...picture, pointerEvents: 'none', opacity: flash,
          background: 'radial-gradient(ellipse at 68% 36%, #f5f3ee29, transparent 72%)'}} />}
      </>
    );
  }
  if (frame >= endFrame) return <div style={picture}>{children}</div>;
  const raw = seg(frame, startFrame, endFrame);
  const drive = Math.min(7, Math.max(1, Math.floor(endFrame - startFrame)));
  const snap = actionAt(frame, startFrame + drive, 'machine', {drive, prep: 0, settle: 6});
  const p = mode === 'shutter' ? snap.progress : cutProgress(frame, startFrame, endFrame);
  if (mode === 'iris') {
    const sides = 12;
    const radius = (0.06 + 0.94*easeOutCubic(.36 * raw + .64 * snap.progress)) * Math.hypot(width, height) / (2*Math.cos(Math.PI/sides));
    const points = Array.from({length: sides}, (_, i) => {
      const a = (i/sides + 0.11*p) * 2 * Math.PI;
      return `${50+100*radius*Math.cos(a)/width}% ${50+100*radius*Math.sin(a)/height}%`;
    });
    const hole = points.join(',');
    return (
      <>
        <div style={{...picture, clipPath: `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${hole},${points[0]})`}}>
          {outgoing}
        </div>
        <div style={{...picture, clipPath: `polygon(${hole})`}}>
          {children}
          <div aria-hidden="true" style={{...picture, pointerEvents: 'none', opacity: 1-p,
            background: `radial-gradient(circle ${radius}px,transparent 84%,#06060799 96%,#e8e7e344)`}} />
        </div>
      </>
    );
  }
  const edge = shutterEdge(p);
  const line = `${edge}% 0, ${edge+slant}% 100%`;
  return (
    <>
      <div style={{...picture, clipPath: `polygon(100% 0,${line},100% 100%)`}}>{outgoing}</div>
      <div style={{...picture, transform: `translateX(${-5 * snap.recoil}px)`, clipPath: `polygon(0 0,${line},0 100%)`}}>{children}</div>
      <div aria-hidden="true" style={{position: 'absolute', left: `${edge-1}%`, top: 0, height: '100%', width: '2%',
        transformOrigin: 'top left', transform: `skewX(${Math.atan(slant*width/(100*height))}rad)`,
        background: 'linear-gradient(90deg,transparent,#060607ee 46%,#e8e7e3aa 49%,#060607 55%,transparent)',
        pointerEvents: 'none'}} />
    </>
  );
};
