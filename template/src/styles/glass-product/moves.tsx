import React from 'react';
import {easeInOutCubic, easeOutCubic, FONT_SANS, seg, useFilm, type ManifestBuilder} from '../../core';
import {GLASS_COLORS as C} from './palette';
import type {CodeStreamLine} from './typography';

export type GlassPoint = {x: number; y: number};
export type GlassBounds = GlassPoint & {width: number; height: number};
export type CursorTarget = GlassPoint & {frame: number; click?: boolean};

export function emitGlassMoveEvents(
  manifest: ManifestBuilder,
  {windows = [], cursor = []}: {
    windows?: readonly {frame: number; type: 'ui_whoosh' | 'glass_tap'; pan?: number}[];
    cursor?: readonly CursorTarget[];
  },
): void {
  for (const cue of windows) manifest.event({...cue, gain: cue.type === 'glass_tap' ? 0.46 : 0.56});
  for (const target of cursor) {
    if (target.click) manifest.event({frame: target.frame, type: 'cursor_click', gain: 0.54});
  }
}

export const FloatingGlassWindow: React.FC<GlassBounds & {
  title?: string;
  startFrame?: number;
  endFrame?: number;
  depth?: number;
  children?: React.ReactNode;
}> = ({x, y, width, height, title, startFrame = 1, endFrame = startFrame, depth = 0, children}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  const depthScale = 1 / Math.max(0.6, 1 - depth / 2400);
  const scale = depthScale * (0.94 + 0.06 * p);
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height, boxSizing: 'border-box',
      transform: p < 1 || depth !== 0 ? `translateY(${((1 - p) * 42).toFixed(2)}px) scale(${scale.toFixed(4)})` : undefined,
      opacity: p, display: 'flex', flexDirection: 'column', overflow: 'hidden',
      borderRadius: 25, border: `1px solid ${C.edge}`, borderTopColor: C.specular,
      background: 'linear-gradient(155deg, rgba(196, 224, 255, 0.14) 0%, rgba(16, 24, 42, 0.84) 38%, rgba(10, 16, 30, 0.91) 100%)',
      boxShadow: 'inset 0 1px 0 #ffffff24, 0 24px 57px #030611a8, 0 2px 9px #0a101b85',
    }}>
      <div style={{
        flex: '0 0 64px', display: 'flex', alignItems: 'center', gap: 22, padding: '0 24px',
        borderBottom: '1px solid #c5d8ff26', background: 'linear-gradient(180deg,#d8edff20,#c4daff05)',
      }}>
        <div aria-hidden="true" style={{display: 'flex', gap: 10}}>
          {['#f58986', '#eac17b', '#82d4b1'].map((color) => (
            <span key={color} style={{
              width: 12, height: 12, borderRadius: '50%', background: color,
              boxShadow: 'inset 0 1px 0 #ffffff7f, 0 1px 3px #0c1220',
            }} />
          ))}
        </div>
        {title && <div style={{
          color: C.ink, fontFamily: FONT_SANS, fontSize: 40, fontWeight: 600,
          lineHeight: 1.25, whiteSpace: 'nowrap',
        }}>{title}</div>}
      </div>
      <div style={{position: 'relative', flex: 1, minHeight: 0}}>{children}</div>
    </div>
  );
};

function cursorPosition(frame: number, targets: readonly CursorTarget[]): GlassPoint {
  const next = targets.findIndex((target) => target.frame > frame);
  if (next === -1) return targets[targets.length - 1];
  if (next === 0) return targets[0];
  const from = targets[next - 1];
  const to = targets[next];
  const p = easeInOutCubic(seg(frame, from.frame, to.frame));
  return {x: from.x + (to.x - from.x) * p, y: from.y + (to.y - from.y) * p};
}

