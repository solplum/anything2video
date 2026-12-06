import React from 'react';
import {clamp01, FONT_SERIF, seg, SPRING, springTo, useFilm, type ManifestBuilder} from '../../core';
import {POPUP_PALETTE} from './palette';

export interface PopUpBookPlateSpec {
  readonly id: string;
  readonly text: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly size?: number;
  readonly startFrame: number;
  readonly endFrame: number;
}

export function emitPopUpBookTextEvents(
  manifest: ManifestBuilder,
  {id, text, x, y, width, startFrame, endFrame, size = 48}: PopUpBookPlateSpec
): void {
  manifest.text({
    id,
    text,
    fromFrame: startFrame,
    toFrame: endFrame,
    writeEndFrame: startFrame,
    fontSize: size,
    box: [x + 26, y + 14, x + width - 26, y + 14 + Math.ceil(size * 1.24)],
  });
}

export const PopUpBookPlate: React.FC<PopUpBookPlateSpec> = ({
  text,
  x,
  y,
  width,
  startFrame,
  endFrame,
  size = 48,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > endFrame) return null;

  const pop = springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const fadeOut = endFrame - startFrame > 20 ? clamp01((endFrame - frame) / 6) : 1;

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        boxSizing: 'border-box',
        padding: '12px 26px',
        opacity: clamp01(seg(frame, startFrame, startFrame + 5)) * fadeOut,
        transform: `translateY(${((1 - pop) * 14).toFixed(1)}px) scale(${(0.95 + 0.05 * pop).toFixed(4)})`,
        transformOrigin: 'center bottom',
        background: `linear-gradient(180deg, ${POPUP_PALETTE.cream}, ${POPUP_PALETTE.parchment})`,
        color: POPUP_PALETTE.espressoInk,
        border: `3px solid ${POPUP_PALETTE.ochre}`,
        borderRadius: 6,
        boxShadow: '0 4px 0 #8a6432, 0 12px 26px rgba(32, 18, 10, 0.36), inset 0 0 0 2px rgba(214, 155, 58, 0.25)',
        fontFamily: FONT_SERIF,
        fontWeight: 700,
        fontSize: size,
        lineHeight: 1.22,
        whiteSpace: 'nowrap',
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 5,
          border: '1px dashed rgba(71, 49, 35, 0.3)',
          borderRadius: 3,
          pointerEvents: 'none',
        }}
      />
      {text}
    </div>
  );
};
