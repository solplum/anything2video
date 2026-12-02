import React from 'react';
import {easeInOutCubic, easeOutCubic, seg, useFilm, type ManifestBuilder} from '../../core';
import {NOIR_COLORS as C} from './palette';

export type NoirBounds = {x: number; y: number; width: number; height: number};
export type NoirCut = 'shutter' | 'iris' | 'hard';

export function emitNoirMoveEvents(
  manifest: ManifestBuilder,
  cues: readonly {frame: number; type: 'rain_ambience' | 'shutter_snap' | 'noir_sting'; pan?: number}[],
): void {
  for (const cue of cues) manifest.event({...cue, gain: cue.type === 'rain_ambience' ? 0.26 : 0.62});
}

export const VenetianBlindLight: React.FC<{
  startFrame: number;
  endFrame: number;
  angle?: number;
  strength?: number;
}> = ({startFrame, endFrame, angle = -22, strength = 0.65}) => {
  const {frame} = useFilm();
  const gradient = React.useId();
  const field = React.useId();
  const offset = -90 + 170 * easeInOutCubic(seg(frame, startFrame, endFrame));

  return (
    <svg aria-hidden="true" viewBox="0 0 1000 420" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen', opacity: strength}}>
      <defs>
        <linearGradient id={gradient} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#f5f1e8" stopOpacity={0} />
          <stop offset="37%" stopColor="#f5f1e8" stopOpacity={0.48} />
          <stop offset="67%" stopColor="#e5e2da" stopOpacity={0.32} />
          <stop offset="100%" stopColor="#b5b5b8" stopOpacity={0} />
        </linearGradient>
        <pattern id={field} width={1600} height={63} patternUnits="userSpaceOnUse" x={-300} y={offset}
          patternTransform={`rotate(${angle} 500 210)`}>
          <rect width={1600} height={26} fill={`url(#${gradient})`} />
          <path d="M0 27H1600" stroke="#f1efe9" strokeOpacity={0.08} />
        </pattern>
      </defs>
      <rect width={1000} height={420} fill={`url(#${field})`} />
    </svg>
  );
};

export const MontageCutTransition: React.FC<{
  mode: NoirCut;
  startFrame: number;
  endFrame?: number;
  outgoing: React.ReactNode;
  children: React.ReactNode;
}> = ({mode, startFrame, endFrame = startFrame + 10, outgoing, children}) => {
  const {frame} = useFilm();
  const p = seg(frame, startFrame, endFrame);
  const cut = frame >= startFrame + Math.floor((endFrame - startFrame) / 2);
  const picture = {position: 'absolute', inset: 0} as const;
  if (mode === 'hard') return <div style={picture}>{frame < startFrame ? outgoing : children}</div>;
  if (frame < startFrame) return <div style={picture}>{outgoing}</div>;
  if (frame >= endFrame) return <div style={picture}>{children}</div>;
  if (mode === 'iris') {
    return <>
      <div style={picture}>{outgoing}</div>
      <div style={{...picture, clipPath: `circle(${74 * easeOutCubic(p)}% at 50% 50%)`}}>{children}</div>
    </>;
  }
  return <>
    <div style={picture}>{cut ? children : outgoing}</div>
    <div aria-hidden="true" style={{
      ...picture, pointerEvents: 'none',
      background: `linear-gradient(${p * 70 - 35}deg, transparent 12%, ${C.silver} 47% 59%, transparent 88%)`,
      opacity: Math.max(0, 1 - Math.abs(p - 0.5) * 4) * 0.82,
    }} />
  </>;
};

export function NoirSilhouette({tone = C.black, rim = '#777980'}: {tone?: string; rim?: string}) {
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 240 360" style={{display: 'block', overflow: 'visible'}}>
      <path d="M18 360l19-89 48-43 15-29-5-32-22-18-15-10 18-16 13-48 23-19
        43 4 24 25 6 29 44 14-8 16-46 6-8 33 14 30 39 30 20 117Z"
        fill={tone} stroke={rim} strokeWidth={1.8} />
      <path d="M76 123l109-9 44 14-8 16-105 8-58-13z M85 228l38 30-14 25 26 77H18l19-89z"
        fill="#24242a" opacity={0.74} />
      <path d="M176 150l-11 33 14 30 35 28 M60 140l57 12 104-8 M109 283l26 70"
        fill="none" stroke={rim} strokeWidth={2} opacity={0.62} />
    </svg>
  );
}

export const VertigoLensRig: React.FC<NoirBounds & {
  startFrame: number;
  endFrame: number;
  direction?: 'push' | 'pull';
  subject?: React.ReactNode;
}> = ({x, y, width, height, startFrame, endFrame, direction = 'push', subject}) => {
  const {frame} = useFilm();
  const lamp = React.useId();
  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  const progress = direction === 'push' ? p : 1 - p;

  // Recompute focal length with camera distance so the subject plane keeps a constant scale.
  const subjectDistance = 10 - 6.2 * progress;
  const focal = subjectDistance * 64;
  const project = (worldX: number, worldY: number, behindSubject: number) => {
    const scale = focal / (subjectDistance + behindSubject);
    return [500 + worldX * scale, 168 + worldY * scale];
  };
  const portal = (depth: number) => [
    project(-8.5, -4.8, depth), project(8.5, -4.8, depth),
    project(8.5, 4.0, depth), project(-8.5, 4.0, depth),
  ];
  const path = (points: number[][]) => points.map((point) => point.join(',')).join(' ');
  const far = portal(36);
  const near = portal(0);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, overflow: 'hidden', background: '#15151a'}}>
      <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 1000 420" preserveAspectRatio="none"
        style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id={lamp} cx="50%" cy="37%" r="55%">
            <stop stopColor="#c9c5bd" />
            <stop offset="51%" stopColor="#6d6d73" />
            <stop offset="100%" stopColor="#202025" />
          </radialGradient>
        </defs>
        <rect width={1000} height={420} fill={`url(#${lamp})`} />
        <polygon points={path([near[3], far[3], far[2], near[2]])} fill="#26272c" />
        {[0, 1, 2, 3].map((i) => (
          <polyline key={i} points={path([far[i], near[i]])} fill="none" stroke="#c6c4c0" strokeOpacity={0.62} strokeWidth={2} />
        ))}
        {[36, 27, 19, 12, 7, 3].map((depth, i) => (
          <polygon key={depth} points={path(portal(depth))} fill="none"
            stroke={i % 2 === 0 ? '#777980' : '#b5b3b0'} strokeWidth={i + 2} />
        ))}
        {[-6, -3, 0, 3, 6].map((line) => (
          <polyline key={line} points={path([project(line, 4, 36), project(line, 4, 0)])}
            fill="none" stroke="#929197" strokeOpacity={0.36} strokeWidth={1.4} />
        ))}
      </svg>
      <div style={{
        position: 'absolute', left: '50%', bottom: '-0.8%', transform: 'translateX(-50%)',
        height: '72%', width: '35%',
      }}>{subject ?? <NoirSilhouette />}</div>
    </div>
  );
};
