import React from 'react';
import {clamp01, easeInOutCubic, easeOutCubic, fbm1, seg, useFilm, type ManifestBuilder} from '../../core';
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
  const t = seg(frame, startFrame, endFrame);
  const offset = -90 + 175 * (0.25 * t + 0.75 * easeInOutCubic(t)) + fbm1('noir-blind', frame * 0.035) * 28;
  const breathAngle = angle + fbm1('noir-blind-ang', frame * 0.025) * 1.4;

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
          patternTransform={`rotate(${breathAngle.toFixed(2)} 500 210)`}>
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
}> = ({mode, startFrame, endFrame = startFrame + 12, outgoing, children}) => {
  const {frame} = useFilm();
  const raw = seg(frame, startFrame, endFrame);
  const p = 0.2 * raw + 0.8 * easeInOutCubic(raw);
  const picture = {position: 'absolute', inset: 0} as const;
  if (mode === 'hard') {
    if (frame < startFrame) return <div style={picture}>{outgoing}</div>;
    const flash = clamp01(1 - (frame - startFrame) / 3);
    return <>
      <div style={picture}>{children}</div>
      {flash > 0 && <div aria-hidden="true" style={{...picture, pointerEvents: 'none', background: C.silver, opacity: flash * 0.28}} />}
    </>;
  }
  if (frame < startFrame) return <div style={picture}>{outgoing}</div>;
  if (frame >= endFrame) return <div style={picture}>{children}</div>;
  if (mode === 'iris') {
    const rPct = 10 + 72 * easeOutCubic(raw);
    return <>
      <div style={picture}>{outgoing}</div>
      <div style={{...picture, clipPath: `circle(${rPct.toFixed(1)}% at 50% 50%)`}}>
        {children}
      </div>
      <div aria-hidden="true" style={{
        ...picture, pointerEvents: 'none',
        background: `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, rPct - 2).toFixed(1)}%, rgba(241,239,233,0.45) ${rPct.toFixed(1)}%, transparent ${(rPct + 3).toFixed(1)}%)`,
      }} />
    </>;
  }
  // Optical shutter wipe + tungsten silver gate light-leak push (never an abrupt midpoint hard-cut)
  const sweepPct = (p * 116 - 8).toFixed(1);
  return <>
    <div style={picture}>{outgoing}</div>
    <div style={{...picture, clipPath: `polygon(0 0, ${sweepPct}% 0, ${(p * 116 + 6).toFixed(1)}% 100%, 0 100%)`}}>
      {children}
    </div>
    <div aria-hidden="true" style={{
      ...picture, pointerEvents: 'none',
      background: `linear-gradient(102deg, transparent ${Math.max(0, p * 116 - 14).toFixed(1)}%, rgba(241, 239, 233, ${(0.72 * Math.sin(p * Math.PI)).toFixed(2)}) ${(p * 116).toFixed(1)}%, transparent ${(p * 116 + 14).toFixed(1)}%)`,
    }} />
  </>;
};

export function NoirSilhouette({tone = C.black, rim = '#8c8e96'}: {tone?: string; rim?: string}) {
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 240 360" style={{display: 'block', overflow: 'visible'}}>
      {/* Sculpted classic 1940s noir trench-coat & angled fedora profile silhouette (non-poly Bezier contours) */}
      <path
        d="M22 360 C26 300 32 252 62 222 C74 210 86 196 86 178 C82 162 72 152 66 138
           C60 124 68 110 82 106 L44 96 C66 86 84 82 96 76 C98 44 114 26 142 26
           C166 26 184 42 186 72 L226 84 C208 98 184 102 166 105
           C168 126 164 148 156 164 C154 176 160 194 174 212
           C204 240 218 286 226 360 Z"
        fill={tone}
        stroke={rim}
        strokeWidth={2.1}
        strokeLinejoin="round"
      />
      {/* Shadow fold & upturned coat collar Chiaroscuro rim planes */}
      <path
        d="M84 196 L104 266 L122 232 L144 274 L166 202 C148 214 106 216 84 196 Z"
        fill="#1e1f25"
        opacity={0.78}
      />
      <path
        d="M66 94 C106 84 156 80 218 85 C176 96 116 98 54 96 Z"
        fill="#2a2b32"
        stroke={rim}
        strokeWidth={1.6}
      />
      <path
        d="M166 106 C170 128 164 148 156 166 M174 212 C202 242 214 284 222 356 M96 76 C122 68 156 68 184 72"
        fill="none"
        stroke={rim}
        strokeWidth={2.2}
        strokeLinecap="round"
        opacity={0.74}
      />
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
        position: 'absolute', left: '50%', bottom: '-0.8%',
        transform: `translate(-50%, ${(fbm1('noir-breath', frame * 0.045) * 2.6).toFixed(1)}px)`,
        height: '72%', width: '35%',
      }}>{subject ?? <NoirSilhouette />}</div>
    </div>
  );
};
