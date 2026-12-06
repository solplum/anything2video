import React from 'react';
import {
  FONT_MONO,
  FONT_SANS,
  hashSeed,
  mulberry32,
  seg,
  SPRING,
  springTo,
  useFilm,
  type ManifestBuilder,
} from '../../core';
import {
  type ClashReactionPose,
  evalSeverableChain,
  ImpactBurstVfx,
  type StrikePose,
} from '../../core/narrative';
import {SCIFI_COLORS} from './palette';

export type SciFiSound = 'radar_ping' | 'warp_hum' | 'shield_impact' | 'blade_clash' | 'chain_snap';

export function emitSciFiEvents(
  manifest: ManifestBuilder,
  events: ReadonlyArray<{type: SciFiSound; frame: number; gain?: number; pan?: number; duration?: number}>
): void {
  for (const ev of events) {
    manifest.event({
      type: ev.type,
      frame: ev.frame,
      gain: ev.gain ?? 0.62,
      pan: ev.pan ?? 0,
      ...(ev.duration ? {duration: ev.duration} : {}),
    });
  }
}

export interface CelestialOrbProps {
  readonly kind: 'earth' | 'devourer' | 'mars' | 'dyson-sun';
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly spinSpeed?: number;
}

export const CelestialOrb: React.FC<CelestialOrbProps> = ({
  kind,
  cx,
  cy,
  r,
  spinSpeed = 0.55,
}) => {
  const {frame} = useFilm();
  const clipId = `sf-orb-${kind}-${Math.round(cx)}-${Math.round(cy)}`;
  const rot = (frame - 1) * spinSpeed;

  if (kind === 'devourer') {
    return (
      <g>
        <defs>
          <radialGradient id={`${clipId}-grad`} cx="0.34" cy="0.4" r="0.68">
            <stop offset="0%" stopColor="#3B2926" />
            <stop offset="48%" stopColor="#1E181D" />
            <stop offset="100%" stopColor="#070609" />
          </radialGradient>
          <radialGradient id={`${clipId}-core`} cx="0.46" cy="0.52" r="0.52">
            <stop offset="0%" stopColor="#FF5E24" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#0A090D" stopOpacity="0" />
          </radialGradient>
          <clipPath id={clipId}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        </defs>
        <circle cx={cx} cy={cy} r={r + 14} fill={SCIFI_COLORS.magmaCore} opacity={0.22} />
        <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-grad)`} />
        <g clipPath={`url(#${clipId})`}>
          <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-core)`} />
          <g transform={`translate(${cx}, ${cy}) scale(${r / 285})`}>
            <g fill="#121015" opacity={0.76}>
              <polygon points="-265,-145 -130,-120 -160,-10 -280,-40" />
              <polygon points="-105,-195 55,-180 10,-65 -120,-100" />
              <polygon points="-235,20 -80,10 -45,145 -210,140" />
              <polygon points="-30,-35 160,-60 185,95 -10,120" />
            </g>
            <g stroke={SCIFI_COLORS.magmaCore} strokeWidth={7} fill="none" opacity={0.68}>
              <path d="M-270 -55 L-180 -30 L-120 -87 L-40 -23 L60 -63 L175 -37" />
              <path d="M-230 70 L-140 37 L-60 100 L50 63 L165 97" />
              <path d="M-140 -200 L-93 -127 L-120 -87 L-65 20 L-25 165" />
            </g>
            <g stroke={SCIFI_COLORS.magmaBright} strokeWidth={2.2} fill="none" opacity={0.95}>
              <path d="M-270 -55 L-180 -30 L-120 -87 L-40 -23 L60 -63 L175 -37" />
              <path d="M-230 70 L-140 37 L-60 100 L50 63 L165 97" />
              <path d="M-140 -200 L-93 -127 L-120 -87 L-65 20 L-25 165" />
            </g>
          </g>
        </g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E04234" strokeWidth={2.5} opacity={0.75} />
      </g>
    );
  }

  const isSun = kind === 'dyson-sun';
  const isMars = kind === 'mars';
  const base0 = isSun ? '#FFF0A8' : isMars ? '#D67844' : '#2E6CA4';
  const base1 = isSun ? '#F47A1E' : isMars ? '#6E3220' : '#123055';
  const rim = isSun ? '#FFE480' : isMars ? '#FFAA66' : SCIFI_COLORS.fresnelCyan;

  return (
    <g>
      <defs>
        <radialGradient id={`${clipId}-grad`} cx="0.65" cy="0.35" r="0.72">
          <stop offset="0%" stopColor={base0} />
          <stop offset="52%" stopColor={base1} />
          <stop offset="100%" stopColor="#050B16" />
        </radialGradient>
        <radialGradient id={`${clipId}-rim`} cx="0.5" cy="0.5" r="0.54">
          <stop offset="82%" stopColor={rim} stopOpacity="0" />
          <stop offset="96%" stopColor={rim} stopOpacity="0.66" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.92" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>

      <g transform={`translate(${cx}, ${cy}) rotate(-18)`}>
        <ellipse cx={0} cy={0} rx={r * 1.46} ry={r * 0.42} fill="none" stroke={rim} strokeWidth={1.6} opacity={0.55} />
        <ellipse
          cx={0}
          cy={0}
          rx={r * 1.72}
          ry={r * 0.54}
          fill="none"
          stroke={rim}
          strokeWidth={1.2}
          strokeDasharray="8 8"
          opacity={0.4}
        />
      </g>

      <circle cx={cx} cy={cy} r={r + 14} fill={rim} opacity={0.24} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-grad)`} />
      {!isSun && (
        <g clipPath={`url(#${clipId})`}>
          <g transform={`translate(${cx + (rot % (r * 0.5))}, ${cy}) scale(${r / 216})`}>
            <g stroke={rim} strokeWidth={0.9} opacity={0.18} fill="none">
              <ellipse cx={0} cy={0} rx={216} ry={60} />
              <ellipse cx={0} cy={0} rx={216} ry={130} />
              <ellipse cx={0} cy={0} rx={90} ry={216} />
            </g>
            <g
              fill={isMars ? '#4E7D58' : '#255582'}
              stroke={isMars ? '#7BB686' : SCIFI_COLORS.earthCoast}
              strokeWidth={1.2}
              opacity={0.9}
            >
              <path d="M-180 -135 L-130 -150 L-75 -138 L-45 -102 L-65 -78 L-42 -52 L-78 -22 L-110 -32 L-135 -5 L-170 -30 Z" />
              <path d="M-22 -158 L65 -166 L135 -128 L158 -72 L125 -30 L98 -42 L75 2 L48 -2 L30 -40 L2 -48 Z" />
              <path d="M75 25 L135 35 L165 78 L135 125 L85 120 L62 72 Z" />
              <path d="M-120 35 L-55 40 L-18 92 L-42 155 L-92 165 L-122 105 Z" />
            </g>
          </g>
        </g>
      )}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-rim)`} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={rim} strokeWidth={2.2} opacity={0.75} />
    </g>
  );
};

function cubicPt(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): {x: number; y: number; angleDeg: number} {
  const mt = 1 - t;
  const x = mt ** 3 * p0[0] + 3 * mt ** 2 * t * p1[0] + 3 * mt * t ** 2 * p2[0] + t ** 3 * p3[0];
  const y = mt ** 3 * p0[1] + 3 * mt ** 2 * t * p1[1] + 3 * mt * t ** 2 * p2[1] + t ** 3 * p3[1];
  const dx = 3 * mt ** 2 * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t ** 2 * (p3[0] - p2[0]);
  const dy = 3 * mt ** 2 * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t ** 2 * (p3[1] - p2[1]);
  return {x, y, angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI};
}

export interface FleetArcSwarmProps {
  readonly p0: [number, number];
  readonly p1: [number, number];
  readonly p2: [number, number];
  readonly p3: [number, number];
  readonly count?: number;
  readonly faction?: 'human' | 'enemy';
  readonly startFrame?: number;
  readonly endFrame?: number;
}

export const FleetArcSwarm: React.FC<FleetArcSwarmProps> = ({
  p0,
  p1,
  p2,
  p3,
  count = 14,
  faction = 'human',
  startFrame = 1,
  endFrame = 240,
}) => {
  const {frame} = useFilm();
  const drift = seg(frame, startFrame, endFrame) * 0.22;
  const fill = faction === 'human' ? SCIFI_COLORS.fleetGold : SCIFI_COLORS.magmaCore;
  const stroke = faction === 'human' ? SCIFI_COLORS.fleetRim : '#FF8888';
  const trail = faction === 'human' ? SCIFI_COLORS.ionTrail : '#FF5040';

  return (
    <g>
      <defs>
        <linearGradient id={`sf-fleet-trail-${faction}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={trail} stopOpacity="0" />
          <stop offset="100%" stopColor={trail} stopOpacity="0.9" />
        </linearGradient>
      </defs>
      {Array.from({length: count}, (_, i) => {
        const lane = (i % 3) - 1;
        const t = Math.min(0.97, 0.1 + (i / Math.max(1, count)) * 0.65 + drift);
        const pt = cubicPt(p0, p1, p2, p3, t);
        const ox = pt.x + lane * 18;
        const oy = pt.y + lane * 26;
        return (
          <g key={i} transform={`translate(${ox}, ${oy}) rotate(${pt.angleDeg})`}>
            <line x1={-66} y1={0} x2={-8} y2={0} stroke={`url(#sf-fleet-trail-${faction})`} strokeWidth={2.4} />
            <polygon points="14,0 -10,-7 -5,0 -10,7" fill={fill} stroke={stroke} strokeWidth={0.8} />
          </g>
        );
      })}
    </g>
  );
};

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
  const rot = frame * 0.45;
  const rev = -frame * 0.32;
  return (
    <g>
      <g transform={`translate(${cx}, ${cy}) rotate(${rot})`} stroke={color} fill="none">
        <circle cx={0} cy={0} r={r} strokeWidth={1.6} strokeDasharray="14 10" opacity={0.78} />
        <circle cx={0} cy={0} r={r * 1.18} strokeWidth={1.2} strokeDasharray="4 12" opacity={0.52} />
        {Array.from({length: 12}, (_, i) => {
          const ang = (i * Math.PI) / 6;
          return (
            <line
              key={i}
              x1={Math.cos(ang) * (r - 13)}
              y1={Math.sin(ang) * (r - 13)}
              x2={Math.cos(ang) * (r + 13)}
              y2={Math.sin(ang) * (r + 13)}
              strokeWidth={2}
              opacity={0.85}
            />
          );
        })}
      </g>
      <g transform={`translate(${cx}, ${cy}) rotate(${rev})`} stroke="#FF5B4A" fill="none" opacity={0.58}>
        <ellipse cx={0} cy={0} rx={r * 1.3} ry={r * 0.48} strokeWidth={1.5} strokeDasharray="10 8" />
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
  const pulse = ((frame - startFrame) % 45) / 45;
  const nodes = React.useMemo(() => {
    const rng = mulberry32(hashSeed('tactical-shock', siphonCount));
    return Array.from({length: siphonCount}, (_, i) => ({
      x: 420 + (i / Math.max(1, siphonCount - 1)) * 1020 + (rng() - 0.5) * 60,
      y: 430 + Math.sin(i * 1.3) * 145,
    }));
  }, [siphonCount]);

  return (
    <g>
      <rect x={160} y={290} width={1600} height={600} rx={12} fill="#09101A" stroke="rgba(108,226,255,0.22)" strokeWidth={1.5} />
      <g fill="#1B2430" stroke="#2D3C4E" strokeWidth={1.5}>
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
              opacity={0.78}
            />
            <circle cx={n.x} cy={n.y} r={ringR} fill="none" stroke={SCIFI_COLORS.magmaBright} strokeWidth={2} opacity={ringAlpha} />
            <circle cx={n.x} cy={n.y} r={8} fill="#FFE28A" />
          </g>
        );
      })}
    </g>
  );
};

