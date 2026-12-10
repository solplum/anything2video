import type {Vector3Tuple} from 'three';
import {FONT_MONO, EASE, clamp01, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {ANATOMY} from './palette';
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
const titleStyle = {fontFamily: FONT_MONO, fontWeight: 700, lineHeight: 1.2, whiteSpace: 'nowrap'} as const;
const caliperScaleHeight = 68;

const caliperText = ({value, unit = 'mm'}: CaliperLabel) => `${value.toFixed(1)} ${unit}`;

export function emitAnatomyTextEvents(manifest: ManifestBuilder, props: LeaderLabel | CaliperLabel) {
  const {id, x, y, width, size = 44, startFrame, endFrame} = props;
  const caliper = 'value' in props;
  const top = y + (caliper ? caliperScaleHeight : 10);
  const writeEndFrame = caliper ? props.lockFrame ?? startFrame : startFrame;
  const text = caliper ? caliperText(props) : props.text;
  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame: endFrame,
    writeEndFrame,
    fontSize: size,
    box: [x + 14, top, x + width - 12, top + Math.ceil(size * 1.2)],
  });
  manifest.event({
    type: caliper ? 'caliper_lock' : 'metal_click',
    frame: writeEndFrame,
    gain: caliper ? 0.56 : 0.42,
  });
}

export function AnatomyLeaderCallout(props: LeaderLabel) {
  const {frame, width: screenWidth, height} = useFilm();
  const {x, y, width, text, size = 44, tone = 'cyan', startFrame, endFrame} = props;
  if (frame < startFrame || frame > endFrame) return null;
  const [ax, ay] =
    'anchor' in props
      ? props.anchor
      : projectAnatomyPoint(props.worldAnchor, frame, screenWidth, height, props.camera);
  const color = ANATOMY[tone];
  const headY = y + 10 + size * 0.6;
  const onRight = ax > x + width / 2;
  const headX = onRight ? x + width : x;
  const elbowX = headX + (onRight ? 28 : -28);
  const pop = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const op =
    clamp01(seg(frame, startFrame, startFrame + 5)) *
    (endFrame - startFrame > 20 ? clamp01((endFrame - frame) / 5) : 1);

  return (
    <div style={{opacity: op}}>
      <svg
        width={screenWidth}
        height={height}
        viewBox={`0 0 ${screenWidth} ${height}`}
        aria-hidden="true"
        style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}
      >
        <polyline
          points={`${headX.toFixed(2)},${headY.toFixed(2)} ${elbowX.toFixed(2)},${headY.toFixed(2)} ${ax.toFixed(2)},${ay.toFixed(2)}`}
          fill="none"
          stroke={ANATOMY.night}
          strokeWidth={4.5}
          strokeLinejoin="round"
          opacity={0.7}
        />
        <polyline
          points={`${headX.toFixed(2)},${headY.toFixed(2)} ${elbowX.toFixed(2)},${headY.toFixed(2)} ${ax.toFixed(2)},${ay.toFixed(2)}`}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <circle
          cx={ax.toFixed(2)}
          cy={ay.toFixed(2)}
          r={11 * pop}
          fill="none"
          stroke={color}
          strokeWidth={1.6}
          opacity={0.65}
        />
        <circle
          cx={ax.toFixed(2)}
          cy={ay.toFixed(2)}
          r={4.5 * pop}
          fill={color}
          stroke={ANATOMY.night}
          strokeWidth={2}
        />
      </svg>
      <div
        style={{
          ...titleStyle,
          position: 'absolute',
          left: x,
          top: y,
          width,
          boxSizing: 'border-box',
          padding: '10px 14px',
          transform: `translateY(${((1 - pop) * 10).toFixed(1)}px) scale(${(0.95 + 0.05 * pop).toFixed(4)})`,
          background: ANATOMY.label,
          border: `1px solid ${ANATOMY.gridAxis}`,
          borderLeft: `4px solid ${color}`,
          boxShadow: '0 8px 24px rgba(4, 8, 16, 0.55)',
          color: ANATOMY.ink,
          fontSize: size,
        }}
      >
        <div
          aria-hidden
          style={{
            position: 'absolute',
            right: 6,
            top: 6,
            width: 8,
            height: 8,
            borderTop: `1.5px solid ${ANATOMY.goldChaton}`,
            borderRight: `1.5px solid ${ANATOMY.goldChaton}`,
            opacity: 0.72,
          }}
        />
        {text}
      </div>
    </div>
  );
}

export function VernierScaleOverlay({width, fraction}: {width: number; fraction: number}) {
  const step = (width - 32) / 15;
  const zero = 16 + clamp01(fraction) * step * 6;
  return (
    <div aria-hidden style={{height: caliperScaleHeight, position: 'relative', overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 16, right: 16, top: 32, height: 1, background: ANATOMY.edge}} />
      {Array.from({length: 16}, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: 16 + i * step,
            top: i % 5 === 0 ? 9 : 19,
            width: 1,
            height: i % 5 === 0 ? 23 : 13,
            background: i % 5 === 0 ? ANATOMY.ink : ANATOMY.edge,
          }}
        />
      ))}
      <div style={{position: 'absolute', left: zero, top: 36, width: step * 9, height: 2, background: ANATOMY.cyan}} />
      {Array.from({length: 11}, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: zero + i * step * 0.9,
            top: 36,
            width: i === 0 ? 2 : 1,
            height: i % 5 === 0 ? 18 : 11,
            background: i === 0 ? ANATOMY.cyan : ANATOMY.edge,
          }}
        />
      ))}
    </div>
  );
}

export function VernierCaliperBar(props: CaliperLabel) {
  const {frame} = useFilm();
  const {x, y, width, value, min = 0, max = 6, size = 44, startFrame, endFrame, lockFrame = startFrame} = props;
  if (!(max > min && value >= min && value <= max && lockFrame >= startFrame && lockFrame <= endFrame)) {
    throw new Error('VernierCaliperBar requires an in-range reading and lock frame');
  }
  if (frame < startFrame || frame > endFrame) return null;
  const locked = frame >= lockFrame;
  const rawFrac = seg(frame, startFrame, lockFrame);
  const easedFrac = 0.72 * rawFrac + 0.28 * EASE.standard(rawFrac);
  const fraction = ((value - min) / (max - min)) * easedFrac;
  const displayValue = locked ? value : min + (value - min) * easedFrac;
  const pop = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const op =
    clamp01(seg(frame, startFrame, startFrame + 5)) *
    (endFrame - startFrame > 20 ? clamp01((endFrame - frame) / 5) : 1);
  return (
    <div
      style={{
        ...titleStyle,
        position: 'absolute',
        left: x,
        top: y,
        width,
        boxSizing: 'border-box',
        opacity: op,
        transform: `translateY(${((1 - pop) * 10).toFixed(1)}px) scale(${(0.95 + 0.05 * pop).toFixed(4)})`,
        background: ANATOMY.label,
        border: `1px solid ${ANATOMY.gridAxis}`,
        borderTop: `2px solid ${ANATOMY.cyan}`,
        boxShadow: '0 8px 24px rgba(4, 8, 16, 0.55)',
        color: locked ? ANATOMY.ink : ANATOMY.cyan,
        fontSize: size,
      }}
    >
      <VernierScaleOverlay width={width} fraction={fraction} />
      <div style={{padding: '0 14px 8px'}}>{caliperText({...props, value: displayValue})}</div>
    </div>
  );
}
