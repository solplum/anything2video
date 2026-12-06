import React from 'react';
import {clamp01} from '../time';
import type {ChainState, SparkParticle} from './combat';
import type {FootContactEvent} from './kinetics';

export interface SlashArcVfxProps {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly startDeg: number;
  readonly endDeg: number;
  readonly width?: number;
  readonly opacity?: number;
  readonly color?: string;
  readonly coreColor?: string;
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r];
}

export const SlashArcVfx: React.FC<SlashArcVfxProps> = ({
  cx,
  cy,
  radius,
  startDeg,
  endDeg,
  width = 28,
  opacity = 0.9,
  color = '#F8C46C',
  coreColor = '#FFFDF5',
}) => {
  if (opacity <= 0.01 || Math.abs(endDeg - startDeg) < 2) return null;
  const steps = 12;
  const outerPts: string[] = [];
  const innerPts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const deg = startDeg + (endDeg - startDeg) * t;
    const taper = Math.pow(t, 0.72) * Math.sin(Math.min(1, t * 1.15) * (Math.PI / 2));
    const halfW = width * 0.5 * taper;
    const [ox, oy] = polar(cx, cy, radius + halfW, deg);
    const [ix, iy] = polar(cx, cy, Math.max(8, radius - halfW * 0.75), deg);
    outerPts.push(`${i === 0 ? 'M' : 'L'} ${ox.toFixed(1)} ${oy.toFixed(1)}`);
    innerPts.unshift(`L ${ix.toFixed(1)} ${iy.toFixed(1)}`);
  }
  const crescentD = `${outerPts.join(' ')} ${innerPts.join(' ')} Z`;

  const [sx, sy] = polar(cx, cy, radius, startDeg);
  const [ex, ey] = polar(cx, cy, radius, endDeg);
  const sweep = endDeg >= startDeg ? 1 : 0;
  const largeArc = Math.abs(endDeg - startDeg) > 180 ? 1 : 0;
  const coreArcD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 ${largeArc} ${sweep} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

  return (
    <g opacity={clamp01(opacity)}>
      <path d={crescentD} fill={color} opacity={0.42} />
      <path d={crescentD} fill={color} opacity={0.85} />
      <path d={coreArcD} fill="none" stroke={coreColor} strokeWidth={Math.max(3, width * 0.24)} strokeLinecap="round" />
    </g>
  );
};

export interface ImpactBurstVfxProps {
  readonly x: number;
  readonly y: number;
  readonly intensity: number;
  readonly sparks: readonly SparkParticle[];
  readonly shockwaveRadius?: number;
  readonly shockwaveOpacity?: number;
  readonly color?: string;
}

export const ImpactBurstVfx: React.FC<ImpactBurstVfxProps> = ({
  x,
  y,
  intensity,
  sparks,
  shockwaveRadius = 0,
  shockwaveOpacity = 0,
  color = '#FFD87D',
}) => {
  if (intensity <= 0.01 && sparks.length === 0 && shockwaveOpacity <= 0.01) return null;
  const starR = 26 + intensity * 68;
  const innerR = 7 + intensity * 14;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
      {shockwaveOpacity > 0.01 && (
        <>
          <circle
            cx={0}
            cy={0}
            r={shockwaveRadius}
            fill="none"
            stroke={color}
            strokeWidth={4.5}
            opacity={shockwaveOpacity}
          />
          <circle
            cx={0}
            cy={0}
            r={shockwaveRadius * 0.72}
            fill="none"
            stroke="#FFFDF4"
            strokeWidth={2.5}
            opacity={shockwaveOpacity * 0.85}
          />
        </>
      )}
      {intensity > 0.05 && (
        <g opacity={intensity}>
          <polygon
            points={`0,${-starR} ${innerR},${-innerR} ${starR},0 ${innerR},${innerR} 0,${starR} ${-innerR},${innerR} ${-starR},0 ${-innerR},${-innerR}`}
            fill="#FFFDF2"
          />
          <circle cx={0} cy={0} r={16 + intensity * 22} fill={color} opacity={0.72} />
        </g>
      )}
      {sparks.map((s, idx) => {
        const rad = (s.angleDeg * Math.PI) / 180;
        const x2 = s.dx + Math.cos(rad) * s.len;
        const y2 = s.dy + Math.sin(rad) * s.len;
        return (
          <line
            key={idx}
            x1={s.dx}
            y1={s.dy}
            x2={x2}
            y2={y2}
            stroke={s.hot ? '#FFFDF5' : color}
            strokeWidth={s.hot ? 4.2 : 2.8}
            strokeLinecap="round"
            opacity={s.opacity}
          />
        );
      })}
    </g>
  );
};

