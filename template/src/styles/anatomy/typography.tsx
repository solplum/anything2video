import type {Vector3Tuple} from 'three';
import {FONT_MONO, EASE, clamp01, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {ANATOMY} from './palette';
import {TUNABLES} from './tunables';
import {projectAnatomyPoint, type AnatomyCamera} from './stage';

export interface AnatomyText {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  size?: number;
  startFrame: number;
  endFrame: number;
}
export type ScreenPoint = readonly [number, number];
type Attachment = {anchor: ScreenPoint} | {worldAnchor: Vector3Tuple; camera?: AnatomyCamera};
export type LeaderLabel = AnatomyText & Attachment & {tone?: 'cyan' | 'amber'};
export interface CaliperLabel extends Omit<AnatomyText, 'text'> {
  min?: number;
  max?: number;
  value: number;
  unit?: string;
  lockFrame?: number;
}
const {hud} = TUNABLES;
const titleStyle = {
  position: 'absolute', isolation: 'isolate', pointerEvents: 'none',
  fontFamily: FONT_MONO, fontWeight: 700, fontVariantNumeric: 'tabular-nums',
  lineHeight: 1.2, whiteSpace: 'nowrap', background: ANATOMY.labelSolid,
} as const;

function layout(props: LeaderLabel | CaliperLabel) {
  const {x, y, width, size = 44} = props;
  const caliper = 'value' in props;
  const offset = caliper ? hud.caliperHeight : hud.paddingY;
  const height = Math.ceil(size * 1.2);
  const box: [number, number, number, number] = [x + hud.paddingX, y + offset, x + width - 12, y + offset + height];
  return {box, offset, height: offset + height + (caliper ? 8 : hud.paddingY)};
}

function panel(props: LeaderLabel | CaliperLabel, frame: number, screenWidth: number, safeBottom: number) {
  const {x, y, width, size = 44, startFrame, endFrame} = props;
  const {height, offset} = layout(props);
  if (x < 0 || y < 0 || x + width > screenWidth || y + height > safeBottom) {
    throw new Error(`Anatomy label ${props.id} exceeds the safe area`);
  }
  const opacity = clamp01(seg(frame, startFrame, startFrame + 5)) *
    (endFrame - startFrame > 20 ? clamp01((endFrame - frame) / 5) : 1);
  return {height, offset, opacity, style: {...titleStyle, left: x, top: y, width, height, fontSize: size}};
}

const caliperText = ({value, unit = 'mm'}: CaliperLabel) => `${value.toFixed(1)} ${unit}`;

export function emitAnatomyTextEvents(manifest: ManifestBuilder, props: LeaderLabel | CaliperLabel) {
  const {id, size = 44, startFrame, endFrame} = props;
  const caliper = 'value' in props;
  const {box} = layout(props);
  const writeEndFrame = caliper ? props.lockFrame ?? startFrame : startFrame;
  const text = caliper ? caliperText(props) : props.text;
  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame: endFrame,
    writeEndFrame,
    fontSize: size,
    box,
  });
  manifest.event({
    type: caliper ? 'caliper_lock' : 'metal_click',
    frame: writeEndFrame,
    gain: caliper ? 0.56 : 0.42,
  });
}

