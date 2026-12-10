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
            <stop offset="0%" stopColor="#462D29" />
            <stop offset="48%" stopColor="#1E181D" />
            <stop offset="100%" stopColor="#070609" />
          </radialGradient>
          <radialGradient id={`${clipId}-core`} cx="0.46" cy="0.52" r="0.52">
            <stop offset="0%" stopColor="#FF6828" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#0A090D" stopOpacity="0" />
          </radialGradient>
          <clipPath id={clipId}>
            <circle cx={cx} cy={cy} r={r} />
          </clipPath>
        </defs>
        <circle cx={cx} cy={cy} r={r + 18} fill={SCIFI_COLORS.magmaCore} opacity={0.24} />
        <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-grad)`} />
        <g clipPath={`url(#${clipId})`}>
          <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-core)`} />
          <g transform={`translate(${cx}, ${cy}) scale(${r / 285})`}>
            <g fill="#121015" opacity={0.8} stroke="#2B2125" strokeWidth={2}>
              <polygon points="-265,-145 -130,-120 -160,-10 -280,-40" />
              <polygon points="-105,-195 55,-180 10,-65 -120,-100" />
              <polygon points="-235,20 -80,10 -45,145 -210,140" />
              <polygon points="-30,-35 160,-60 185,95 -10,120" />
            </g>
            <g stroke={SCIFI_COLORS.magmaCore} strokeWidth={8} fill="none" opacity={0.72}>
              <path d="M-270 -55 L-180 -30 L-120 -87 L-40 -23 L60 -63 L175 -37" />
              <path d="M-230 70 L-140 37 L-60 100 L50 63 L165 97" />
              <path d="M-140 -200 L-93 -127 L-120 -87 L-65 20 L-25 165" />
            </g>
            <g stroke={SCIFI_COLORS.magmaBright} strokeWidth={2.4} fill="none" opacity={0.96}>
              <path d="M-270 -55 L-180 -30 L-120 -87 L-40 -23 L60 -63 L175 -37" />
              <path d="M-230 70 L-140 37 L-60 100 L50 63 L165 97" />
              <path d="M-140 -200 L-93 -127 L-120 -87 L-65 20 L-25 165" />
            </g>
          </g>
        </g>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#E04234" strokeWidth={2.6} opacity={0.8} />
      </g>
    );
  }

  const isSun = kind === 'dyson-sun';
  const isMars = kind === 'mars';
  const base0 = isSun ? '#FFF3B8' : isMars ? '#D67844' : '#3579B5';
  const base1 = isSun ? '#F47A1E' : isMars ? '#6E3220' : '#102B4D';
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
          <stop offset="80%" stopColor={rim} stopOpacity="0" />
          <stop offset="95%" stopColor={rim} stopOpacity="0.68" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.94" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>

      <g transform={`translate(${cx}, ${cy}) rotate(-18)`}>
        <ellipse cx={0} cy={0} rx={r * 1.48} ry={r * 0.42} fill="none" stroke={rim} strokeWidth={1.8} opacity={0.58} />
        <ellipse
          cx={0}
          cy={0}
          rx={r * 1.74}
          ry={r * 0.54}
          fill="none"
          stroke={rim}
          strokeWidth={1.2}
          strokeDasharray="8 8"
          opacity={0.42}
        />
      </g>

      <circle cx={cx} cy={cy} r={r + 16} fill={rim} opacity={0.26} />
      <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-grad)`} />
      {!isSun && (
        <g clipPath={`url(#${clipId})`}>
          <g transform={`translate(${cx + (rot % (r * 0.5))}, ${cy}) scale(${r / 216})`}>
            <g stroke={rim} strokeWidth={0.9} opacity={0.22} fill="none">
              <ellipse cx={0} cy={0} rx={216} ry={60} />
              <ellipse cx={0} cy={0} rx={216} ry={130} />
              <ellipse cx={0} cy={0} rx={90} ry={216} />
            </g>
            <g
              fill={isMars ? '#4E7D58' : '#285F91'}
              stroke={isMars ? '#7BB686' : SCIFI_COLORS.earthCoast}
              strokeWidth={1.3}
              opacity={0.92}
            >
              <path d="M-180 -135 L-130 -150 L-75 -138 L-45 -102 L-65 -78 L-42 -52 L-78 -22 L-110 -32 L-135 -5 L-170 -30 Z" />
              <path d="M-22 -158 L65 -166 L135 -128 L158 -72 L125 -30 L98 -42 L75 2 L48 -2 L30 -40 L2 -48 Z" />
              <path d="M75 25 L135 35 L165 78 L135 125 L85 120 L62 72 Z" />
              <path d="M-120 35 L-55 40 L-18 92 L-42 155 L-92 165 L-122 105 Z" />
            </g>
            {!isMars && (
              <g fill="#FFE28A" opacity={0.78}>
                <circle cx={-105} cy={-86} r={2.2} />
                <circle cx={-88} cy={-64} r={1.8} />
                <circle cx={82} cy={-95} r={2.2} />
                <circle cx={108} cy={-74} r={1.8} />
                <circle cx={112} cy={66} r={2} />
                <circle cx={-66} cy={88} r={2} />
              </g>
            )}
          </g>
        </g>
      )}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${clipId}-rim)`} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={rim} strokeWidth={2.4} opacity={0.82} />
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
          <stop offset="100%" stopColor={trail} stopOpacity="0.92" />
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
            <line x1={-68} y1={-1.5} x2={-8} y2={-1.5} stroke={`url(#sf-fleet-trail-${faction})`} strokeWidth={2} />
            <line x1={-54} y1={1.5} x2={-8} y2={1.5} stroke={`url(#sf-fleet-trail-${faction})`} strokeWidth={1.6} opacity={0.75} />
            <polygon points="15,0 -11,-8 -5,0 -11,8" fill={fill} stroke={stroke} strokeWidth={0.9} />
            <circle cx={-6} cy={0} r={2} fill="#FFFFFF" opacity={0.9} />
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

export interface EngineeringBlueprintProps {
  readonly codeId: string;
  readonly label: string;
  readonly startFrame?: number;
}

const MIRROR_ANGLES = [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150, 180] as const;

export const EngineeringBlueprint: React.FC<EngineeringBlueprintProps> = ({
  codeId,
  label,
  startFrame = 1,
}) => {
  const {frame, width, height} = useFilm();
  const portrait = height > width;
  const headerY = portrait ? 208 : 294;
  const settle = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const scanX = 200 + ((frame * 10) % 1520);
  const coreX = 720;
  const coreY = 628;
  const arraySpin = (frame - startFrame) * 0.18;

  return (
    <g opacity={settle}>
      <defs>
        <linearGradient id="sf-bp-bg-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#081A33" />
          <stop offset="55%" stopColor="#0C2446" />
          <stop offset="100%" stopColor="#07162B" />
        </linearGradient>
        <radialGradient id="sf-bp-solar-core" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FFF8D8" stopOpacity="1" />
          <stop offset="38%" stopColor="#FFD26A" stopOpacity="0.82" />
          <stop offset="72%" stopColor="#F47A1E" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#F47A1E" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sf-bp-scan-trail" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#6CE2FF" stopOpacity="0" />
          <stop offset="85%" stopColor="#6CE2FF" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#B8F4FF" stopOpacity="0.82" />
        </linearGradient>
        <pattern id="sf-bp-scanlines" width="8" height="6" patternUnits="userSpaceOnUse">
          <line x1={0} y1={0} x2={8} y2={0} stroke="#7EE6FF" strokeWidth={1} opacity={0.08} />
        </pattern>
      </defs>

      {/* Outer recessed holographic engineering frame */}
      <rect x={156} y={268} width={1608} height={630} rx={12} fill="#050F1F" stroke="#3670AD" strokeWidth={2.5} />
      <rect x={170} y={282} width={1580} height={602} rx={8} fill="url(#sf-bp-bg-grad)" stroke="#62B6F0" strokeWidth={1.8} />

      {/* Minor + major CAD grid */}
      <g stroke={SCIFI_COLORS.blueprintGrid} opacity={0.55}>
        {Array.from({length: 32}, (_, i) => (
          <line key={`mv-${i}`} x1={190 + i * 49} y1={290} x2={190 + i * 49} y2={876} strokeWidth={i % 4 === 0 ? 1.3 : 0.6} />
        ))}
        {Array.from({length: 13}, (_, i) => (
          <line key={`mh-${i}`} x1={178} y1={308 + i * 45} x2={1742} y2={308 + i * 45} strokeWidth={i % 3 === 0 ? 1.3 : 0.6} />
        ))}
      </g>
      <rect x={170} y={282} width={1580} height={602} rx={8} fill="url(#sf-bp-scanlines)" />

      {/* Corner mounting bolts & chamfered HUD corner brackets */}
      <g stroke="#7EE6FF" strokeWidth={2.5} fill="none">
        <polyline points="178,318 178,290 206,290" />
        <polyline points="1714,290 1742,290 1742,318" />
        <polyline points="178,848 178,876 206,876" />
        <polyline points="1714,876 1742,876 1742,848" />
      </g>
      {[
        [188, 300],
        [1732, 300],
        [188, 866],
        [1732, 866],
      ].map(([bx, by], i) => (
        <circle key={i} cx={bx} cy={by} r={4} fill="#508CC4" stroke="#A6E4FF" strokeWidth={1.2} />
      ))}

      {/* Vertical divider separating Main Cutaway Schematic (left) & Orbital Shell Pod (right) */}
      <line x1={1152} y1={302} x2={1152} y2={866} stroke="#3672AC" strokeWidth={1.6} strokeDasharray="8 6" opacity={0.75} />

      {/* Crisp laser scanner beam */}
      <rect x={Math.max(172, scanX - 88)} y={284} width={Math.min(88, scanX - 172)} height={598} fill="url(#sf-bp-scan-trail)" />
      <line x1={scanX} y1={284} x2={scanX} y2={882} stroke="#B8F4FF" strokeWidth={2} opacity={0.75} />

      {/* LEFT BAY: Dyson Solar-Collector Array Engineering Cutaway */}
      <g>
        {/* Polar coordinate rings & radial structural sightlines */}
        <g stroke="#4E94D4" fill="none" opacity={0.42}>
          <circle cx={coreX} cy={coreY} r={84} strokeWidth={1.2} strokeDasharray="6 6" />
          <circle cx={coreX} cy={coreY} r={146} strokeWidth={1.4} />
          <circle cx={coreX} cy={coreY} r={206} strokeWidth={1.2} strokeDasharray="10 6" />
          <circle cx={coreX} cy={coreY} r={242} strokeWidth={1.5} opacity={0.65} />
          <line x1={230} y1={coreY} x2={1115} y2={coreY} strokeDasharray="12 8" strokeWidth={1.4} />
          <line x1={coreX} y1={345} x2={coreX} y2={845} strokeDasharray="12 8" strokeWidth={1.4} />
        </g>

        {/* Left & Right Cryo-Radiator Truss Wings */}
        {[-1, 1].map((dir) => {
          const xStart = coreX + dir * 212;
          const xEnd = coreX + dir * 425;
          const midX = (xStart + xEnd) / 2;
          return (
            <g key={dir}>
              <polygon
                points={`${xStart},${coreY - 46} ${xEnd},${coreY - 76} ${xEnd},${coreY + 76} ${xStart},${coreY + 46}`}
                fill="rgba(20, 62, 112, 0.45)"
                stroke="#6CCBFF"
                strokeWidth={2}
              />
              <line x1={xStart} y1={coreY - 46} x2={midX} y2={coreY + 61} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={midX} y1={coreY - 61} x2={xEnd} y2={coreY + 76} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={xStart} y1={coreY + 46} x2={midX} y2={coreY - 61} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={midX} y1={coreY + 61} x2={xEnd} y2={coreY - 76} stroke="#4C9AD8" strokeWidth={1.5} />
              <line x1={xStart} y1={coreY - 18} x2={xEnd} y2={coreY - 28} stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.2} opacity={0.85} />
              <line x1={xStart} y1={coreY + 18} x2={xEnd} y2={coreY + 28} stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.2} opacity={0.85} />
              {[0.25, 0.5, 0.75].map((t, k) => {
                const px = xStart + (xEnd - xStart) * t;
                const halfH = 46 + t * 30;
                return <line key={k} x1={px} y1={coreY - halfH} x2={px} y2={coreY + halfH} stroke="#7EE6FF" strokeWidth={1.4} opacity={0.65} />;
              })}
            </g>
          );
        })}

        {/* Concentric Segmented Hexagonal Mirror Collector Array */}
        <g transform={`translate(${coreX}, ${coreY}) rotate(${arraySpin})`}>
          {MIRROR_ANGLES.map((deg, idx) => {
            const inner = idx % 2 === 0;
            return (
              <g key={deg} transform={`rotate(${deg})`}>
                {/* Collector beam from mirror facet toward central focus */}
                <line x1={0} y1={-46} x2={0} y2={-186} stroke="#FFE28A" strokeWidth={1.5} opacity={0.44} />
                {/* Structural truss spoke */}
                <line x1={-14} y1={-112} x2={0} y2={-196} stroke="#5FB8F5" strokeWidth={1.5} opacity={0.75} />
                <line x1={14} y1={-112} x2={0} y2={-196} stroke="#5FB8F5" strokeWidth={1.5} opacity={0.75} />
                {/* Outer faceted mirror tile */}
                <polygon
                  points="-34,-154 34,-154 44,-198 -44,-198"
                  fill={inner ? 'rgba(110, 220, 255, 0.22)' : 'rgba(232, 190, 94, 0.20)'}
                  stroke="#9BEBFF"
                  strokeWidth={2}
                />
                <polygon
                  points="-24,-162 24,-162 30,-190 -30,-190"
                  fill="none"
                  stroke={SCIFI_COLORS.fleetGold}
                  strokeWidth={1.3}
                  opacity={0.85}
                />
                {/* Inner harmonic collector petal */}
                <polygon
                  points="-20,-94 20,-94 26,-126 -26,-126"
                  fill="rgba(126, 230, 255, 0.16)"
                  stroke="#6CE2FF"
                  strokeWidth={1.6}
                />
              </g>
            );
          })}
          <circle cx={0} cy={0} r={146} fill="none" stroke="#9BEBFF" strokeWidth={2.2} strokeDasharray="20 8" opacity={0.82} />
          <circle cx={0} cy={0} r={206} fill="none" stroke={SCIFI_COLORS.fleetGold} strokeWidth={1.8} strokeDasharray="12 10" opacity={0.75} />
        </g>

        {/* Central glowing solar collector focal core */}
        <circle cx={coreX} cy={coreY} r={86} fill="url(#sf-bp-solar-core)" />
        <circle cx={coreX} cy={coreY} r={34} fill="#FFF5CA" stroke={SCIFI_COLORS.fleetGold} strokeWidth={2.5} />
        <circle cx={coreX} cy={coreY} r={54} fill="none" stroke="#FFE28A" strokeWidth={1.8} strokeDasharray="8 6" />

        {/* Dimension leader brackets */}
        <g stroke="#7EE6FF" strokeWidth={1.4} fill="none" opacity={0.8}>
          <polyline points="240,814 240,828 1110,828 1110,814" />
          <polyline points="920,454 950,418 1040,418" />
        </g>

        {/* Technical Spec Callout Tags via foreignObject (ZERO SVG <text>) */}
        <foreignObject x={210} y={744} width={285} height={60}>
          <div style={{fontFamily: FONT_MONO, fontSize: 18, color: '#A6ECFF', lineHeight: 1.25, userSelect: 'none'}}>
            <div style={{color: '#E8BE5E', fontWeight: 700}}>COLLECTOR · 1.24 AU</div>
            <div>THERMAL GAIN ×420</div>
          </div>
        </foreignObject>
        <foreignObject x={820} y={356} width={305} height={60}>
          <div style={{fontFamily: FONT_MONO, fontSize: 18, color: '#A6ECFF', lineHeight: 1.25, textAlign: 'right', userSelect: 'none'}}>
            <div style={{color: '#E8BE5E', fontWeight: 700}}>FLUX 3.84×10²⁶ W</div>
            <div>PHASE LOCK · 99.4%</div>
          </div>
        </foreignObject>
        <foreignObject x={455} y={834} width={460} height={36}>
          <div style={{fontFamily: FONT_MONO, fontSize: 17, color: '#8EE8FF', textAlign: 'center', letterSpacing: '0.06em', whiteSpace: 'nowrap', userSelect: 'none'}}>
            SPAN 2.48 AU · TRUSS LATTICE MK-IV
          </div>
        </foreignObject>
      </g>

      {/* RIGHT BAY: Holographic Orbital Well Frame */}
      <g>
        <circle cx={1435} cy={596} r={222} fill="rgba(6, 18, 38, 0.72)" stroke="#4892D0" strokeWidth={2} />
        <circle cx={1435} cy={596} r={206} fill="none" stroke="#6CE2FF" strokeWidth={1.2} strokeDasharray="4 8" opacity={0.55} />
        {Array.from({length: 16}, (_, i) => {
          const ang = (i * Math.PI) / 8;
          return (
            <line
              key={i}
              x1={1435 + Math.cos(ang) * 208}
              y1={596 + Math.sin(ang) * 208}
              x2={1435 + Math.cos(ang) * 220}
              y2={596 + Math.sin(ang) * 220}
              stroke="#7EE6FF"
              strokeWidth={i % 4 === 0 ? 2.4 : 1.2}
              opacity={0.75}
            />
          );
        })}
      </g>

      {/* Header bar metadata (preserves codeId + optional label without overlapping portrait HTML title) */}
      <foreignObject x={210} y={headerY} width={910} height={54}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            userSelect: 'none',
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
            <span style={{fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700, color: '#8EE8FF', letterSpacing: '0.08em'}}>
              {codeId}
            </span>
            {label ? (
              <span style={{fontFamily: FONT_SANS, fontSize: 28, fontWeight: 800, color: '#FFFFFF'}}>{label}</span>
            ) : null}
          </div>
          <span style={{fontFamily: FONT_MONO, fontSize: 17, color: '#E8BE5E', letterSpacing: '0.08em'}}>
            SEC-04 // HELIO-SCHEMATIC
          </span>
        </div>
      </foreignObject>
      <foreignObject x={1185} y={headerY} width={530} height={54}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            fontFamily: FONT_MONO,
            fontSize: 18,
            color: '#8EE8FF',
            userSelect: 'none',
          }}
        >
          <span>ORBITAL SHELL PROJECTION</span>
          <span style={{color: '#E8BE5E'}}>LIVE TELEMETRY</span>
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
