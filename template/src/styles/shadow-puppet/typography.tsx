import React from 'react';
import {SPRING, FONT_SERIF, seg, springStep, useFilm, type ManifestBuilder} from '../../core';
import {emitShadowMoveEvent} from './moves';
import {SHADOW_COLORS} from './palette';

interface PlaqueProps {
  text: string;
  x: number;
  y: number;
  size?: number;
  direction?: 'horizontal' | 'vertical';
  startFrame: number;
  toFrame: number;
  enterFrames?: number;
}

function plaqueSize(text: string, size: number, direction: PlaqueProps['direction']) {
  const strip = Math.ceil(size * 1.42 + 31);
  const length = Math.ceil(Array.from(text).length * size * 1.12 + 48);
  return direction === 'vertical' ? {width: strip, height: length} : {width: length, height: strip};
}

export const OperaBannerPlaque: React.FC<PlaqueProps> = ({
  text,
  x,
  y,
  size = 58,
  direction = 'horizontal',
  startFrame,
  toFrame,
  enterFrames = 10,
}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const elapsedSec = Math.max(0, (frame - startFrame) / fps) * (10 / Math.max(4, enterFrames));
  const p = springStep(elapsedSec, SPRING.snappy);
  const exit = seg(frame, Math.max(startFrame + 1, toFrame - 6), toFrame);
  const opacity = Math.min(1, p * 2.2) * (1 - 0.85 * exit);
  const dims = plaqueSize(text, size, direction);
  const topY = y - 18 * (1 - p);

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: Number(topY.toFixed(2)),
        width: dims.width,
        height: dims.height,
        boxSizing: 'border-box',
        ...(opacity < 0.999 ? {opacity: Number(opacity.toFixed(3))} : {}),
        display: 'grid',
        placeItems: 'center',
        border: `3px solid ${SHADOW_COLORS.wood}`,
        outline: `1.5px solid ${SHADOW_COLORS.crimson}`,
        outlineOffset: -9,
        borderRadius: 3,
        background:
          'repeating-linear-gradient(82deg, #904b1714 0 1px, transparent 1px 5px), linear-gradient(180deg, #fae2a8f2 0%, #f1cb7ee8 100%)',
        boxShadow: '2px 6px 14px #2a100452, inset 0 0 18px #c47a2c26',
      }}
    >
      {/* Top hanging silk cords & carved wooden bar with brass finials */}
      <div
        style={{
          position: 'absolute',
          top: -16,
          left: '22%',
          width: 2,
          height: 14,
          background: SHADOW_COLORS.crimson,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -16,
          right: '22%',
          width: 2,
          height: 14,
          background: SHADOW_COLORS.crimson,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -8,
          left: -10,
          right: -10,
          height: 8,
          borderRadius: 4,
          background: SHADOW_COLORS.wood,
          border: `1.5px solid ${SHADOW_COLORS.brass}`,
        }}
      />
      <div
        style={{
          fontFamily: FONT_SERIF,
          fontSize: size,
          fontWeight: 800,
          lineHeight: 1.15,
          color: SHADOW_COLORS.ink,
          whiteSpace: 'nowrap',
          letterSpacing: '0.04em',
          writingMode: direction === 'vertical' ? 'vertical-rl' : undefined,
          textShadow: '0 1px 0 #fff7dc80',
        }}
      >
        {text}
      </div>
      {/* Tiny vermilion seal stamp ("朱印") */}
      <div
        style={{
          position: 'absolute',
          right: 13,
          bottom: 13,
          width: 11,
          height: 11,
          borderRadius: 1,
          border: `1.5px solid ${SHADOW_COLORS.crimson}`,
          background: '#b91c1c30',
        }}
      />
    </div>
  );
};

export function emitShadowTextEvents(
  manifest: ManifestBuilder,
  options: PlaqueProps & {
    id: string;
    sound?: 'wood_clack' | 'gong_hit' | 'none';
    pan?: number;
    stageScale?: number;
    stageTop?: number;
  }
): void {
  const {
    id,
    text,
    x,
    y,
    size = 58,
    direction = 'horizontal',
    startFrame,
    toFrame,
    enterFrames = 10,
    sound = 'wood_clack',
    pan,
    stageScale = 1,
    stageTop = 0,
  } = options;
  const {width, height} = plaqueSize(text, size, direction);
  const seated = Math.min(toFrame, startFrame + enterFrames);
  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    writeEndFrame: seated,
    toFrame,
    fontSize: stageScale === 1 ? size : Math.round(size * stageScale),
    box: [
      x * stageScale,
      stageTop + y * stageScale,
      (x + width) * stageScale,
      stageTop + (y + height) * stageScale,
    ],
  });
  if (sound !== 'none') emitShadowMoveEvent(manifest, sound, seated, pan);
}
