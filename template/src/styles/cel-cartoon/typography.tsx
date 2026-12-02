import React from 'react';
import {FONT_SANS, easeOutCubic, projectRectToScreen, seg, useFilm, type CameraState, type ManifestBuilder} from '../../core';
import {CEL_COLORS as colors, CEL_PAINT, type CelTone} from './palette';

interface CelTextBox {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  size: number;
}

export function emitCelTextEvents(
  manifest: ManifestBuilder,
  {id, text, x, y, width, height, size, startFrame, endFrame = startFrame, toFrame, cam,
    screenWidth = 1920, screenHeight = 1080}: CelTextBox & {
    id: string;
    startFrame: number;
    endFrame?: number;
    toFrame: number;
    cam?: CameraState;
    screenWidth?: number;
    screenHeight?: number;
  },
): void {
  manifest.text({
    id, text, fromFrame: startFrame, writeEndFrame: endFrame, toFrame, fontSize: size * (cam?.zoom ?? 1),
    box: projectRectToScreen([x, y, x + width, y + height], cam, screenWidth, screenHeight),
  });
}

export const CelActionBubble: React.FC<CelTextBox & {tone?: CelTone}> = ({
  text, x, y, width, height, size, tone = 'yellow',
}) => {
  const {fill, shade} = CEL_PAINT[tone];
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height}}>
      <svg width={width} height={height + 30} style={{position: 'absolute', overflow: 'visible'}} aria-hidden>
        <path d={`M24 2H${width - 26}Q${width - 2} 2 ${width - 2} 25V${height - 24}
          Q${width - 2} ${height - 2} ${width - 26} ${height - 2}H62L30 ${height + 22}
          L34 ${height - 2}H24Q2 ${height - 2} 2 ${height - 24}V25Q2 2 24 2Z`}
          fill={fill} stroke={colors.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M74 ${height - 10}H${width - 28}Q${width - 12} ${height - 10} ${width - 10} ${height - 28}`}
          fill="none" stroke={shade} strokeWidth={5} strokeLinecap="round" />
      </svg>
      <div style={{
        position: 'absolute', inset: '12px 20px', display: 'grid', placeItems: 'center', textAlign: 'center',
        font: `900 ${size}px/1.14 ${FONT_SANS}`, color: colors.ink,
      }}>{text}</div>
    </div>
  );
};

interface CelBar {
  label: string;
  value: number;
  tone?: CelTone;
}

export const CelBarChart: React.FC<{
  x: number;
  y: number;
  width: number;
  height: number;
  bars: readonly CelBar[];
  maxValue: number;
  startFrame: number;
  endFrame: number;
  size?: number;
}> = ({x, y, width, height, bars, maxValue, startFrame, endFrame, size = 44}) => {
  const {frame} = useFilm();
  if (!bars.length || maxValue <= 0 || !Number.isFinite(maxValue) ||
      bars.some(({value}) => !Number.isFinite(value) || value < 0 || value > maxValue))
    throw new Error('CelBarChart requires values in [0, maxValue] and a positive maxValue');
  if (frame < startFrame) return null;

  const slot = width / bars.length;
  const labelHeight = size * 1.2;
  const plotTop = labelHeight + 12;
  const plotHeight = height - plotTop;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height: height + labelHeight + 12,
      font: `800 ${size}px/1.2 ${FONT_SANS}`, color: colors.ink, textAlign: 'center'}}>
      {bars.map(({label, value, tone = 'blue'}, i) => {
        const p = easeOutCubic(seg(frame, startFrame + (endFrame - startFrame) * 0.4 * i / bars.length, endFrame));
        const barHeight = plotHeight * value / maxValue * p;
        const {fill, shade} = CEL_PAINT[tone];
        return (
          <div key={i} style={{position: 'absolute', left: i * slot, width: slot, height: '100%'}}>
            {barHeight > 0 && <div style={{
              position: 'absolute', bottom: labelHeight + 12, left: '20%', width: '60%', height: barHeight,
              boxSizing: 'border-box', border: `4px solid ${colors.ink}`, borderRadius: '9px 9px 0 0',
              background: `linear-gradient(90deg, ${fill} 0 72%, ${shade} 72%)`,
            }} />}
            <div style={{position: 'absolute', top: height - barHeight - labelHeight - 6, width: slot}}>
              {Math.round(value * p)}
            </div>
            <div style={{position: 'absolute', top: height + 12, width: slot}}>{label}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', top: height - 2, width, height: 4, background: colors.ink}} />
    </div>
  );
};
