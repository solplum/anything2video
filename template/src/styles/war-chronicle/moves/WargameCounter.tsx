import React from 'react';
import {clamp01, easeOutCubic, FONT_SERIF, seg, smooth, SPRING, springTo, useFilm} from '../../../core';
import {actionAt} from '../../../core/narrative/action';
import type {ChroniclePoint} from '../geo';
import {CHRONICLE_COLORS as C} from '../palette';
import {measureRoute, routeAt} from '../paths';
import {TUNABLES} from '../tunables';
import type {ChronicleFaction, ChronicleFrameSpan} from './movement';
import {multiLegProgress} from './movement';

const T = TUNABLES.counter;

export type ChronicleUnitType = 'infantry' | 'cavalry' | 'artillery' | 'fleet' | 'hq';
export type ChronicleUnitStatus = 'advance' | 'hold' | 'clash' | 'rout';
export type WargameCounterProps = ChronicleFrameSpan & {
  waypoints: readonly ChroniclePoint[];
  unitType: ChronicleUnitType;
  faction?: ChronicleFaction;
  strength?: number;
  status?: ChronicleUnitStatus;
  actionFrame?: number;
  size?: number;
  label?: string;
  labelSide?: 'top' | 'bottom';
};

const insignia: Record<ChronicleUnitType, string> = {
  infantry: 'M-22-13 22 13M22-13-22 13',
  cavalry: 'M-22 13 22-13',
  artillery: 'M5.8 0A5.8 5.8 0 1 1-5.8 0 5.8 5.8 0 1 1 5.8 0Z',
  fleet: 'M0-9V9M-6-3H6M-12 2Q-11 10 0 10 11 10 12 2M-16 5-12 1-7 4M7 4 12 1 16 5',
  hq: 'M-11 10V-10h21l-5 5 5 5h-21',
};

function ClashBurst({age, angle, id}: {id: string; age: number; angle: number}) {
  const p = clamp01(age / T.clashFrames);
  return <g transform={`rotate(${angle}) translate(38 0)`} opacity={1 - p}>
    {Array.from({length: 6}, (_, i) => <circle key={i} fill={`url(#dust-${id})`}
      cx={Math.cos(i * 2.4) * p * 29} cy={Math.sin(i * 2.4) * p * 34} r={9 + p * (24 + i)} />)}
    <circle r={8 + p * 34} fill="none" stroke={C.bronze} strokeWidth={1.8} />
    {Array.from({length: 9}, (_, i) => <path key={i} d={`M${9 + p * 28} 0h${14 - p * 8}`}
      transform={`rotate(${i * 40 + 9})`} stroke={i % 2 ? C.crimson : C.paper} strokeWidth={2.3} />)}
  </g>;
}

function RoutFragments({age, angle, color}: {age: number; angle: number; color: string}) {
  const p = clamp01(age / T.routFrames);
  return <g transform={`rotate(${angle})`} opacity={(1 - p) ** 1.8 * clamp01(age / 3)}>
    {Array.from({length: 9}, (_, i) => {
      const direction = (i - 4) * 21;
      const distance = 11 + (40 + (i % 3) * 23) * easeOutCubic(p);
      return <path key={i} d={i % 2 ? 'M-4-3 6-1 1 5Z' : 'M-5-3h10v6h-10Z'}
        transform={`rotate(${direction}) translate(${-distance} 0) rotate(${i * 29 + p * 100})`}
        fill={i % 3 ? color : C.bronze} stroke={C.paper} strokeWidth={1} />;
    })}
  </g>;
}

/** Reserve the last part of the plotted route for the charge. No geographic overshoot. */
export function chargeAt(frame: number, from: number, contact: number) {
  const span = contact - from;
  if (span < 2) return frame < contact ? 0 : 1;
  const drive = Math.min(10, Math.max(2, Math.round(span * .36)));
  const intent = actionAt(frame, contact, 'strike', {drive, prep: Math.min(8, span - drive)});
  const march = smooth(seg(frame, from, contact - drive + 1));
  return .57 * march + .43 * intent.progress;
}

