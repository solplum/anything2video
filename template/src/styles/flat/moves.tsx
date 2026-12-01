import React from 'react';
import {
  FONT_SANS,
  clamp01,
  easeInOutCubic,
  easeOutBack,
  easeOutCubic,
  seg,
  springClosed,
  useFilm,
} from '../../core';
import {FLAT_COLORS, resolveFlatColor, type FlatToneKey} from './palette';

/** Native move 1: Volume-preserving squash & stretch pop landing */
export const SquashPop: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  durationFrames?: number;
  children: React.ReactNode;
}> = ({x, y, width, height, startFrame, durationFrames = 18, children}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const sec = (frame - startFrame) / 30;
  const durSec = durationFrames / 30;
  const p = clamp01((frame - startFrame) / Math.max(1, durationFrames));

  let scaleX = 1;
  let scaleY = 1;
  if (sec < durSec) {
    const sp = springClosed(sec, 20, 0.55);
    const squash = (1 - p) * Math.sin(p * Math.PI * 2.1) * 0.24;
    scaleX = Math.max(0.4, sp * (1 + squash));
    scaleY = Math.max(0.4, sp / (1 + squash));
  }

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        transformOrigin: '50% 85%',
        transform: `scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`,
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};

export function regularPolygon(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  samples = 36,
  rotDeg = -90
): Array<[number, number]> {
  const verts: Array<[number, number]> = [];
  const baseRad = (rotDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) {
    const a = baseRad + (i / sides) * Math.PI * 2;
    verts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  const out: Array<[number, number]> = [];
  for (let s = 0; s < samples; s++) {
    const pos = (s / samples) * sides;
    const i0 = Math.floor(pos) % sides;
    const i1 = (i0 + 1) % sides;
    const t = pos - Math.floor(pos);
    out.push([
      verts[i0][0] + (verts[i1][0] - verts[i0][0]) * t,
      verts[i0][1] + (verts[i1][1] - verts[i0][1]) * t,
    ]);
  }
  return out;
}

export function rectPolygon(
  cx: number,
  cy: number,
  w: number,
  h: number,
  samples = 36
): Array<[number, number]> {
  const hw = w / 2;
  const hh = h / 2;
  const verts: Array<[number, number]> = [
    [cx - hw, cy - hh],
    [cx + hw, cy - hh],
    [cx + hw, cy + hh],
    [cx - hw, cy + hh],
  ];
  const out: Array<[number, number]> = [];
  for (let s = 0; s < samples; s++) {
    const pos = (s / samples) * 4;
    const i0 = Math.floor(pos) % 4;
    const i1 = (i0 + 1) % 4;
    const t = pos - Math.floor(pos);
    out.push([
      verts[i0][0] + (verts[i1][0] - verts[i0][0]) * t,
      verts[i0][1] + (verts[i1][1] - verts[i0][1]) * t,
    ]);
  }
  return out;
}

/** Native move 2: Smooth equal-vertex polygon shape morphing */
export const ShapeMorph: React.FC<{
  pointsA: Array<[number, number]>;
  pointsB: Array<[number, number]>;
  startFrame: number;
  endFrame: number;
  toneA?: FlatToneKey | string;
  toneB?: FlatToneKey | string;
  strokeColor?: string;
  strokeWidth?: number;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  pointsA,
  pointsB,
  startFrame,
  endFrame,
  toneA = 'coral',
  toneB = 'cobalt',
  strokeColor = FLAT_COLORS.ink,
  strokeWidth = 5,
  worldWidth = 7600,
  worldHeight = 1400,
}) => {
  const {frame} = useFilm();
  const n = Math.min(pointsA.length, pointsB.length);
  if (n < 3) return null;

  const p = clamp01(easeInOutCubic(seg(frame, startFrame, endFrame)));
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const x = pointsA[i][0] + (pointsB[i][0] - pointsA[i][0]) * p;
    const y = pointsA[i][1] + (pointsB[i][1] - pointsA[i][1]) * p;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const fill = p < 0.5 ? resolveFlatColor(toneA) : resolveFlatColor(toneB);

  return (
    <svg
      width={worldWidth}
      height={worldHeight}
      style={{position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none'}}
    >
      <polygon points={pts.join(' ')} fill={fill} stroke={strokeColor} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </svg>
  );
};

/** Native move 3: Multi-scale optical zoom dive without blur */
export const ScaleDiveLayer: React.FC<{
  startFrame: number;
  endFrame: number;
  cx: number;
  cy: number;
  scaleFrom?: number;
  scaleTo?: number;
  mode: 'dive-out' | 'emerge-in';
  worldWidth?: number;
  worldHeight?: number;
  children: React.ReactNode;
}> = ({
  startFrame,
  endFrame,
  cx,
  cy,
  scaleFrom = 1,
  scaleTo = 2.6,
  mode,
  worldWidth = 7600,
  worldHeight = 1400,
  children,
}) => {
  const {frame} = useFilm();
  if (mode === 'dive-out' && frame > endFrame) return null;
  if (mode === 'emerge-in' && frame < startFrame) return null;

  const p = clamp01(easeInOutCubic(seg(frame, startFrame, endFrame)));
  const scale = mode === 'dive-out' ? scaleFrom + (scaleTo - scaleFrom) * p : 0.45 + 0.55 * p;
  const opacity = mode === 'dive-out' ? 1 - Math.pow(p, 1.8) : Math.min(1, p * 1.45);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: worldWidth,
        height: worldHeight,
        transformOrigin: `${cx}px ${cy}px`,
        transform: Math.abs(scale - 1) > 0.002 ? `scale(${scale.toFixed(4)})` : undefined,
        opacity: Number(opacity.toFixed(3)),
        pointerEvents: 'none',
      }}
    >
      {children}
    </div>
  );
};

