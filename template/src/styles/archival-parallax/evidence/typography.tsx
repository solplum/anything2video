import React from 'react';
import {
  easeInOutCubic, FONT_MONO, FONT_SERIF, seg, useFilm,
  type ManifestBuilder, type TextBlock,
} from '../../../core';
import {DOSSIER_COLORS as C} from './palette';

type DossierTextProps = {
  text: string;
  x: number;
  y: number;
  size: number;
  startFrame: number;
  endFrame: number;
  toFrame?: number;
};

export function emitDossierTextEvents(
  manifest: ManifestBuilder,
  block: TextBlock & {sound?: 'marker_sweep' | 'typewriter_clack' | 'none'; pan?: number},
): void {
  const {sound = 'none', pan = 0, ...text} = block;
  manifest.text(text);
  if (sound !== 'none') manifest.event({frame: text.fromFrame, type: sound, pan, gain: 0.58});
}

export const QuoteHighlighter: React.FC<DossierTextProps> = ({
  text, x, y, size, startFrame, endFrame, toFrame = Infinity,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const progress = easeInOutCubic(seg(frame, startFrame, endFrame));
  return (
    <div style={{
      position: 'absolute', left: x, top: y, color: C.ink, fontFamily: FONT_SERIF,
      fontWeight: 700, fontSize: size, lineHeight: 1.32, whiteSpace: 'nowrap',
      clipPath: `inset(0 ${100 * (1 - progress)}% 0 0)`,
    }}>
      <span aria-hidden="true" style={{
        position: 'absolute', inset: '43% 0 7%', background: C.highlighter,
        clipPath: 'polygon(0 16%, 98% 0, 100% 18%, 99% 92%, 1% 100%)',
      }} />
      <span style={{position: 'relative'}}>{text}</span>
    </div>
  );
};

export const TypewriterCaption: React.FC<DossierTextProps> = ({
  text, x, y, size, startFrame, endFrame, toFrame = Infinity,
}) => {
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const glyphs = Array.from(text);
  const visible = Math.floor(seg(frame, startFrame, endFrame) * glyphs.length);
  return (
    <div style={{
      position: 'absolute', left: x, top: y, whiteSpace: 'nowrap',
      color: C.ink, fontFamily: FONT_MONO, fontSize: size, fontWeight: 600,
      lineHeight: 1.25, textShadow: '0.45px 0 rgba(45,36,29,0.4)',
    }}>
      {glyphs.slice(0, visible).join('')}
    </div>
  );
};