export function AnatomyLeaderCallout(props: LeaderLabel) {
  const {frame, width: screenWidth, height, safeBottom} = useFilm();
  const {x, y, width, text, size = 44, tone = 'cyan', startFrame, endFrame} = props;
  if (frame < startFrame || frame > endFrame) return null;
  const [ax, ay] =
    'anchor' in props
      ? props.anchor
      : projectAnatomyPoint(props.worldAnchor, frame, screenWidth, height, props.camera);
  const {style, opacity, offset} = panel(props, frame, screenWidth, safeBottom);
  const color = hud[tone];
  const headY = y + offset + size * 0.6;
  const onRight = ax > x + width / 2;
  const headX = onRight ? x + width : x;
  const elbowX = headX + (onRight ? hud.elbow : -hud.elbow);
  const pop = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const points = `${headX},${headY} ${elbowX},${headY} ${ax.toFixed(2)},${ay.toFixed(2)}`;
  return (
    <div style={{opacity, isolation: 'isolate', position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      <svg width={screenWidth} height={safeBottom} aria-hidden="true"
        style={{position: 'absolute', left: 0, top: 0, overflow: 'hidden'}}>
        <polyline points={points} fill="none" stroke={ANATOMY.night} strokeWidth={hud.outlineWidth} opacity={0.78} />
        <polyline points={points} fill="none" stroke={color} strokeWidth={hud.lineWidth} />
        <circle cx={ax} cy={ay} r={hud.focusRadius * pop} fill="none" stroke={color} strokeWidth={1.6} />
        <circle cx={ax} cy={ay} r={hud.anchorRadius * pop} fill={color} stroke={ANATOMY.night} strokeWidth={2} />
      </svg>
      <div style={{...style, color: ANATOMY.ink}}>
        <svg width={width} height={style.height} aria-hidden style={{position: 'absolute', inset: 0}}>
          <rect x={0.5} y={0.5} width={width - 1} height={style.height - 1} fill="none" stroke={ANATOMY.gridAxis} />
          <rect x={onRight ? width - 4 : 0} width={4} height={style.height} fill={color} />
          <path d={`M${width - 19} 7 h11 v11`} stroke={TUNABLES.gold.color} fill="none" />
        </svg>
        <span style={{position: 'absolute', left: hud.paddingX, top: offset}}>{text}</span>
      </div>
    </div>
  );
}

export function VernierScaleOverlay({width, fraction}: {width: number; fraction: number}) {
  const step = (width - 32) / 15;
  const zero = 16 + clamp01(fraction) * step * 6;
  return (
    <svg aria-hidden width={width} height={hud.caliperHeight} style={{display: 'block'}}>
      <path d={`M16 32.5 H${width - 16}`} stroke={ANATOMY.edge} />
      {Array.from({length: 16}, (_, i) => {
        const x = Math.round(16 + i * step) + 0.5;
        const major = i % 5 === 0;
        return <line key={i} x1={x} x2={x} y1={major ? 9 : 19} y2={33} stroke={major ? ANATOMY.ink : ANATOMY.edge} />;
      })}
      <path d={`M${zero} 37 h${step * 9}`} stroke={hud.cyan} strokeWidth={2} />
      {Array.from({length: 11}, (_, i) => {
        const x = zero + i * step * 0.9;
        return <line key={i} x1={x} x2={x} y1={37} y2={i % 5 === 0 ? 55 : 48}
          strokeWidth={i === 0 ? 2 : 1} stroke={i === 0 ? hud.cyan : ANATOMY.edge} />;
      })}
    </svg>
  );
}

export function VernierCaliperBar(props: CaliperLabel) {
  const {frame, width: screenWidth, safeBottom} = useFilm();
  const {width, value, min = 0, max = 6, startFrame, endFrame, lockFrame = startFrame} = props;
  if (!(max > min && value >= min && value <= max && lockFrame >= startFrame && lockFrame <= endFrame)) {
    throw new Error('VernierCaliperBar requires an in-range reading and lock frame');
  }
  if (frame < startFrame || frame > endFrame) return null;
  const locked = frame >= lockFrame;
  const rawFrac = locked ? 1 : seg(frame, startFrame, lockFrame);
  const easedFrac = 0.72 * rawFrac + 0.28 * EASE.standard(rawFrac);
  const fraction = ((value - min) / (max - min)) * easedFrac;
  const displayValue = locked ? value : min + (value - min) * easedFrac;
  const {style, opacity, offset} = panel(props, frame, screenWidth, safeBottom);
  const color = locked ? ANATOMY.ink : hud.cyan;
  return (
    <div style={{...style, opacity, color}}>
      <div aria-hidden style={{position: 'absolute', inset: 0, border: `1px solid ${ANATOMY.gridAxis}`,
        borderTop: `2px solid ${color}`}} />
      <VernierScaleOverlay width={width} fraction={fraction} />
      <span style={{position: 'absolute', left: hud.paddingX, top: offset}}>
        {caliperText({...props, value: displayValue})}
      </span>
    </div>
  );
}