/** Native move 4A: Animated vertical flat bar chart */
export const GrowingBarChart: React.FC<{
  bars: Array<{label: string; value: number; unitText?: string; tone?: FlatToneKey | string}>;
  maxValue: number;
  x: number;
  y: number;
  width: number;
  height: number;
  startFrame: number;
  endFrame: number;
}> = ({bars, maxValue, x, y, width, height, startFrame, endFrame}) => {
  const {frame} = useFilm();
  if (frame < startFrame || bars.length === 0) return null;

  const slotW = width / bars.length;
  const barW = Math.min(130, slotW * 0.58);
  const span = Math.max(8, endFrame - startFrame);
  const headroom = 64;
  const plotH = Math.max(80, height - headroom);

  return (
    <div style={{position: 'absolute', left: x, top: y, width, height: height + 90, pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: headroom + plotH,
          height: 5,
          backgroundColor: FLAT_COLORS.ink,
          borderRadius: 3,
        }}
      />
      {bars.map((b, idx) => {
        const delay = idx * Math.round(span * 0.18);
        const p = clamp01(easeOutBack(seg(frame, startFrame + delay, endFrame), 1.15));
        const ratio = Math.min(1, Math.max(0.04, (b.value / Math.max(1e-5, maxValue)) * p));
        const bh = Math.round(plotH * ratio);
        const bx = idx * slotW + (slotW - barW) * 0.5;
        const barTop = headroom + plotH - bh;
        const col = resolveFlatColor(b.tone ?? 'cobalt');

        return (
          <React.Fragment key={b.label}>
            <div
              style={{
                position: 'absolute',
                left: bx,
                top: barTop,
                width: barW,
                height: bh,
                backgroundColor: col,
                border: `4px solid ${FLAT_COLORS.ink}`,
                borderBottom: 'none',
                borderRadius: '10px 10px 0 0',
                boxSizing: 'border-box',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: idx * slotW,
                top: Math.max(0, barTop - 56),
                width: slotW,
                textAlign: 'center',
                fontFamily: FONT_SANS,
                fontWeight: 700,
                fontSize: 42,
                color: FLAT_COLORS.ink,
                opacity: clamp01(p * 1.4),
                whiteSpace: 'nowrap',
              }}
            >
              {b.unitText ?? `${Math.round(b.value * p)}`}
            </div>
            <div
              style={{
                position: 'absolute',
                left: idx * slotW,
                top: headroom + plotH + 16,
                width: slotW,
                textAlign: 'center',
                fontFamily: FONT_SANS,
                fontWeight: 700,
                fontSize: 42,
                color: FLAT_COLORS.ink,
                whiteSpace: 'nowrap',
              }}
            >
              {b.label}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

/** Native move 4B: Sweeping flat segmented donut / gauge ring chart */
export const GrowingRingChart: React.FC<{
  percent: number;
  cx: number;
  cy: number;
  radius: number;
  thickness?: number;
  startFrame: number;
  endFrame: number;
  tone?: FlatToneKey | string;
  trackColor?: string;
  centerLabel?: string;
  worldWidth?: number;
  worldHeight?: number;
}> = ({
  percent,
  cx,
  cy,
  radius,
  thickness = 34,
  startFrame,
  endFrame,
  tone = 'cobalt',
  trackColor = FLAT_COLORS.creamAlt,
  centerLabel,
  worldWidth = 7600,
  worldHeight = 1400,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame) return null;

  const p = clamp01(easeOutCubic(seg(frame, startFrame, endFrame)));
  const circ = 2 * Math.PI * radius;
  const filled = circ * clamp01((percent / 100) * p);
  const col = resolveFlatColor(tone);

  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: worldWidth, height: worldHeight, pointerEvents: 'none'}}>
      <svg width={worldWidth} height={worldHeight} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke={trackColor} strokeWidth={thickness} />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke={col}
          strokeWidth={thickness}
          strokeDasharray={`${filled.toFixed(1)} ${circ.toFixed(1)}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${cx} ${cy})`}
        />
        <circle cx={cx} cy={cy} r={radius + thickness / 2} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={4} />
        <circle cx={cx} cy={cy} r={radius - thickness / 2} fill="none" stroke={FLAT_COLORS.ink} strokeWidth={4} />
      </svg>
      {centerLabel ? (
        <div
          style={{
            position: 'absolute',
            left: cx - radius,
            top: cy - 32,
            width: radius * 2,
            textAlign: 'center',
            fontFamily: FONT_SANS,
            fontWeight: 700,
            fontSize: 48,
            color: FLAT_COLORS.ink,
          }}
        >
          {centerLabel}
        </div>
      ) : null}
    </div>
  );
};

/** Native move 5: Screen-space diagonal geometric color-block wipe transition */
export const SplitWipeTransition: React.FC<{
  startFrame: number;
  endFrame: number;
  tone?: FlatToneKey | string;
  accentTone?: FlatToneKey | string;
}> = ({startFrame, endFrame, tone = 'cobalt', accentTone = 'mustard'}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;

  const p = clamp01(easeInOutCubic(seg(frame, startFrame, endFrame)));
  // Sweep from x = -40% across to 130% in 16 frames cleanly
  const xLead = -40 + p * 175;
  const col = resolveFlatColor(tone);
  const acc = resolveFlatColor(accentTone);

  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 910, overflow: 'hidden', pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          left: `${xLead - 6}%`,
          top: -60,
          width: '32%',
          height: 1060,
          backgroundColor: acc,
          transform: 'skewX(-14deg)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: `${xLead}%`,
          top: -60,
          width: '36%',
          height: 1060,
          backgroundColor: col,
          transform: 'skewX(-14deg)',
        }}
      />
    </div>
  );
};
