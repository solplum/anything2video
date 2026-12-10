import React from 'react';
import {clamp01, easeInOutCubic, easeOutCubic, fbm1, seg, useFilm, type ManifestBuilder} from '../../core';
import {NOIR_COLORS as C} from './palette';

export type NoirBounds = {x: number; y: number; width: number; height: number};
export type NoirCut = 'shutter' | 'iris' | 'hard';

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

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
  const uid = safeId(React.useId());
  const gradient = `noir-vb-grad-${uid}`;
  const field = `noir-vb-field-${uid}`;
  const t = seg(frame, startFrame, endFrame);
  const offset = -90 + 175 * (0.25 * t + 0.75 * easeInOutCubic(t)) + fbm1('noir-blind', frame * 0.035) * 28;
  const breathAngle = angle + fbm1('noir-blind-ang', frame * 0.025) * 1.4;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 420"
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      style={{position: 'absolute', inset: 0, pointerEvents: 'none', mixBlendMode: 'screen', opacity: strength}}
    >
      <defs>
        <linearGradient id={gradient} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#f5f1e8" stopOpacity={0} />
          <stop offset="37%" stopColor="#f5f1e8" stopOpacity={0.5} />
          <stop offset="67%" stopColor="#e5e2da" stopOpacity={0.34} />
          <stop offset="100%" stopColor="#b5b5b8" stopOpacity={0} />
        </linearGradient>
        <pattern
          id={field}
          width={1600}
          height={63}
          patternUnits="userSpaceOnUse"
          x={-300}
          y={offset}
          patternTransform={`rotate(${breathAngle.toFixed(2)} 500 210)`}
        >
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
    return (
      <>
        <div style={picture}>{children}</div>
        {flash > 0 && (
          <div aria-hidden="true" style={{...picture, pointerEvents: 'none', background: C.silver, opacity: flash * 0.28}} />
        )}
      </>
    );
  }
  if (frame < startFrame) return <div style={picture}>{outgoing}</div>;
  if (frame >= endFrame) return <div style={picture}>{children}</div>;
  if (mode === 'iris') {
    const rPct = 10 + 72 * easeOutCubic(raw);
    return (
      <>
        <div style={picture}>{outgoing}</div>
        <div style={{...picture, clipPath: `circle(${rPct.toFixed(1)}% at 50% 50%)`}}>{children}</div>
        <div
          aria-hidden="true"
          style={{
            ...picture,
            pointerEvents: 'none',
            background: `radial-gradient(circle at 50% 50%, transparent ${Math.max(0, rPct - 2).toFixed(1)}%, rgba(241,239,233,0.45) ${rPct.toFixed(1)}%, transparent ${(rPct + 3).toFixed(1)}%)`,
          }}
        />
      </>
    );
  }
  const sweepPct = (p * 116 - 8).toFixed(1);
  return (
    <>
      <div style={picture}>{outgoing}</div>
      <div
        style={{
          ...picture,
          clipPath: `polygon(0 0, ${sweepPct}% 0, ${(p * 116 + 6).toFixed(1)}% 100%, 0 100%)`,
        }}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        style={{
          ...picture,
          pointerEvents: 'none',
          background: `linear-gradient(102deg, transparent ${Math.max(0, p * 116 - 14).toFixed(1)}%, rgba(241, 239, 233, ${(0.72 * Math.sin(p * Math.PI)).toFixed(2)}) ${(p * 116).toFixed(1)}%, transparent ${(p * 116 + 14).toFixed(1)}%)`,
        }}
      />
    </>
  );
};

