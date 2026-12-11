import React from 'react';
import {
  EASE,
  FONT_SANS,
  SPRING,
  clamp01,
  easeInOutCubic,
  easeOutCubic,
  seg,
  shutterSamples,
  springImpulse,
  springStep,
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
  impactFrames?: readonly number[];
  packetArrivalFrames?: readonly number[];
  children?: React.ReactNode;
}> = ({
  x,
  y,
  width,
  height,
  title,
  startFrame = 1,
  endFrame = startFrame,
  depth = 0,
  impactFrames = [],
  packetArrivalFrames = [],
  children,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;
  const elapsed = Math.max(0, frame - startFrame);
  const env = endFrame > startFrame ? clamp01(seg(frame, startFrame, Math.min(endFrame, startFrame + 10)) * 1.15) : 1;
  const sp = springStep(elapsed / 30, SPRING.snappy);

  let impactDip = 0;
  let impactGlow = 0;
  for (const hitF of impactFrames) {
    if (frame >= hitF && frame < hitF + 24) {
      impactDip += springImpulse(frame, hitF - 1, {amp: 1, f: 3.8, zeta: 0.44});
      impactGlow = Math.max(impactGlow, Math.exp(-(frame - hitF) * 0.18));
    }
  }
  let packetPulse = 0;
  for (const arrF of packetArrivalFrames) {
    if (frame >= arrF && frame < arrF + 20) {
      packetPulse = Math.max(packetPulse, springImpulse(frame, arrF - 1, {amp: 1, f: 4.2, zeta: 0.48}));
    }
  }

  const depthScale = 1 / Math.max(0.6, 1 - depth / 2400);
  const floatY = Math.sin((frame + depth * 2) * 0.055) * (1.8 + Math.abs(depth) * 0.08);
  const dipPx = impactDip * 4.5 + packetPulse * 1.8;
  const scaleRecoil = 1 - impactDip * 0.015 + packetPulse * 0.008;
  const scale = depthScale * (0.93 + 0.07 * sp) * scaleRecoil;
  const translateY = (1 - sp) * 44 + floatY + dipPx;
  const settleTilt = (1 - clamp01(sp)) * -0.7;

  const settleFrame = startFrame + 16;
  const arrivalSweep = seg(frame, settleFrame - 6, settleFrame + 16);
  const sheenPos =
    arrivalSweep > 0 && arrivalSweep < 1
      ? -30 + arrivalSweep * 175
      : ((frame * 1.4 + x * 0.06) % 210) - 45;
  const sheenAlpha = arrivalSweep > 0 && arrivalSweep < 1 ? 0.13 : 0.055;
  const borderGlow = Math.max(impactGlow, Math.max(0, packetPulse) * 0.85);

  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, height, boxSizing: 'border-box',
      transform: `translate(0, ${translateY.toFixed(2)}px) rotate(${settleTilt.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
      opacity: clamp01(Math.max(env * 0.25, sp)), display: 'flex', flexDirection: 'column', overflow: 'hidden',
      borderRadius: 24,
      border: `1px solid ${borderGlow > 0.1 ? C.cyan : C.edge}`,
      borderTopColor: borderGlow > 0.1 ? '#bff8ff' : C.specular,
      background: 'linear-gradient(155deg, rgba(186, 222, 255, 0.16) 0%, rgba(15, 25, 46, 0.86) 36%, rgba(8, 14, 28, 0.94) 100%)',
      boxShadow: [
        'inset 0 1px 0 rgba(255,255,255,0.22)',
        borderGlow > 0.05 ? `0 0 ${Math.round(28 * borderGlow)}px rgba(76, 228, 246, ${(0.42 * borderGlow).toFixed(2)})` : '',
        `0 ${22 + Math.round(depth * 0.35)}px ${54 + Math.round(depth * 0.4)}px rgba(2, 5, 16, 0.72)`,
        '0 2px 10px rgba(8, 14, 28, 0.55)',
      ].filter(Boolean).join(', '),
    }}>
      {/* Optical glass rim reflection shimmer */}
      <div aria-hidden="true" style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: `linear-gradient(118deg, transparent ${sheenPos - 14}%, rgba(235, 248, 255, ${sheenAlpha}) ${sheenPos}%, transparent ${sheenPos + 14}%)`,
      }} />
      {borderGlow > 0.04 && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 24,
            right: 24,
            top: 0,
            height: 3,
            borderRadius: 2,
            background: `linear-gradient(90deg, transparent, ${C.cyan}, #ffffff, ${C.cyan}, transparent)`,
            opacity: borderGlow,
            pointerEvents: 'none',
          }}
        />
      )}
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

