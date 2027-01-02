import React from 'react';
import {useFilm} from '../../../core';
import {directAction} from '../../../core/narrative/direction';
import {ImpactBurstVfx, type StrikePose} from '../../../core/narrative';
export function beamAt(frame: number, contact: number) {
  return directAction(frame, contact, 'sci-fi-chronicle', {prep: 19, settle: 15});
}

const TUNABLES = {
  core: 7, surge: 9, sheath: '#FFBA38',
  profile: [0, 0.075, 0.21, 0.52, 0.94, 1, 0.94, 0.52, 0.21, 0.075, 0],
};

export interface OrbitalBeamStrikeProps {
  readonly sourceX: number;
  readonly sourceY: number;
  readonly targetX: number;
  readonly targetY: number;
  readonly strikePose: StrikePose;
  readonly contactFrame?: number;
}

export const OrbitalBeamStrike: React.FC<OrbitalBeamStrikeProps> = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  strikePose,
  contactFrame,
}) => {
  const {frame} = useFilm();
  const id = 'sf-flare-' + React.useId();
  const beam = contactFrame === undefined ? null : beamAt(frame, contactFrame);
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
  const beamReach = beam ? beam.progress :
    strikePose.phase === 'slash'
      ? Math.max(0.25, Math.min(1, (-strikePose.weaponAngleDeg - 138) / 114))
      : strikePose.phase === 'impact' || strikePose.phase === 'followThrough'
        ? 1
        : 0;
  const dx = targetX - sourceX;
  const dy = targetY - sourceY;
  const angle = Math.atan2(dy, dx) * 180 / Math.PI;
  const length = beamReach * Math.hypot(dx, dy);
  const beamOpacity =
    strikePose.phase === 'followThrough'
      ? strikePose.slashTrail.visible
        ? strikePose.slashTrail.opacity
        : 0
      : beamReach > 0
        ? 0.96
        : 0;
  const coreR = 26 + chargeP * 44 + strikePose.impactIntensity * 26 + (beam ? 28 * beam.windup - 12 * beam.recoil : 0);
  if (chargeP <= 0) return null;
  const core = TUNABLES.core + strikePose.impactIntensity * TUNABLES.surge;
  return (
    <g>
      <defs>
        <radialGradient id={id}>
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".14" stopColor="#FFF1B6" stopOpacity=".96" />
          <stop offset=".38" stopColor={TUNABLES.sheath} stopOpacity=".35" />
          <stop offset="1" stopColor="#FF6718" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id + '-sheath'} x1="0" x2="0" y1="0" y2="1">
          {TUNABLES.profile.map((power, i) => (
            <stop key={i} offset={i / (TUNABLES.profile.length - 1)} stopOpacity={power}
              stopColor={power > 0.9 ? '#FFF6B2' : power > 0.3 ? TUNABLES.sheath : '#FF761B'} />
          ))}
        </linearGradient>
      </defs>
      <g transform={`translate(${sourceX} ${sourceY})`} opacity={chargeP}>
        <circle r={coreR * 2.25} fill={`url(#${id})`} />
        <ellipse rx={coreR * 0.31} ry={coreR} fill="none" stroke="#FFDD88" strokeWidth={2} strokeDasharray="17 4" />
        <ellipse rx={coreR * 0.17} ry={coreR * 0.76} fill="none" stroke="#FFFDEC" />
      </g>
      {beamOpacity > 0 && (
        <g opacity={beamOpacity} transform={`translate(${sourceX} ${sourceY}) rotate(${angle})`}>
          {[12, 5.4, 2.7].map((w) => (
            <rect key={w} y={-core * w / 2} width={length} height={core * w}
              fill={`url(#${id}-sheath)`} opacity={2.6 / w} />
          ))}
          <line x2={length} stroke="#FFFFFD" strokeWidth={core * 0.86} strokeLinecap="round" />
          <ellipse cx={length} rx={core * 5} ry={core * 11} fill={`url(#${id})`} />
        </g>
      )}
      {strikePose.impactIntensity > 0 && (
        <g transform={`translate(${targetX} ${targetY})`} opacity={strikePose.impactIntensity} fill={`url(#${id})`}>
          <circle r={core * 9} />
          <ellipse rx={core * 16} ry={core * 0.66} />
          <ellipse rx={core * 0.61} ry={core * 14} />
        </g>
      )}
      {strikePose.sparks.length > 0 && (
        <ImpactBurstVfx
          x={targetX}
          y={targetY}
          intensity={0}
          sparks={strikePose.sparks}
          shockwaveRadius={strikePose.shockwaveRadius * 1.4}
          shockwaveOpacity={strikePose.shockwaveOpacity}
          color="#FFD86B"
        />
      )}
    </g>
  );
};
