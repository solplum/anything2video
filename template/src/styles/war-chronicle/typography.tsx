import React from 'react';
import {clamp01, EASE, FONT_MONO, FONT_SERIF, seg, SPRING, springTo, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
import {CHRONICLE_COLORS as C} from './palette';
import {TUNABLES} from './tunables';

const T = TUNABLES.typography;

export type ChronicleLabelProps = {
  text: string;
  x: number;
  y: number;
  fontSize?: number;
  face?: 'serif' | 'mono';
  variant?: 'parchment' | 'lacquer';
  anchor?: 'left' | 'center' | 'right';
  reveal?: 'clip' | 'fade';
  startFrame?: number;
  endFrame?: number;
  toFrame?: number;
  topSafe?: number;
};

export type ChronicleTextBlock = TextBlock & {sound?: 'none' | 'map_unroll'; pan?: number};

export function emitChronicleTextEvents(manifest: ManifestBuilder, block: ChronicleTextBlock): void {
  const {sound = 'none', pan = 0, ...text} = block;
  manifest.text(text);
  if (sound !== 'none') manifest.event({type: sound, frame: text.fromFrame, gain: 0.52, pan});
}

const anchors = {left: '0', center: '-50%', right: '-100%'};

export const ChronicleLabel: React.FC<ChronicleLabelProps> = ({
  text, x, y, fontSize = T.defaultSize, face = 'serif', variant = 'parchment', anchor = 'left',
  reveal = 'clip', startFrame = 1, endFrame = startFrame, toFrame = Infinity, topSafe = 78,
}) => {
  const {frame, safeBottom = 910} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  if (!Number.isFinite(fontSize)) throw new Error('ChronicleLabel fontSize must be finite');
  const raw = seg(frame, startFrame, endFrame);
  const p = EASE.emphasizedDecel(raw);
  const settle = startFrame === endFrame ? 1 : springTo(frame, startFrame, 0, 1, SPRING.snappy);
  const exitRatio = Number.isFinite(toFrame) && toFrame - endFrame > 14 ? clamp01((toFrame - frame) / 6) : 1;
  const estHeight = Math.max(1, fontSize) * 1.17 + 16;
  const bottomEdgeFade = clamp01((safeBottom - (y + estHeight) - 4) / 36);
  const topEdgeFade = clamp01((y - topSafe) / 16);
  const edgeFade = bottomEdgeFade * topEdgeFade;
  if (edgeFade <= 0.002) return null;
  const revealClip = `inset(0 ${100 * (1 - clamp01(p * 1.15))}% 0 0)`;
  const lacquer = variant === 'lacquer';
  return <div style={{
    position: 'absolute', left: x, top: y,
    transform: `translateX(${anchors[anchor]}) translateY(${(1 - settle) * 9}px) scale(${0.93 + 0.07 * settle})`,
    transformOrigin: `${anchor === 'right' ? 'right' : anchor === 'center' ? 'center' : 'left'} center`,
    display: 'inline-flex', alignItems: 'center', whiteSpace: 'nowrap',
    boxSizing: 'border-box', padding: `6px ${T.labelPadding}px`, gap: 10, lineHeight: 1.17,
    fontFamily: face === 'mono' ? FONT_MONO : FONT_SERIF, fontWeight: 700, fontSize: Math.max(1, fontSize),
    fontVariantNumeric: 'tabular-nums',
    WebkitTextStroke: lacquer ? undefined : `${T.paperHaloWidth}px ${C.paper}`,
    paintOrder: 'stroke fill',
    color: lacquer ? C.paper : C.ink,
    background: lacquer ? 'linear-gradient(155deg, #9d3929, #561f1a)' : `linear-gradient(115deg, #fbefcf, #e7d5adf2)`,
    border: `1.5px solid ${lacquer ? C.bronze : C.ridgeInk}`,
    boxShadow: `inset 0 0 0 3px ${lacquer ? '#b886354e' : '#ae99735c'}, 2px 2px 0 #261e1747`,
    clipPath: reveal === 'clip' ? revealClip : undefined,
    opacity: (reveal === 'fade' ? clamp01(p * 1.25) : 1) * exitRatio * edgeFade, pointerEvents: 'none',
  }}>
    <span aria-hidden="true" style={{
      width: 7, height: 7, outline: `1px solid ${lacquer ? C.bronze : C.ridgeInk}`, outlineOffset: 2,
      background: lacquer ? C.paper : C.crimson, transform: 'rotate(45deg)', flexShrink: 0,
    }} />
    {text}
  </div>;
};