export function NoirSilhouette({tone = '#060608', rim = '#ece8df'}: {tone?: string; rim?: string}) {
  return (
    <svg aria-hidden="true" width="100%" height="100%" viewBox="0 0 260 380" style={{display: 'block', overflow: 'visible'}}>
      <path
        d="M16 380
           C20 318 30 262 52 228
           C64 210 78 198 86 184
           L78 148
           L102 140
           C98 128 96 116 98 106
           L58 98
           C76 90 92 86 102 82
           L108 42
           C118 28 134 26 144 33
           C154 25 170 28 178 44
           L184 81
           C196 86 212 90 232 97
           L188 105
           C188 118 183 132 175 142
           L192 152
           L178 188
           C194 202 212 222 224 256
           C236 292 242 336 246 380 Z"
        fill={tone}
      />
      <path
        d="M144 32 C154 25 170 28 178 44 L184 81 C198 86 214 91 232 97"
        fill="none"
        stroke={rim}
        strokeWidth={2.8}
        strokeLinecap="round"
        opacity={0.92}
      />
      <path
        d="M188 105 C188 118 183 132 175 142 L192 152 L178 188 C196 204 212 224 224 256 C235 290 241 334 245 378"
        fill="none"
        stroke={rim}
        strokeWidth={3}
        strokeLinecap="round"
        opacity={0.86}
      />
      <path
        d="M104 74 C126 68 162 68 184 74 L185 82 C160 76 126 76 102 82 Z"
        fill="#24252d"
      />
      <path
        d="M64 97 C106 88 162 88 226 96 C182 104 114 104 64 97 Z"
        fill="#15161b"
      />
      <path
        d="M140 34 L138 66"
        stroke="#272830"
        strokeWidth={4}
        strokeLinecap="round"
      />
      <path
        d="M84 184 L110 258 L132 222 L154 264 L180 186 L192 152 L166 168 L130 174 L92 166 Z"
        fill="#14151a"
      />
      <path
        d="M178 188 L192 152 L166 168"
        fill="none"
        stroke={rim}
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={0.72}
      />
      <path
        d="M96 248 C94 294 88 336 84 378 M168 248 C174 294 182 336 188 378"
        fill="none"
        stroke="#272830"
        strokeWidth={2.6}
        strokeLinecap="round"
      />
    </svg>
  );
}

export const CinemaViewfinderMarks: React.FC<{label?: string}> = ({label = '2.39:1 ANAMORPHIC · 35MM'}) => (
  <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <svg viewBox="0 0 1000 420" preserveAspectRatio="none" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
      <g stroke="rgba(244, 240, 231, 0.34)" strokeWidth={1.4} fill="none">
        <polyline points="22,52 22,20 58,20" />
        <polyline points="942,20 978,20 978,52" />
        <polyline points="22,368 22,400 58,400" />
        <polyline points="942,400 978,400 978,368" />
        <line x1={490} y1={210} x2={510} y2={210} opacity={0.45} />
        <line x1={500} y1={200} x2={500} y2={220} opacity={0.45} />
      </g>
    </svg>
    <div
      style={{
        position: 'absolute',
        right: 34,
        bottom: 16,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 15,
        letterSpacing: '0.18em',
        color: 'rgba(244, 240, 231, 0.44)',
      }}
    >
      {label}
    </div>
  </div>
);