export interface EngineeringBlueprintProps {
  readonly codeId: string;
  readonly label: string;
  readonly startFrame?: number;
}

export const EngineeringBlueprint: React.FC<EngineeringBlueprintProps> = ({
  codeId,
  label,
  startFrame = 1,
}) => {
  const {frame} = useFilm();
  const settle = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const scanX = 300 + ((frame * 9) % 1320);

  return (
    <g opacity={settle}>
      <rect x={180} y={290} width={1560} height={600} rx={8} fill={SCIFI_COLORS.blueprintBg} stroke="#5FA4E8" strokeWidth={2} />
      <g stroke={SCIFI_COLORS.blueprintGrid} strokeWidth={1} opacity={0.6}>
        {Array.from({length: 16}, (_, i) => (
          <line key={`v${i}`} x1={220 + i * 95} y1={300} x2={220 + i * 95} y2={880} />
        ))}
        {Array.from({length: 7}, (_, i) => (
          <line key={`h${i}`} x1={190} y1={320 + i * 85} x2={1730} y2={320 + i * 85} />
        ))}
      </g>
      <line x1={scanX} y1={300} x2={scanX} y2={880} stroke="#7EE6FF" strokeWidth={2} opacity={0.45} />
      <g stroke={SCIFI_COLORS.blueprintLine} strokeWidth={2.4} fill="none">
        <polygon points="440,590 760,470 1320,470 1510,590 1320,710 760,710" />
        <rect x={820} y={515} width={440} height={150} />
        <ellipse cx={640} cy={590} rx={95} ry={58} />
        <line x1={380} y1={590} x2={1560} y2={590} strokeDasharray="10 8" opacity={0.7} />
      </g>
      <foreignObject x={225} y={322} width={880} height={110}>
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            lineHeight: 1.15,
            userSelect: 'none',
          }}
        >
          <div style={{fontFamily: FONT_MONO, fontSize: 26, fontWeight: 700, color: '#8EE8FF'}}>{codeId}</div>
          <div style={{fontFamily: FONT_SANS, fontSize: 40, fontWeight: 800, color: '#FFFFFF'}}>{label}</div>
        </div>
      </foreignObject>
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
      gravity: 960,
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

