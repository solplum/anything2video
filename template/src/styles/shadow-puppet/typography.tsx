import React from 'react';
import {SPRING, fbm1, FONT_SERIF, seg, springStep, useFilm, type ManifestBuilder} from '../../core';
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
  text, x, y, size = 58, direction = 'horizontal', startFrame, toFrame, enterFrames = 10,
}) => {
  const {frame, fps = 30} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const elapsedSec = Math.max(0, (frame - startFrame) / fps) * (10 / Math.max(4, enterFrames));
  const p = springStep(elapsedSec, SPRING.snappy);
  const sway = 0.48 * fbm1(`plaque-${x}-${y}`, frame / 28, 2);
  const exit = seg(frame, Math.max(startFrame + 1, toFrame - 6), toFrame);
  const opacity = Math.min(1, p * 2.2) * (1 - 0.85 * exit);

  return (
    <div style={{
      position: 'absolute', left: x, top: y, ...plaqueSize(text, size, direction), boxSizing: 'border-box',
      transform: `translateY(${(-18 * (1 - p)).toFixed(2)}px) rotate(${sway.toFixed(2)}deg)`,
      opacity: Number(opacity.toFixed(3)),
      display: 'grid', placeItems: 'center',
      border: `3px solid ${SHADOW_COLORS.wood}`, outline: '1px solid #612a17', outlineOffset: -10,
      background: 'repeating-linear-gradient(82deg, #904b1714 0 1px, transparent 1px 5px), #f6d794e8',
      boxShadow: '2px 4px 10px #4a1e0840',
    }}>
      <div style={{
        fontFamily: FONT_SERIF, fontSize: size, fontWeight: 800, lineHeight: 1.15,
        color: SHADOW_COLORS.ink, whiteSpace: 'nowrap', letterSpacing: '0.04em',
        writingMode: direction === 'vertical' ? 'vertical-rl' : undefined,
      }}>{text}</div>
    </div>
  );
};

export function emitShadowTextEvents(manifest: ManifestBuilder, options: PlaqueProps & {
  id: string;
  sound?: 'wood_clack' | 'gong_hit' | 'none';
  pan?: number;
}): void {
  const {
    id, text, x, y, size = 58, direction = 'horizontal', startFrame, toFrame, enterFrames = 10,
    sound = 'wood_clack', pan,
  } = options;
  const {width, height} = plaqueSize(text, size, direction);
  const seated = Math.min(toFrame, startFrame + enterFrames);
  manifest.text({
    id, text, fromFrame: startFrame, writeEndFrame: seated, toFrame,
    fontSize: size, box: [x, y, x + width, y + height],
  });
  if (sound !== 'none') emitShadowMoveEvent(manifest, sound, seated, pan);
}