export const WargameCounter: React.FC<WargameCounterProps> = ({
  waypoints, unitType, faction = 'crimson', strength = 4, status = 'advance',
  startFrame, endFrame, actionFrame = endFrame, size = 82, label, labelSide = 'bottom',
}) => {
  const {frame} = useFilm();
  const id = React.useId().replace(/:/g, '');
  const route = React.useMemo(() => measureRoute(waypoints), [waypoints]);
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(strength)) {
    throw new Error('WargameCounter requires a positive size and finite strength');
  }
  if (frame < startFrame) return null;
  const age = frame - actionFrame;
  const clashing = status === 'clash' && age >= 0 && age < T.clashFrames;
  const routing = status === 'rout' && age >= 0;
  if (routing && age >= T.routFrames) return null;
  const travelFrame = routing ? actionFrame : frame;
  const headOn = status === 'clash' && actionFrame === endFrame;
  const travelT = headOn ? chargeAt(frame, startFrame, endFrame)
    : multiLegProgress(route, seg(travelFrame, startFrame, endFrame));
  const {point, angle, dx, dy} = routeAt(route, route.length * travelT);
  const enterPop = springTo(frame, startFrame, 0.72, 1.0, SPRING.snappy);
  const scale = (size / 82) * enterPop;
  const shock = actionAt(frame, actionFrame, 'gravity', {settle: 16});
  const recoil = clashing ? -(34 * shock.recoil + 12 * shock.impulse * seg(age, 0, 3)) : 0;
  const dust = headOn ? seg(age, -10, 0) * (1 - seg(age, 0, 9)) : 0;
  const pips = Math.max(0, Math.min(6, Math.round(strength)));
  const color = C[faction];
  const routTilt = routing ? clamp01(age / 10) * 14 : 0;
  return <g aria-hidden="true" transform={`translate(${point.x} ${point.y}) scale(${scale})`}>
    <defs>
      <linearGradient id={`face-${id}`} x2="32%" y2="100%">
        <stop stopColor="#fffae2" /><stop offset=".68" stopColor={C.paper} /><stop offset="1" stopColor={C.upland} />
      </linearGradient>
      <radialGradient id={`dust-${id}`}>
        <stop stopColor={C.paper} /><stop offset=".6" stopColor={C.mountain} stopOpacity=".47" />
        <stop offset="1" stopColor={C.ridgeInk} stopOpacity="0" />
      </radialGradient>
    </defs>
    {status === 'hold' && <path d="M-46-14v-16h17m58 0h17v16m0 31v16H29m-58 0h-17V17"
      fill="none" stroke={C.olive} strokeWidth={2.1} />}
    {dust > 0 && <g transform={`rotate(${angle})`} opacity={dust * .76}>
      {[-1, 0, 1].map((i) => <path key={i} d={`M-42 ${i * 15}h${-(i === 0 ? 102 : 62) * dust}`}
        stroke={color} strokeWidth={i === 0 ? 3.5 : 1.8} strokeDasharray="22 5 5 3" />)}
    </g>}
    {clashing && <ClashBurst age={age} angle={angle} id={id} />}
    {routing && <RoutFragments age={age} angle={angle} color={color} />}
    <g transform={`translate(${dx * recoil} ${dy * recoil}) rotate(${routTilt})`}
      opacity={routing ? 1 - clamp01(age / 10) : clamp01((frame - startFrame + 1) / 3)}>
      <rect x={-41 + T.shadowOffset[0]} y={-25 + T.shadowOffset[1]} width="83" height="51" rx="3"
        fill={C.ink} opacity={T.shadowOpacity} />
      <rect x="-41" y={-25 + T.bevelDepth} width="82" height="50" rx="3" fill={C.mountain} stroke={C.ink} />
      <rect x="-41" y="-25" width="82" height="50" rx="3" fill={`url(#face-${id})`} stroke={C.ink} strokeWidth={T.rimWidth} />
      <rect x="-38" y="-22" width="76" height="44" rx="1" fill="none" stroke={C.mountain} strokeWidth=".7" />
      <rect x="-37" y="-21" width="74" height="9" fill={color} />
      <path d={faction === 'indigo' ? 'M-37-16.5H37' : 'M-37-20H37'} stroke={C.paper} strokeOpacity=".63"
        strokeDasharray={faction === 'indigo' ? '4 2' : undefined} />
      <rect x="-22" y="-10" width="44" height="26" fill="none" stroke={color} strokeWidth="1.8" />
      <path d={insignia[unitType]} transform="translate(0 3)" fill={unitType === 'artillery' ? color : 'none'}
        stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <rect x="-24" y="17" width="48" height="7" fill={C.paper} />
      {Array.from({length: 6}, (_, i) => <circle key={i} cx={i * 7 - 17.5} cy={20.5} r={2.2}
        stroke={C.ridgeInk} strokeWidth={0.8} fill={i < pips ? color : C.lowland} />)}
      {label && (() => {
        const charUnits = [...label].reduce((s, ch) => s + (ch.charCodeAt(0) > 255 ? 1.05 : 0.6), 0);
        const fontSize = 26;
        const pillW = Math.max(96, Math.round(charUnits * fontSize + 28));
        const pillH = 38;
        const yTop = labelSide === 'top' ? -68 : 32;
        return (
          <foreignObject x={-pillW / 2} y={yTop} width={pillW} height={pillH} style={{overflow: 'visible'}}>
            <div
              style={{
                width: pillW,
                height: pillH,
                boxSizing: 'border-box',
                borderRadius: 5,
                backgroundColor: 'rgba(251, 240, 212, 0.94)',
                border: `2.4px solid ${color}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: FONT_SERIF,
                fontWeight: 700,
                fontSize,
                lineHeight: 1,
                color: C.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {label}
            </div>
          </foreignObject>
        );
      })()}
    </g>
  </g>;
};