export interface OrbitalBeamStrikeProps {
  readonly sourceX: number;
  readonly sourceY: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly strikePose: StrikePose;
}

export const OrbitalBeamStrike: React.FC<OrbitalBeamStrikeProps> = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  strikePose,
}) => {
  const chargeP =
    strikePose.phase === 'idle'
      ? 0
      : strikePose.phase === 'approach'
        ? 0.28
        : strikePose.phase === 'windup'
          ? 0.72
          : strikePose.phase === 'followThrough'
            ? Math.max(strikePose.impactIntensity, strikePose.slashTrail.opacity)
            : 1;
  const beamReach =
    strikePose.phase === 'slash'
      ? Math.max(0.25, Math.min(1, (-strikePose.weaponAngleDeg - 138) / 114))
      : strikePose.phase === 'impact' || strikePose.phase === 'followThrough'
        ? 1
        : 0;
  const bx = sourceX + (targetX - sourceX) * beamReach;
  const by = sourceY + (targetY - sourceY) * beamReach;
  const beamOpacity =
    strikePose.phase === 'followThrough'
      ? strikePose.slashTrail.visible
        ? strikePose.slashTrail.opacity
        : 0
      : beamReach > 0
        ? 0.96
        : 0;
  const coreR = 26 + chargeP * 44 + strikePose.impactIntensity * 26;

  return (
    <g>
      {chargeP > 0 && (
        <g transform={`translate(${sourceX}, ${sourceY})`}>
          <circle cx={0} cy={0} r={coreR * 1.6} fill={SCIFI_COLORS.fleetGold} opacity={0.18 * chargeP} />
          <circle cx={0} cy={0} r={coreR} fill="none" stroke="#FFE28A" strokeWidth={2.5} strokeDasharray="16 10" opacity={0.85 * chargeP} />
          <circle cx={0} cy={0} r={coreR * 0.45} fill="#FFF8DC" opacity={0.85 * chargeP} />
        </g>
      )}
      {beamOpacity > 0 && (
        <g opacity={beamOpacity}>
          <line x1={sourceX} y1={sourceY} x2={bx} y2={by} stroke={SCIFI_COLORS.fleetGold} strokeWidth={42 + strikePose.impactIntensity * 24} strokeLinecap="round" opacity={0.34} />
          <line x1={sourceX} y1={sourceY} x2={bx} y2={by} stroke="#FFF8DC" strokeWidth={14 + strikePose.impactIntensity * 10} strokeLinecap="round" opacity={0.96} />
        </g>
      )}
      {strikePose.impactIntensity > 0.02 && (
        <ImpactBurstVfx
          x={targetX}
          y={targetY}
          intensity={strikePose.impactIntensity}
          sparks={strikePose.sparks}
          shockwaveRadius={strikePose.shockwaveRadius * 1.4}
          shockwaveOpacity={strikePose.shockwaveOpacity}
          color="#FFD86B"
        />
      )}
    </g>
  );
};

