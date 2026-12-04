import React from 'react';
import {
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  FONT_SANS,
  seg,
  springStep,
  SPRING,
  useFilm,
  type ManifestBuilder,
} from '../../core';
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
  const elapsed = Math.max(0, frame - startFrame);
  const env = endFrame > startFrame ? clamp01(seg(frame, startFrame, Math.min(endFrame, startFrame + 10)) * 1.15) : 1;
  const sp = springStep(elapsed / 30, SPRING.snappy);
  const depthScale = 1 / Math.max(0.6, 1 - depth / 2400);
  const floatY = Math.sin((frame + depth * 2) * 0.055) * (1.8 + Math.abs(depth) * 0.08);
  const scale = depthScale * (0.93 + 0.07 * sp);
  const translateY = (1 - sp) * 44 + floatY;
  const sheenPos = ((frame * 1.8 + x * 0.08) % 180) - 40;

  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height, boxSizing: 'border-box',
      transform: `translate3d(0, ${translateY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`,
      opacity: clamp01(Math.max(env * 0.25, sp)), display: 'flex', flexDirection: 'column', overflow: 'hidden',
      borderRadius: 24, border: `1px solid ${C.edge}`, borderTopColor: C.specular,
      background: 'linear-gradient(155deg, rgba(186, 222, 255, 0.16) 0%, rgba(15, 25, 46, 0.86) 36%, rgba(8, 14, 28, 0.94) 100%)',
      boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 ${22 + Math.round(depth * 0.35)}px ${54 + Math.round(depth * 0.4)}px rgba(2, 5, 16, 0.72), 0 2px 10px rgba(8, 14, 28, 0.55)`,
    }}>
      {/* Optical glass rim reflection shimmer */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: `linear-gradient(118deg, transparent ${sheenPos - 14}%, rgba(235, 248, 255, 0.06) ${sheenPos}%, transparent ${sheenPos + 14}%)`,
      }} />
      <div style={{
        flex: '0 0 64px', display: 'flex', alignItems: 'center', gap: 22, padding: '0 24px',
        borderBottom: '1px solid rgba(190, 222, 255, 0.18)',
        background: 'linear-gradient(180deg, rgba(212, 236, 255, 0.13), rgba(186, 214, 255, 0.03))',
      }}>
        <div aria-hidden="true" style={{display: 'flex', gap: 10}}>
          {['#f58986', '#eac17b', '#6ae3b4'].map((color) => (
            <span key={color} style={{
              width: 12, height: 12, borderRadius: '50%', background: color,
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.5), 0 1px 3px rgba(10, 16, 28, 0.85)',
            }} />
          ))}
        </div>
        {title && <div style={{
          color: C.ink, fontFamily: FONT_SANS, fontSize: 38, fontWeight: 700,
          lineHeight: 1.25, whiteSpace: 'nowrap', letterSpacing: '0.01em',
        }}>{title}</div>}
      </div>
      <div style={{position: 'relative', flex: 1, minHeight: 0}}>{children}</div>
    </div>
  );
};

function cursorPosition(frame: number, targets: readonly CursorTarget[]): {x: number; y: number; clicking: boolean} {
  const next = targets.findIndex((target) => target.frame > frame);
  if (next === -1) {
    const last = targets[targets.length - 1];
    return {x: last.x, y: last.y, clicking: Boolean(last.click && frame - last.frame <= 5)};
  }
  if (next === 0) return {x: targets[0].x, y: targets[0].y, clicking: false};
  const from = targets[next - 1];
  const to = targets[next];
  const raw = seg(frame, from.frame, to.frame);
  const p = 0.2 * raw + 0.8 * easeInOutCubic(raw);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const arc = Math.sin(p * Math.PI) * Math.min(34, Math.hypot(dx, dy) * 0.09);
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: from.x + dx * p + nx * arc,
    y: from.y + dy * p + ny * arc,
    clicking: Boolean(to.click && to.frame - frame <= 2) || Boolean(from.click && frame - from.frame <= 5),
  };
}

export const CursorSpotlight: React.FC<{targets: readonly CursorTarget[]; radius?: number}> = ({
  targets, radius = 148,
}) => {
  const {frame} = useFilm();
  if (!targets.length || frame < targets[0].frame) return null;
  const {x, y, clicking} = cursorPosition(frame, targets);
  const pulseR = radius * (0.94 + 0.08 * Math.sin(frame * 0.16));

  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: x - pulseR, top: y - pulseR, width: pulseR * 2, height: pulseR * 2,
        background: 'radial-gradient(circle, rgba(76, 228, 246, 0.30) 0%, rgba(105, 219, 245, 0.11) 34%, transparent 70%)',
      }} />
      {targets.filter((point) => point.click && frame >= point.frame && frame < point.frame + 22)
        .map((point) => {
          const p = easeOutCubic(seg(frame, point.frame, point.frame + 22));
          const ripple = 14 + 62 * p;
          const inner = 8 + 30 * easeOutCubic(seg(frame, point.frame + 2, point.frame + 18));
          return (
            <React.Fragment key={point.frame}>
              <div style={{
                position: 'absolute', left: point.x - ripple, top: point.y - ripple, width: ripple * 2,
                height: ripple * 2, border: `2.5px solid ${C.cyan}`, boxSizing: 'border-box',
                borderRadius: '50%', opacity: (1 - p) * 0.9, boxShadow: '0 0 14px rgba(76, 228, 246, 0.55)',
              }} />
              {frame >= point.frame + 2 && (
                <div style={{
                  position: 'absolute', left: point.x - inner, top: point.y - inner, width: inner * 2,
                  height: inner * 2, border: `1.5px solid ${C.indigo}`, boxSizing: 'border-box',
                  borderRadius: '50%', opacity: (1 - p) * 0.7,
                }} />
              )}
            </React.Fragment>
          );
        })}
      <svg width={39} height={45} viewBox="0 0 39 45" style={{
        position: 'absolute', left: x - 2, top: y - 2, overflow: 'visible',
        transform: clicking ? 'scale(0.84)' : 'scale(1)',
        transformOrigin: '4px 4px',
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
      <path d={d} stroke="rgba(130, 194, 255, 0.16)" strokeWidth={13} fill="none" strokeLinejoin="round" />
      <path d={d} stroke="rgba(137, 213, 237, 0.56)" strokeWidth={2.2} fill="none" strokeLinejoin="round" />
      {/* Subtle traveling carrier wave along conduit */}
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={C.indigo}
        strokeWidth={2}
        strokeDasharray="0.06 0.14"
        strokeDashoffset={-((frame * 0.012) % 0.2)}
        opacity={0.45}
      />
      {[from, to].map(({x, y}, index) => {
        const portPulse = 8 + Math.sin(frame * 0.16 + index * 1.4) * 1.8;
        return (
          <circle key={index} cx={x} cy={y} r={portPulse} fill={C.studio} stroke={C.cyan} strokeWidth={2.2} />
        );
      })}
      {packets.map((packet, i) => {
        const start = typeof packet === 'number' ? packet : packet.endFrame;
        if (frame < start || frame > start + travelFrames) return null;
        const raw = seg(frame, start, start + travelFrames);
        const p = 0.24 * raw + 0.76 * easeInOutCubic(raw);
        const {x, y} = pointAt(p);
        const burst = p < 0.25 ? 1 - p / 0.25 : p > 0.78 ? (p - 0.78) / 0.22 : 0;
        const anchor = p < 0.5 ? from : to;
        return (
          <g key={i}>
            {burst > 0.04 && (
              <circle
                cx={anchor.x}
                cy={anchor.y}
                r={10 + (1 - burst) * 20}
                fill="none"
                stroke={C.cyan}
                strokeWidth={2}
                opacity={burst * 0.65}
              />
            )}
            <path d={d} pathLength={1} fill="none" stroke={C.cyan} strokeWidth={6}
              strokeDasharray={`${Math.min(p, 0.16)} 2`} strokeDashoffset={-Math.max(0, p - 0.16)}
              strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
            <circle cx={x} cy={y} r={19} fill={C.cyan} opacity={0.22} />
            <circle cx={x} cy={y} r={6.5} fill="#effeff" />
          </g>
        );
      })}
    </svg>
  );
};
