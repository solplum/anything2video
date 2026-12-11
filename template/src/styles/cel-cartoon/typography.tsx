import React from 'react';
import {
  FONT_SANS,
  SPRING,
  anticipateOvershoot,
  areaScale,
  hashSeed,
  jitter,
  laggedWave,
  projectRectToScreen,
  seg,
  springImpulse,
  springStep,
  stepFrame,
  useFilm,
  type CameraState,
  type ManifestBuilder,
} from '../../core';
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
  {
    id,
    text,
    x,
    y,
    width,
    height,
    size,
    startFrame,
    endFrame = startFrame,
    toFrame,
    cam,
    screenWidth = 1920,
    screenHeight = 1080,
  }: CelTextBox & {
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
    id,
    text,
    fromFrame: startFrame,
    writeEndFrame: endFrame,
    toFrame,
    fontSize: size * (cam?.zoom ?? 1),
    box: projectRectToScreen([x, y, x + width, y + height], cam, screenWidth, screenHeight),
  });
}

export const CelActionBubble: React.FC<CelTextBox & {tone?: CelTone; startFrame?: number; seed?: number}> = ({
  text,
  x,
  y,
  width,
  height,
  size,
  tone = 'yellow',
  startFrame,
  seed = 1,
}) => {
  const {frame, fps = 30} = useFilm();
  if (startFrame !== undefined && frame < startFrame) return null;
  const {fill, shade} = CEL_PAINT[tone];
  let animTransform: string | undefined;
  if (startFrame !== undefined) {
    const sp = anticipateOvershoot(frame, startFrame, startFrame + 16, {
      pullback: 0.12,
      anticipateRatio: 0.18,
      springCfg: SPRING.bouncy,
      fps,
    });
    const imp = springImpulse(frame, startFrame + 3, {amp: 0.12, f: 3.8, zeta: 0.38, fps});
    const {sx, sy} = areaScale(1 + imp, 0.78, 1.28);
    const tick = stepFrame(frame, 12, fps);
    const bx = jitter(hashSeed(seed, tick, 'bx'), 0.8);
    const by = jitter(hashSeed(seed, tick, 'by'), 0.8);
    const rot = (1 - sp) * (seed % 2 === 0 ? -6 : 6);
    const baseScale = Math.max(0.5, 0.72 + 0.28 * sp);
    animTransform = `translate(${bx.toFixed(2)}px, ${by.toFixed(2)}px) scale(${(baseScale * sx).toFixed(4)}, ${(baseScale * sy).toFixed(4)}) rotate(${rot.toFixed(2)}deg)`;
  }
  const bubbleD = `M24 2H${width - 26}Q${width - 2} 2 ${width - 2} 25V${height - 24}
    Q${width - 2} ${height - 2} ${width - 26} ${height - 2}H62L30 ${height + 22}
    L34 ${height - 2}H24Q2 ${height - 2} 2 ${height - 24}V25Q2 2 24 2Z`;
  return (
    <div style={{position: 'absolute', left: x, top: y, width, height, transform: animTransform}}>
      <svg
        width={width}
        height={height + 30}
        style={{position: 'absolute', overflow: 'visible', filter: 'drop-shadow(7px 8px 0 rgba(33, 29, 48, 0.22))'}}
        aria-hidden
      >
        <path d={bubbleD} fill={fill} stroke={colors.ink} strokeWidth={4.5} strokeLinejoin="round" />
        <path
          d={`M74 ${height - 10}H${width - 28}Q${width - 12} ${height - 10} ${width - 10} ${height - 28}`}
          fill="none"
          stroke={shade}
          strokeWidth={5}
          strokeLinecap="round"
        />
        <line x1={24} y1={10} x2={width - 36} y2={10} stroke="#ffffff" strokeWidth={4} strokeLinecap="round" opacity={0.55} />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: '12px 20px',
          display: 'grid',
          placeItems: 'center',
          textAlign: 'center',
          font: `900 ${size}px/1.14 ${FONT_SANS}`,
          color: colors.ink,
        }}
      >
        {text}
      </div>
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
  const {frame, fps = 30} = useFilm();
  if (
    !bars.length ||
    maxValue <= 0 ||
    !Number.isFinite(maxValue) ||
    bars.some(({value}) => !Number.isFinite(value) || value < 0 || value > maxValue)
  ) {
    throw new Error('CelBarChart requires values in [0, maxValue] and a positive maxValue');
  }
  if (frame < startFrame) return null;

  const slot = width / bars.length;
  const labelHeight = size * 1.2;
  const plotTop = labelHeight + 12;
  const plotHeight = height - plotTop;
  const tick = stepFrame(frame, 12, fps);
  const span = Math.max(10, endFrame - startFrame);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height: height + labelHeight + 12,
        font: `800 ${size}px/1.2 ${FONT_SANS}`,
        color: colors.ink,
        textAlign: 'center',
      }}
    >
      {bars.map(({label, value, tone = 'blue'}, i) => {
        const wave = laggedWave(frame, startFrame, i, bars.length, span, 0.28);
        const barStart = startFrame + (span * 0.35 * i) / bars.length;
        const sp = springStep(Math.max(0, (frame - barStart) / fps), SPRING.bouncy);
        const p = 0.35 * wave + 0.65 * sp;
        const breath = seg(frame, barStart, endFrame) >= 1 ? 1 + 0.015 * Math.sin(tick * 0.45 + i) : 1;
        const barHeight = Math.max(0, ((plotHeight * value) / maxValue) * p * breath);
        const imp = springImpulse(frame, barStart + 2, {amp: 0.10, f: 4.0, zeta: 0.4, fps});
        const {sx} = areaScale(1 + imp, 0.85, 1.2);
        const {fill, shade} = CEL_PAINT[tone];
        return (
          <div key={i} style={{position: 'absolute', left: i * slot, width: slot, height: '100%'}}>
            {barHeight > 0 && (
              <div
                style={{
                  position: 'absolute',
                  bottom: labelHeight + 12,
                  left: '20%',
                  width: '60%',
                  height: barHeight,
                  boxSizing: 'border-box',
                  border: `4px solid ${colors.ink}`,
                  borderRadius: '9px 9px 0 0',
                  background: `linear-gradient(90deg, ${fill} 0 72%, ${shade} 72%)`,
                  transformOrigin: '50% 100%',
                  transform: `scaleX(${sx.toFixed(4)})`,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: 6 + ((tick * 4 + i * 9) % 24),
                    left: 8,
                    width: 10,
                    height: 18,
                    borderRadius: 5,
                    background: 'rgba(255,255,255,0.48)',
                  }}
                />
              </div>
            )}
            <div style={{position: 'absolute', top: height - barHeight - labelHeight - 6, width: slot}}>
              {Math.min(value, Math.max(0, Math.round(value * p)))}
            </div>
            <div style={{position: 'absolute', top: height + 12, width: slot}}>{label}</div>
          </div>
        );
      })}
      <div style={{position: 'absolute', top: height - 2, width, height: 4, background: colors.ink}} />
    </div>
  );
};
