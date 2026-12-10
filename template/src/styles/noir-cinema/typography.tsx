import React from 'react';
import {FONT_SERIF, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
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
        background: 'radial-gradient(ellipse at 50% 45%, #232328 0%, #0d0d10 72%, #060608 100%)',
        color: C.ivory,
        fontFamily: FONT_SERIF,
        fontSize: size,
        lineHeight: 1.25,
        fontWeight: 700,
        boxSizing: 'border-box',
        padding: '38px 7%',
        textAlign: 'center',
        textShadow: '0 2px 16px rgba(244, 240, 231, 0.25)',
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 1000 400" preserveAspectRatio="none" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
        <path
          d="M47 16H953L980 44V356L953 384H47L20 356V44Z M63 30H937L964 56V344L937 370H63L36 344V56Z"
          fill="none"
          stroke={C.ivory}
          strokeOpacity={0.78}
          strokeWidth={1.6}
        />
        <path
          d="M20 71H83V16 M917 16V71H980 M20 329H83V384 M917 384V329H980
             M452 30L500 5 548 30 500 49Z M452 370L500 351 548 370 500 395Z"
          fill="none"
          stroke={C.warmMid}
          strokeWidth={1.8}
        />
        <path d="M489 30l11-8 11 8-11 8Z M489 370l11-8 11 8-11 8Z" fill={C.ivory} />
      </svg>
      <span style={{position: 'relative', whiteSpace: 'pre-line'}}>{text}</span>
    </div>
  );
};
