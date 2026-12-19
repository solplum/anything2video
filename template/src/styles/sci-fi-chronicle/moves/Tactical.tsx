import React from 'react';
import {hashSeed, mulberry32, useFilm} from '../../../core';
import {evalSeverableChain, ImpactBurstVfx, type StrikePose} from '../../../core/narrative';
import {SCIFI_COLORS} from '../palette';

const TUNABLES = {reticleSpeed: 0.45, pulseFrames: 45, gravity: 960};

export interface TargetingReticleProps {
  readonly cx: number;
  readonly cy: number;
  readonly r?: number;
  readonly color?: string;
}

export const TargetingReticle: React.FC<TargetingReticleProps> = ({
  cx,
  cy,
  r = 345,
  color = SCIFI_COLORS.reticleRed,
}) => {
  const {frame} = useFilm();
  const rot = frame * TUNABLES.reticleSpeed;
  const rev = -frame * 0.32;
  return (
    <g>
      <g transform={`translate(${cx}, ${cy}) rotate(${rot})`} stroke={color} fill="none">
        <circle cx={0} cy={0} r={r} strokeWidth={1.8} strokeDasharray="16 10" opacity={0.82} />
        <circle cx={0} cy={0} r={r * 1.18} strokeWidth={1.3} strokeDasharray="4 10" opacity={0.56} />
        {Array.from({length: 24}, (_, i) => {
          const ang = (i * Math.PI) / 12;
          const major = i % 2 === 0;
          return (
            <line
              key={i}
              x1={Math.cos(ang) * (r - (major ? 16 : 8))}
              y1={Math.sin(ang) * (r - (major ? 16 : 8))}
              x2={Math.cos(ang) * (r + (major ? 16 : 8))}
              y2={Math.sin(ang) * (r + (major ? 16 : 8))}
              strokeWidth={major ? 2.2 : 1.2}
              opacity={major ? 0.88 : 0.55}
            />
          );
        })}
      </g>
      <g transform={`translate(${cx}, ${cy}) rotate(${rev})`} stroke="#FF5B4A" fill="none" opacity={0.62}>
        <ellipse cx={0} cy={0} rx={r * 1.3} ry={r * 0.48} strokeWidth={1.6} strokeDasharray="10 8" />
      </g>
    </g>
  );
};

export interface TacticalShockMapProps {
  readonly startFrame?: number;
  readonly siphonCount?: number;
}

export const TacticalShockMap: React.FC<TacticalShockMapProps> = ({
  startFrame = 1,
  siphonCount = 8,
}) => {
  const {frame} = useFilm();
  const pulse = ((frame - startFrame) % TUNABLES.pulseFrames) / TUNABLES.pulseFrames;
  const nodes = React.useMemo(() => {
    const rng = mulberry32(hashSeed('tactical-shock', siphonCount));
    return Array.from({length: siphonCount}, (_, i) => ({
      x: 420 + (i / Math.max(1, siphonCount - 1)) * 1020 + (rng() - 0.5) * 60,
      y: 430 + Math.sin(i * 1.3) * 145,
    }));
  }, [siphonCount]);

  return (
    <g>
      <rect x={160} y={290} width={1600} height={600} rx={12} fill="#08111E" stroke="rgba(108,226,255,0.34)" strokeWidth={2} />
      <g stroke="rgba(108,226,255,0.1)" strokeWidth={1} fill="none">
        {Array.from({length: 12}, (_, i) => (
          <line key={`gv-${i}`} x1={240 + i * 125} y1={296} x2={240 + i * 125} y2={884} />
        ))}
        {Array.from({length: 5}, (_, i) => (
          <line key={`gh-${i}`} x1={168} y1={350 + i * 115} x2={1752} y2={350 + i * 115} />
        ))}
      </g>
      <g fill="#192638" stroke="#3B5574" strokeWidth={1.8}>
        <path d="M220 350 L540 330 L640 420 L590 540 L420 560 L250 480 Z" />
        <path d="M680 340 L1080 320 L1220 450 L1140 600 L860 640 L710 510 Z" />
        <path d="M1260 390 L1660 360 L1700 580 L1490 730 L1320 650 Z" />
      </g>
      {nodes.map((n, i) => {
        const ringR = 14 + ((pulse + i * 0.14) % 1) * 68;
        const ringAlpha = 1 - ((pulse + i * 0.14) % 1);
        return (
          <g key={i}>
            <path
              d={`M ${n.x} ${n.y} Q ${(n.x + 1540) / 2} ${n.y - 190} 1580 320`}
              fill="none"
              stroke={SCIFI_COLORS.magmaCore}
              strokeWidth={2.5}
              strokeDasharray="10 8"
              strokeDashoffset={-frame * 3.5}
              opacity={0.82}
            />
            <circle cx={n.x} cy={n.y} r={ringR} fill="none" stroke={SCIFI_COLORS.magmaBright} strokeWidth={2} opacity={ringAlpha} />
            <circle cx={n.x} cy={n.y} r={8} fill="#FFE28A" />
          </g>
        );
      })}
    </g>
  );
};