export const CursorSpotlight: React.FC<{targets: readonly CursorTarget[]; radius?: number}> = ({
  targets, radius = 140,
}) => {
  const {frame} = useFilm();
  if (!targets.length || frame < targets[0].frame) return null;
  const {x, y} = cursorPosition(frame, targets);

  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: x - radius, top: y - radius, width: radius * 2, height: radius * 2,
        background: 'radial-gradient(circle, #88edff44 0%, #69dbf51c 29%, transparent 68%)',
      }} />
      {targets.filter((point) => point.click && frame >= point.frame && frame < point.frame + 18)
        .map((point) => {
          const p = easeOutCubic(seg(frame, point.frame, point.frame + 18));
          const ripple = 14 + 56 * p;
          return <div key={point.frame} style={{
            position: 'absolute', left: point.x - ripple, top: point.y - ripple, width: ripple * 2,
            height: ripple * 2, border: `2px solid ${C.cyan}`, boxSizing: 'border-box',
            borderRadius: '50%', opacity: 1 - p, boxShadow: '0 0 12px #8fecff80',
          }} />;
        })}
      <svg width={39} height={45} viewBox="0 0 39 45" style={{
        position: 'absolute', left: x - 2, top: y - 2, overflow: 'visible',
      }}>
        <path d="M5 7L35 30 21 31 16 44Z" fill="#02061099" />
        <path d="M3 3L33 26 19 27 14 40Z" fill={C.ink} stroke="#10182d" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M5 6L21 19" stroke="#a8f3ff" strokeWidth={2} strokeLinecap="round" />
      </svg>
    </div>
  );
};

type FlowLink = {from: GlassPoint; to: GlassPoint; viaX?: number};

export const DataflowBeam: React.FC<FlowLink & {
  packets: readonly (number | CodeStreamLine)[];
  travelFrames?: number;
}> = ({
  from, to, viaX = (from.x + to.x) / 2, packets, travelFrames = 30,
}) => {
  const {frame, width, height} = useFilm();
  const points = [from, {x: viaX, y: from.y}, {x: viaX, y: to.y}, to];
  const d = `M ${from.x} ${from.y} H ${viaX} V ${to.y} H ${to.x}`;
  const segments = points.slice(1).map((point, i) => ({
    a: points[i], b: point, length: Math.hypot(point.x - points[i].x, point.y - points[i].y),
  })).filter(({length}) => length > 0);
  const length = segments.reduce((total, segment) => total + segment.length, 0);
  const pointAt = (p: number) => {
    let distance = p * length;
    for (const {a, b, length: span} of segments) {
      if (distance <= span) {
        return {x: a.x + (b.x - a.x) * (distance / span), y: a.y + (b.y - a.y) * (distance / span)};
      }
      distance -= span;
    }
    return to;
  };

  return (
    <svg aria-hidden="true" width={width} height={height}
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      <path d={d} stroke="#82c2ff27" strokeWidth={13} fill="none" strokeLinejoin="round" />
      <path d={d} stroke="#89d5ed85" strokeWidth={2} fill="none" strokeLinejoin="round" />
      {[from, to].map(({x, y}, index) => (
        <circle key={index} cx={x} cy={y} r={9} fill={C.studio} stroke={C.cyan} strokeWidth={2} />
      ))}
      {packets.map((packet, i) => {
        const start = typeof packet === 'number' ? packet : packet.endFrame;
        if (frame < start || frame > start + travelFrames) return null;
        const p = seg(frame, start, start + travelFrames);
        const {x, y} = pointAt(p);
        return (
          <g key={i}>
            <path d={d} pathLength={1} fill="none" stroke={C.cyan} strokeWidth={5}
              strokeDasharray={`${Math.min(p, 0.11)} 2`} strokeDashoffset={-Math.max(0, p - 0.11)}
              strokeLinejoin="round" />
            <circle cx={x} cy={y} r={17} fill={C.cyan} opacity={0.18} />
            <circle cx={x} cy={y} r={6} fill="#effeff" />
          </g>
        );
      })}
    </svg>
  );
};