function cursorPosition(
  frame: number,
  targets: readonly CursorTarget[],
): {x: number; y: number; clickAge: number; activeClickFrame: number} {
  let activeClickFrame = -999;
  for (const t of targets) {
    if (t.click && t.frame <= frame && t.frame > activeClickFrame) activeClickFrame = t.frame;
  }
  const clickAge = activeClickFrame > -999 ? frame - activeClickFrame : Infinity;

  const next = targets.findIndex((target) => target.frame > frame);
  if (next === -1) {
    const last = targets[targets.length - 1];
    return {x: last.x, y: last.y, clickAge, activeClickFrame};
  }
  if (next === 0) return {x: targets[0].x, y: targets[0].y, clickAge, activeClickFrame};
  const from = targets[next - 1];
  const to = targets[next];
  const raw = seg(frame, from.frame, to.frame);
  const p = 0.15 * raw + 0.85 * EASE.emphasizedDecel(raw);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const arc = Math.sin(p * Math.PI) * Math.min(34, Math.hypot(dx, dy) * 0.09);
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: from.x + dx * p + nx * arc,
    y: from.y + dy * p + ny * arc,
    clickAge,
    activeClickFrame,
  };
}

export const CursorSpotlight: React.FC<{targets: readonly CursorTarget[]; radius?: number}> = ({
  targets, radius = 148,
}) => {
  const {frame} = useFilm();
  if (!targets.length || frame < targets[0].frame) return null;
  const cur = cursorPosition(frame, targets);
  const prev = cursorPosition(frame - 0.5, targets);
  const vx = (cur.x - prev.x) * 2;
  const vy = (cur.y - prev.y) * 2;
  const speed = Math.hypot(vx, vy);
  const pulseR = radius * (0.94 + 0.08 * Math.sin(frame * 0.16));

  const rawTilt = speed > 1.5 ? Math.max(-22, Math.min(22, vx * 0.52)) : 0;
  const imp =
    cur.clickAge >= 0 && cur.clickAge < 22
      ? springImpulse(frame, cur.activeClickFrame - 1, {amp: 1, f: 4.2, zeta: 0.4})
      : 0;
  const prePress = targets.some((t) => t.click && t.frame > frame && t.frame - frame <= 2) ? 0.35 : 0;
  const pressDepth = Math.max(0, imp) + prePress * 0.45;
  const reboundPop = Math.max(0, -imp);
  const cursorScaleX = 1 + pressDepth * 0.07 - reboundPop * 0.04;
  const cursorScaleY = 1 - pressDepth * 0.2 + reboundPop * 0.08;

  const ghostSamples =
    speed > 9
      ? shutterSamples(frame, {shutterAngle: 200, samples: 5})
          .slice(0, -1)
          .map((s) => ({
            pos: cursorPosition(s.frame, targets),
            alpha: s.weight * 1.45,
          }))
      : [];

  return (
    <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <div style={{
        position: 'absolute', left: cur.x - pulseR, top: cur.y - pulseR, width: pulseR * 2, height: pulseR * 2,
        background: 'radial-gradient(circle, rgba(76, 228, 246, 0.30) 0%, rgba(105, 219, 245, 0.11) 34%, transparent 70%)',
      }} />
      {ghostSamples.map((g, i) => (
        <svg
          key={`ghost-${i}`}
          width={39}
          height={45}
          viewBox="0 0 39 45"
          style={{
            position: 'absolute',
            left: g.pos.x - 2,
            top: g.pos.y - 2,
            overflow: 'visible',
            opacity: clamp01(g.alpha * 0.42),
            transform: `rotate(${(rawTilt * 0.82).toFixed(1)}deg)`,
            transformOrigin: '4px 4px',
          }}
        >
          <path
            d="M3 3L33 26 19 27 14 40Z"
            fill={C.cyan}
            stroke="rgba(235, 248, 255, 0.45)"
            strokeWidth={1.4}
            strokeLinejoin="round"
          />
        </svg>
      ))}
      {targets.filter((point) => point.click && frame >= point.frame && frame < point.frame + 24)
        .map((point) => {
          const p = easeOutCubic(seg(frame, point.frame, point.frame + 24));
          const ripple = 14 + 66 * p;
          const inner = 8 + 34 * easeOutCubic(seg(frame, point.frame + 2, point.frame + 18));
          const tickSpan = 16 + 38 * p;
          return (
            <React.Fragment key={point.frame}>
              <div style={{
                position: 'absolute', left: point.x - ripple, top: point.y - ripple, width: ripple * 2,
                height: ripple * 2, border: `2.5px solid ${C.cyan}`, boxSizing: 'border-box',
                borderRadius: '50%', opacity: (1 - p) * 0.92, boxShadow: '0 0 16px rgba(76, 228, 246, 0.58)',
              }} />
              {frame >= point.frame + 2 && (
                <div style={{
                  position: 'absolute', left: point.x - inner, top: point.y - inner, width: inner * 2,
                  height: inner * 2, border: `1.5px solid ${C.indigo}`, boxSizing: 'border-box',
                  borderRadius: '50%', opacity: (1 - p) * 0.78,
                }} />
              )}
              <svg
                width={160}
                height={160}
                viewBox="-80 -80 160 160"
                style={{
                  position: 'absolute',
                  left: point.x - 80,
                  top: point.y - 80,
                  overflow: 'visible',
                  opacity: (1 - p) * 0.85,
                }}
              >
                {[0, 90, 180, 270].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <line
                      key={deg}
                      x1={Math.cos(rad) * tickSpan}
                      y1={Math.sin(rad) * tickSpan}
                      x2={Math.cos(rad) * (tickSpan + 9)}
                      y2={Math.sin(rad) * (tickSpan + 9)}
                      stroke={C.cyan}
                      strokeWidth={2.4}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
            </React.Fragment>
          );
        })}
      <svg width={39} height={45} viewBox="0 0 39 45" style={{
        position: 'absolute', left: cur.x - 2, top: cur.y - 2, overflow: 'visible',
        transform: `rotate(${rawTilt.toFixed(1)}deg) scale(${cursorScaleX.toFixed(3)}, ${cursorScaleY.toFixed(3)})`,
        transformOrigin: '4px 4px',
      }}>
        <path d="M5 7L35 30 21 31 16 44Z" fill="#02061099" />
        <path d="M3 3L33 26 19 27 14 40Z" fill={C.ink} stroke="#10182d" strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M5 6L21 19" stroke="#a8f3ff" strokeWidth={2.2} strokeLinecap="round" />
      </svg>
    </div>
  );
};

type FlowLink = {from: GlassPoint; to: GlassPoint; viaX?: number};

export const DataflowBeam: React.FC<FlowLink & {
  packets: readonly (number | CodeStreamLine)[];
  travelFrames?: number;
  stageSize?: {width: number; height: number};
}> = ({
  from, to, viaX = (from.x + to.x) / 2, packets, travelFrames = 30, stageSize,
}) => {
  const {frame, width, height} = useFilm();
  const stageW = stageSize?.width ?? width;
  const stageH = stageSize?.height ?? height;
  const points = [from, {x: viaX, y: from.y}, {x: viaX, y: to.y}, to];
  const d = `M ${from.x} ${from.y} H ${viaX} V ${to.y} H ${to.x}`;
  const segments = points.slice(1).map((point, i) => ({
    a: points[i], b: point, length: Math.hypot(point.x - points[i].x, point.y - points[i].y),
  })).filter(({length}) => length > 0);
  const length = Math.max(1, segments.reduce((total, segment) => total + segment.length, 0));
  const pointAt = (p: number) => {
    let distance = clamp01(p) * length;
    for (const {a, b, length: span} of segments) {
      if (distance <= span) {
        return {x: a.x + (b.x - a.x) * (distance / span), y: a.y + (b.y - a.y) * (distance / span)};
      }
      distance -= span;
    }
    return to;
  };
  const evalProgress = (f: number, start: number) => {
    const raw = seg(f, start, start + travelFrames);
    return 0.2 * raw + 0.8 * easeInOutCubic(raw);
  };

  let fromRes = 0;
  let toRes = 0;
  let conduitSurge = 0;
  for (const packet of packets) {
    const start = typeof packet === 'number' ? packet : packet.endFrame;
    if (frame >= start && frame < start + 18) {
      fromRes = Math.max(fromRes, Math.abs(springImpulse(frame, start - 1, {amp: 1, f: 4.0, zeta: 0.38})));
    }
    const arr = start + travelFrames;
    if (frame >= arr && frame < arr + 20) {
      toRes = Math.max(toRes, Math.abs(springImpulse(frame, arr - 1, {amp: 1, f: 3.8, zeta: 0.36})));
    }
    if (frame >= start && frame <= arr) {
      conduitSurge = Math.max(conduitSurge, Math.sin(seg(frame, start, arr) * Math.PI));
    }
  }

  return (
    <svg aria-hidden="true" width={stageW} height={stageH}
      style={{position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none'}}>
      <path
        d={d}
        stroke={conduitSurge > 0.1 ? 'rgba(76, 228, 246, 0.28)' : 'rgba(130, 194, 255, 0.16)'}
        strokeWidth={13 + conduitSurge * 4}
        fill="none"
        strokeLinejoin="round"
      />
      <path d={d} stroke="rgba(137, 213, 237, 0.62)" strokeWidth={2.4} fill="none" strokeLinejoin="round" />
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke={C.indigo}
        strokeWidth={2}
        strokeDasharray="0.06 0.14"
        strokeDashoffset={-((frame * 0.012) % 0.2)}
        opacity={0.45 + conduitSurge * 0.3}
      />
      {[
        {pt: from, res: fromRes},
        {pt: to, res: toRes},
      ].map(({pt, res}, index) => {
        const portPulse = 8 + Math.sin(frame * 0.16 + index * 1.4) * 1.8 + res * 3.5;
        return (
          <g key={index}>
            {res > 0.04 && (
              <>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={10 + (1 - res) * 26}
                  fill="none"
                  stroke={C.cyan}
                  strokeWidth={2.4}
                  opacity={res * 0.78}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={14 + (1 - res) * 38}
                  fill="none"
                  stroke={C.mint}
                  strokeWidth={1.6}
                  opacity={res * 0.45}
                />
              </>
            )}
            <circle cx={pt.x} cy={pt.y} r={portPulse} fill={C.studio} stroke={res > 0.2 ? '#d6fcff' : C.cyan} strokeWidth={2.4} />
          </g>
        );
      })}
      {packets.map((packet, i) => {
        const start = typeof packet === 'number' ? packet : packet.endFrame;
        if (frame < start || frame > start + travelFrames) return null;
        const p = evalProgress(frame, start);
        const pPrev = evalProgress(frame - 0.5, start);
        const vel = Math.max(0, (p - pPrev) * 2);
        const {x, y} = pointAt(p);
        const tailLen = Math.max(0.03, Math.min(0.28, 0.06 + vel * 2.6));
        const outerDash = Math.min(p, tailLen);
        const coreDash = Math.min(p, tailLen * 0.52);
        return (
          <g key={i}>
            <path
              d={d}
              pathLength={1}
              fill="none"
              stroke={C.indigo}
              strokeWidth={11}
              strokeDasharray={`${Math.max(0.001, outerDash).toFixed(4)} 2`}
              strokeDashoffset={(-Math.max(0, p - outerDash)).toFixed(4)}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.38}
            />
            <path
              d={d}
              pathLength={1}
              fill="none"
              stroke={C.cyan}
              strokeWidth={5.5}
              strokeDasharray={`${Math.max(0.001, outerDash * 0.85).toFixed(4)} 2`}
              strokeDashoffset={(-Math.max(0, p - outerDash * 0.85)).toFixed(4)}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.9}
            />
            <path
              d={d}
              pathLength={1}
              fill="none"
              stroke="#effeff"
              strokeWidth={2.5}
              strokeDasharray={`${Math.max(0.001, coreDash).toFixed(4)} 2`}
              strokeDashoffset={(-Math.max(0, p - coreDash)).toFixed(4)}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.95}
            />
            <circle cx={x} cy={y} r={21} fill={C.cyan} opacity={0.24} />
            <circle cx={x} cy={y} r={7} fill="#effeff" />
          </g>
        );
      })}
    </svg>
  );
};