export const OpticalLensScale: React.FC<{
  side: 'left' | 'right';
  title: string;
  valueText: string;
  subText: string;
  progress: number;
  ticks: readonly string[];
  compact?: boolean;
  dockedStyle?: React.CSSProperties;
}> = ({side, title, valueText, subText, progress, ticks, compact = false, dockedStyle}) => {
  const pct = clamp01(progress) * 100;
  return (
    <div
      style={{
        position: 'absolute',
        [side]: compact ? 24 : 52,
        top: compact ? '24%' : '26%',
        width: compact ? 210 : 276,
        padding: compact ? '12px 14px' : '16px 20px',
        background: 'linear-gradient(180deg, rgba(12, 12, 16, 0.78) 0%, rgba(7, 7, 10, 0.9) 100%)',
        borderTop: `1.5px solid rgba(244, 240, 231, 0.65)`,
        borderBottom: `1.5px solid rgba(244, 240, 231, 0.28)`,
        [side === 'left' ? 'borderLeft' : 'borderRight']: '2px solid rgba(244, 240, 231, 0.5)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        color: C.ivory,
        pointerEvents: 'none',
        ...dockedStyle,
      }}
    >
      <div style={{fontSize: compact ? 15 : 19, letterSpacing: '0.16em', color: C.warmMid}}>{title}</div>
      <div style={{fontSize: compact ? 36 : 48, fontWeight: 700, lineHeight: 1.08, marginTop: 4, color: C.ivory}}>
        {valueText}
      </div>
      <div style={{position: 'relative', height: 26, marginTop: 10, borderBottom: '1px solid rgba(244,240,231,0.34)'}}>
        {Array.from({length: 13}, (_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${(i / 12) * 100}%`,
              bottom: 0,
              width: 1,
              height: i % 3 === 0 ? 14 : 7,
              background: i % 3 === 0 ? C.ivory : 'rgba(244,240,231,0.4)',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: `${pct.toFixed(1)}%`,
            bottom: 0,
            width: 3,
            height: 22,
            transform: 'translateX(-1.5px)',
            background: C.ivory,
            boxShadow: '0 0 8px rgba(244,240,231,0.85)',
          }}
        />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: compact ? 13 : 15, color: C.warmMid}}>
        {ticks.map((tk) => (
          <span key={tk}>{tk}</span>
        ))}
      </div>
      <div style={{fontSize: compact ? 17 : 21, marginTop: 10, color: C.silver, letterSpacing: '0.04em'}}>{subText}</div>
    </div>
  );
};

export const VertigoLensRig: React.FC<
  NoirBounds & {
    startFrame: number;
    endFrame: number;
    direction?: 'push' | 'pull';
    subjectX?: string;
    subject?: React.ReactNode;
  }
> = ({x, y, width, height, startFrame, endFrame, direction = 'push', subjectX = '39%', subject}) => {
  const {frame} = useFilm();
  const uid = safeId(React.useId());
  const backGlow = `noir-rig-glow-${uid}`;
  const floorReflect = `noir-rig-floor-${uid}`;
  const blindPat = `noir-rig-blind-${uid}`;
  const wallGrad = `noir-rig-wall-${uid}`;
  const puddleReflect = `noir-rig-puddle-${uid}`;

  const p = easeInOutCubic(seg(frame, startFrame, endFrame));
  const progress = direction === 'push' ? p : 1 - p;

  const subjectDistance = 10 - 6.2 * progress;
  const focal = subjectDistance * 64;
  const project = (worldX: number, worldY: number, behindSubject: number): [number, number] => {
    const scale = focal / (subjectDistance + behindSubject);
    return [500 + worldX * scale, 184 + worldY * scale];
  };
  const portal = (depth: number) => [
    project(-8.5, -4.6, depth),
    project(8.5, -4.6, depth),
    project(8.5, 4.0, depth),
    project(-8.5, 4.0, depth),
  ];
  const poly = (pts: number[][]) => pts.map((pt) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
  const far = portal(36);
  const near = portal(0);
  const bays = [
    [36, 29],
    [27, 21],
    [19, 14],
    [12, 8],
    [6.5, 3],
  ] as const;

  const doorTL = project(-2.9, -4.0, 36);
  const doorTR = project(2.9, -4.0, 36);
  const doorBR = project(2.9, 4.0, 36);
  const doorBL = project(-2.9, 4.0, 36);
  const doorW = doorTR[0] - doorTL[0];
  const doorH = doorBL[1] - doorTL[1];
  const portrait = height > width * 0.6;

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, overflow: 'hidden', background: '#09090c'}}>
      <svg
        aria-hidden="true"
        width="100%"
        height="100%"
        viewBox="0 0 1000 420"
        preserveAspectRatio={portrait ? 'xMidYMid slice' : 'none'}
        style={{position: 'absolute', inset: 0}}
      >
        <defs>
          <radialGradient id={backGlow} cx="50%" cy="44%" r="54%">
            <stop offset="0%" stopColor="#f3efe6" stopOpacity="0.96" />
            <stop offset="32%" stopColor="#9f9c95" stopOpacity="0.62" />
            <stop offset="68%" stopColor="#2c2d34" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#08080b" stopOpacity="0.95" />
          </radialGradient>
          <linearGradient id={wallGrad} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#08080b" />
            <stop offset="38%" stopColor="#2b2c33" />
            <stop offset="50%" stopColor="#58575c" />
            <stop offset="62%" stopColor="#2b2c33" />
            <stop offset="100%" stopColor="#08080b" />
          </linearGradient>
          <linearGradient id={floorReflect} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#f3efe6" stopOpacity="0.72" />
            <stop offset="28%" stopColor="#a8a49c" stopOpacity="0.38" />
            <stop offset="72%" stopColor="#3c3c44" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#0a0a0d" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient id={puddleReflect} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#f5f1e8" stopOpacity="0.62" />
            <stop offset="60%" stopColor="#9e9b94" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#16161b" stopOpacity="0" />
          </linearGradient>
          <pattern id={blindPat} width="120" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <rect width="120" height="15" fill="#f3efe6" fillOpacity="0.22" />
          </pattern>
        </defs>

        <rect width={1000} height={420} fill={`url(#${wallGrad})`} />
        <polygon points={poly([near[0], far[0], far[3], near[3]])} fill="#141419" />
        <polygon points={poly([far[1], near[1], near[2], far[2]])} fill="#1a1a21" />
        <polygon points={poly([near[0], near[1], far[1], far[0]])} fill="#0e0e12" />
        <polygon points={poly([near[3], far[3], far[2], near[2]])} fill="#101014" />

        <polygon points={poly([doorBL, doorBR, [830, 420], [170, 420]])} fill={`url(#${floorReflect})`} />
        <polygon
          points={`${(doorBL[0] - doorW * 0.1).toFixed(1)},${doorBL[1].toFixed(1)} ${(doorBR[0] + doorW * 0.1).toFixed(1)},${doorBR[1].toFixed(1)} ${(doorBR[0] + doorW * 0.85).toFixed(1)},${(doorBR[1] + doorH * 1.45).toFixed(1)} ${(doorBL[0] - doorW * 0.85).toFixed(1)},${(doorBL[1] + doorH * 1.45).toFixed(1)}`}
          fill={`url(#${puddleReflect})`}
        />

        <polygon points={poly(far)} fill="#1d1e24" />
        <rect width={1000} height={420} fill={`url(#${backGlow})`} opacity={0.72} />
        <polygon points={poly([doorTL, doorTR, doorBR, doorBL])} fill="#f1ede3" opacity={0.9} />
        <polygon points={poly([doorTL, doorTR, doorBR, doorBL])} fill="none" stroke="#16161c" strokeWidth={3} />

        {bays.map(([dBack, dFront], idx) => {
          const b = portal(dBack);
          const f = portal(dFront);
          const shade = 14 + idx * 5;
          const beamColor = `rgb(${shade}, ${shade}, ${shade + 5})`;
          const alcoveLeft = [project(-8.5, -2.9, dBack), project(-8.5, -2.9, dFront), project(-8.5, 4.0, dFront), project(-8.5, 4.0, dBack)];
          const alcoveRight = [project(8.5, -2.9, dBack), project(8.5, -2.9, dFront), project(8.5, 4.0, dFront), project(8.5, 4.0, dBack)];
          const ceilL = project(-1.4, -4.6, (dBack + dFront) / 2);
          const ceilR = project(1.4, -4.6, (dBack + dFront) / 2);
          const floorL = project(-1.6, 4.0, (dBack + dFront) / 2);
          const floorR = project(1.6, 4.0, (dBack + dFront) / 2);
          const lampW = Math.max(4, (ceilR[0] - ceilL[0]) * 0.45);
          const lampCx = (ceilL[0] + ceilR[0]) / 2;
          const lampCy = (ceilL[1] + ceilR[1]) / 2;
          const reflCx = (floorL[0] + floorR[0]) / 2;
          const reflCy = (floorL[1] + floorR[1]) / 2;
          return (
            <g key={dBack}>
              <polygon points={poly(alcoveLeft)} fill="#0c0c10" opacity={0.78} />
              <polygon points={poly(alcoveRight)} fill="#222229" opacity={0.72} />
              <polygon points={poly([f[0], b[0], b[3], f[3]])} fill={beamColor} opacity={0.85} />
              <polygon points={poly([b[1], f[1], f[2], b[2]])} fill={beamColor} opacity={0.82} />
              <polygon points={poly([f[0], f[1], b[1], b[0]])} fill="#0b0b0f" opacity={0.9} />
              <polyline points={poly([b[0], b[1], b[2]])} fill="none" stroke="#dedbd2" strokeOpacity={0.22 + idx * 0.06} strokeWidth={1.6} />
              <polyline points={poly([f[0], f[3]])} fill="none" stroke="#cfccc4" strokeOpacity={0.24} strokeWidth={1.4} />
              <ellipse cx={lampCx} cy={lampCy} rx={lampW} ry={Math.max(2, lampW * 0.24)} fill="#f3efe6" opacity={0.55 - idx * 0.06} />
              <ellipse cx={reflCx} cy={reflCy} rx={lampW * 1.15} ry={Math.max(2, lampW * 0.28)} fill="#f3efe6" opacity={0.22 - idx * 0.02} />
            </g>
          );
        })}

        <polygon points={poly([near[0], far[0], far[3], near[3]])} fill={`url(#${blindPat})`} opacity={0.45} />
        <polygon points={poly([near[3], far[3], far[2], near[2]])} fill={`url(#${blindPat})`} opacity={0.34} />

        {[-5, -2.5, 0, 2.5, 5].map((lx) => (
          <polyline
            key={lx}
            points={poly([project(lx, 4.0, 36), project(lx, 4.0, 0)])}
            fill="none"
            stroke="#c6c2b8"
            strokeOpacity={0.22}
            strokeWidth={1.2}
          />
        ))}
        {[240, 285, 330, 375].map((fy, idx) => (
          <line
            key={fy}
            x1={320 - idx * 40}
            y1={fy}
            x2={680 + idx * 40}
            y2={fy}
            stroke="#08080b"
            strokeOpacity={0.45}
            strokeWidth={2.5}
          />
        ))}
      </svg>
      <div
        style={{
          position: 'absolute',
          left: subjectX,
          bottom: '-2.5%',
          transform: `translate(-50%, ${(fbm1('noir-breath', frame * 0.045) * 2.4).toFixed(1)}px)`,
          height: portrait ? '58%' : '71%',
          width: portrait ? '44%' : '33%',
          filter: 'drop-shadow(-10px 8px 18px rgba(0, 0, 0, 0.85))',
        }}
      >
        {subject ?? <NoirSilhouette />}
      </div>
    </div>
  );
};
