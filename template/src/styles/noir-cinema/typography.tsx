import React from 'react';
import {FONT_SERIF, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
import {TUNABLES} from './tunables';
import {NOIR_COLORS as C} from './palette';

export function emitNoirTextEvents(
  manifest: ManifestBuilder,
  block: TextBlock & {sound?: 'projector_reel' | 'none'; pan?: number},
): void {
  const {sound = 'none', pan = 0, ...text} = block;
  manifest.text(text);
  if (sound !== 'none') manifest.event({frame: text.fromFrame, type: sound, pan, gain: 0.48});
}

export const SilentIntertitleCard: React.FC<{
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  size?: number;
  startFrame: number;
  toFrame?: number;
}> = ({text, x, y, width, height, size = 66, startFrame, toFrame = Infinity}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const {frameOpacity, ornamentOpacity, printGlow} = TUNABLES.intertitle;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        height,
        display: 'grid',
        placeItems: 'center',
        background: 'radial-gradient(ellipse at 50% 45%, #1a1a19 0%, #0d0d0d 72%, #060607 100%)',
        color: C.ivory,
        fontFamily: FONT_SERIF,
        fontSize: size,
        lineHeight: 1.25,
        fontWeight: 700,
        boxSizing: 'border-box',
        padding: '38px 7%',
        textAlign: 'center',
        textShadow: `0 0 4px rgba(245,243,238,${printGlow})`,
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <path d="M42 14H958V32H982V368H958V386H42V368H18V32H42Z"
          fill="none" stroke={C.warmMid} strokeOpacity={ornamentOpacity} strokeWidth={1} />
        <path d="M460 27H58V45H34V355H58V373H460 M540 27H942V45H966V355H942V373H540"
          fill="none" stroke={C.ivory} strokeOpacity={frameOpacity} strokeWidth={1.4} />
        <path d="M438 27H478L500 16 522 27 500 38 478 27 M522 27H562
          M438 373H478L500 362 522 373 500 384 478 373 M522 373H562"
          fill="none" stroke={C.silver} strokeOpacity={frameOpacity} strokeWidth={1.4} />
        <path d="M493 27l7-4 7 4-7 4Z M493 373l7-4 7 4-7 4Z" fill={C.ivory} />
      </svg>
      <span style={{position: 'relative', whiteSpace: 'pre-line'}}>{text}</span>
    </div>
  );
};