export interface SeverableSiphonNetworkProps {
  readonly cutFrame: number;
  readonly strikePose?: StrikePose;
  readonly coreX?: number;
  readonly coreY?: number;
}

export const SeverableSiphonNetwork: React.FC<SeverableSiphonNetworkProps> = ({
  cutFrame,
  strikePose,
  coreX = 1580,
  coreY = 320,
}) => {
  const {frame} = useFilm();
  const anchors = React.useMemo(
    () => [
      {ax: 440, ay: 470, cutIndex: 5},
      {ax: 760, ay: 540, cutIndex: 6},
      {ax: 1080, ay: 495, cutIndex: 5},
      {ax: 1320, ay: 595, cutIndex: 4},
    ],
    []
  );

  const states = anchors.map((a, idx) =>
    evalSeverableChain(frame, {
      ax: a.ax,
      ay: a.ay,
      bx: coreX,
      by: coreY,
      links: 11,
      sag: -48 + idx * 8,
      cutIndex: a.cutIndex,
      cutFrame: cutFrame + idx * 4,
      gravity: TUNABLES.gravity,
    })
  );

  const primaryCut = states[0];
  const cutProgress = strikePose && strikePose.phase !== 'idle' ? Math.max(0, Math.min(1, (strikePose.weaponAngleDeg + 145) / -165)) : 0;
  const slashX = 420 + cutProgress * (primaryCut.cutX - 420);
  const slashY = 470 + cutProgress * (primaryCut.cutY - 470);

  return (
    <g>
      {states.map((st, idx) => (
        <g key={idx}>
          {st.links.map((lk, li) => (
            <g key={li} transform={`translate(${lk.x.toFixed(1)}, ${lk.y.toFixed(1)}) rotate(${lk.angleDeg.toFixed(1)})`} opacity={lk.opacity}>
              {lk.side === 'shard' ? (
                <polygon points="0,-7 9,0 0,7 -9,0" fill="#FFE28A" />
              ) : (
                <rect x={-16} y={-4} width={32} height={8} rx={3} fill={st.severed ? '#FF6A48' : SCIFI_COLORS.magmaCore} stroke="#FFD6A0" strokeWidth={1.2} />
              )}
            </g>
          ))}
        </g>
      ))}
      {strikePose?.slashTrail.visible && (
        <path
          d={`M 420 510 Q ${(420 + slashX) / 2} 280 ${slashX} ${slashY}`}
          fill="none"
          stroke="#7EE6FF"
          strokeWidth={10}
          strokeLinecap="round"
          opacity={strikePose.slashTrail.opacity}
        />
      )}
      {strikePose && strikePose.impactIntensity > 0.04 && (
        <ImpactBurstVfx
          x={primaryCut.cutX}
          y={primaryCut.cutY}
          intensity={strikePose.impactIntensity}
          sparks={strikePose.sparks}
          shockwaveRadius={strikePose.shockwaveRadius}
          shockwaveOpacity={strikePose.shockwaveOpacity}
          color="#7EE6FF"
        />
      )}
    </g>
  );
};