export interface PlanetaryShieldBreakProps {
  readonly cx: number;
  readonly cy: number;
  readonly r?: number;
  readonly clashPose: ClashReactionPose;
}

export const PlanetaryShieldBreak: React.FC<PlanetaryShieldBreakProps> = ({
  cx,
  cy,
  r = 252,
  clashPose,
}) => {
  const shards = React.useMemo(
    () =>
      Array.from({length: 8}, (_, i) => {
        const ang = (i / 8) * Math.PI * 2 + 0.25;
        return {ang, dist: 0.72 + (i % 3) * 0.14};
      }),
    []
  );
  const shatterT = clashPose.active ? Math.min(1, Math.abs(clashPose.offsetX) / 140) : 0;

  return (
    <g>
      {!clashPose.active && (
        <g transform={`translate(${cx}, ${cy})`}>
          <circle cx={0} cy={0} r={r} fill="none" stroke="#FF6B4A" strokeWidth={4} strokeDasharray="28 12" opacity={0.62} />
          <path d={`M ${-r * 0.78} ${-r * 0.55} Q ${-r * 1.15} 0 ${-r * 0.78} ${r * 0.55}`} fill="none" stroke="#FF9B6A" strokeWidth={6} opacity={0.78} />
        </g>
      )}
      {clashPose.active &&
        shards.map((sh, i) => {
          const fly = shatterT * (90 + (i % 3) * 45);
          const sx = cx + Math.cos(sh.ang) * (r * sh.dist + fly) + clashPose.offsetX * 0.45;
          const sy = cy + Math.sin(sh.ang) * (r * sh.dist + fly);
          const op = Math.max(0, 0.92 - shatterT * 0.85);
          return (
            <polygon
              key={i}
              points="0,-24 22,-8 14,20 -14,20 -22,-8"
              transform={`translate(${sx.toFixed(1)}, ${sy.toFixed(1)}) rotate(${(i * 45 + shatterT * 140).toFixed(1)}) scale(${(1 - shatterT * 0.35).toFixed(2)})`}
              fill={clashPose.flash > 0.3 ? '#FFF3D0' : '#FF6B4A'}
              stroke="#FFD880"
              strokeWidth={2}
              opacity={op}
            />
          );
        })}
    </g>
  );
};
