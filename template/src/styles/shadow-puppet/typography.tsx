import React from 'react';
import {easeOutCubic, FONT_SERIF, seg, useFilm, type ManifestBuilder} from '../../core';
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
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const p = easeOutCubic(seg(frame, startFrame, Math.min(toFrame, startFrame + enterFrames)));

  return (
    <div style={{
      position: 'absolute', left: x, top: y, ...plaqueSize(text, size, direction), boxSizing: 'border-box',
      transform: `translateY(${-16 * (1 - p)}px)`, opacity: p,
      display: 'grid', placeItems: 'center',
      border: `3px solid ${SHADOW_COLORS.wood}`, outline: '1px solid #612a17', outlineOffset: -10,
      background: 'repeating-linear-gradient(82deg, #904b1710 0 1px, transparent 1px 5px), #f5d38cdd',
      boxShadow: '3px 5px 8px #33150655',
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