export interface FootstepGroundVfxProps {
  readonly contacts: readonly FootContactEvent[];
  readonly y: number;
  readonly kind: 'dust' | 'splash';
  readonly color?: string;
}

export const FootstepGroundVfx: React.FC<FootstepGroundVfxProps> = ({
  contacts,
  y,
  kind,
  color,
}) => {
  if (contacts.length === 0) return null;
  const fill = color ?? (kind === 'splash' ? '#AED8FA' : '#D9B890');
  return (
    <g>
      {contacts.map((c) => {
        const u = clamp01(c.ageFrames / 22);
        const fade = Math.pow(1 - u, 1.4);
        if (fade <= 0.02) return null;
        if (kind === 'splash') {
          const rx = 20 + u * 68;
          const ry = 7 + u * 20;
          return (
            <g key={c.stepIndex} transform={`translate(${c.contactX.toFixed(1)}, ${y.toFixed(1)})`} opacity={fade}>
              <ellipse cx={0} cy={0} rx={rx} ry={ry} fill="none" stroke={fill} strokeWidth={4 * (1 - u * 0.45)} />
              <ellipse
                cx={0}
                cy={0}
                rx={rx * 0.58}
                ry={ry * 0.58}
                fill="none"
                stroke="#F2FAFF"
                strokeWidth={2.8}
                opacity={0.88}
              />
              {[-1, -0.55, -0.15, 0.25, 0.65, 1].map((dir, j) => {
                const arcY = -u * (48 + (j % 3) * 14) + u * u * 38;
                const arcX = dir * (14 + u * 44);
                return <circle key={j} cx={arcX} cy={arcY} r={4.6 * (1 - u * 0.5)} fill="#F4FBFF" opacity={0.95} />;
              })}
            </g>
          );
        }
        return (
          <g key={c.stepIndex} transform={`translate(${c.contactX.toFixed(1)}, ${y.toFixed(1)})`} opacity={fade * 0.72}>
            {[-1, 0.35, 1.1].map((dir, j) => (
              <circle
                key={j}
                cx={dir * (8 + u * 28)}
                cy={-4 - u * (16 + j * 5)}
                r={7 + u * 14}
                fill={fill}
                opacity={0.58 - j * 0.12}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
};

export interface SeverableChainPropProps {
  readonly chain: ChainState;
  readonly strokeColor?: string;
  readonly rimColor?: string;
  readonly linkRadius?: number;
}

export const SeverableChainProp: React.FC<SeverableChainPropProps> = ({
  chain,
  strokeColor = '#161F2D',
  rimColor = '#A8C8EA',
  linkRadius = 15,
}) => {
  return (
    <g>
      {chain.links.map((lk) => {
        if (lk.side === 'shard') {
          return (
            <g key={lk.index} transform={`translate(${lk.x.toFixed(1)}, ${lk.y.toFixed(1)}) rotate(${lk.angleDeg.toFixed(1)})`} opacity={lk.opacity}>
              <rect x={-7} y={-3} width={14} height={6} rx={2} fill="#FFD578" stroke={strokeColor} strokeWidth={1.5} />
            </g>
          );
        }
        return (
          <g key={lk.index} transform={`translate(${lk.x.toFixed(1)}, ${lk.y.toFixed(1)}) rotate(${lk.angleDeg.toFixed(1)})`} opacity={lk.opacity}>
            <rect
              x={-linkRadius}
              y={-linkRadius * 0.44}
              width={linkRadius * 2}
              height={linkRadius * 0.88}
              rx={linkRadius * 0.4}
              fill="none"
              stroke={strokeColor}
              strokeWidth={7}
            />
            <rect
              x={-linkRadius}
              y={-linkRadius * 0.44}
              width={linkRadius * 2}
              height={linkRadius * 0.88}
              rx={linkRadius * 0.4}
              fill="none"
              stroke={rimColor}
              strokeWidth={2.2}
              opacity={0.82}
            />
          </g>
        );
      })}
      {chain.severed && chain.cutAgeFrames <= 10 && (
        <circle
          cx={chain.cutX}
          cy={chain.cutY}
          r={10 + chain.cutAgeFrames * 3.5}
          fill="#FFE49E"
          opacity={clamp01(1 - chain.cutAgeFrames / 10) * 0.78}
        />
      )}
    </g>
  );
};
