import React from 'react';
import {easeOutCubic, FONT_MONO, FONT_SERIF, seg, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
import {emitArchivalMoveEvents, type ArchivalBounds, type ArchivalFrameSpan, type ArchivalMoveSound} from './moves';
import {ARCHIVAL_COLORS as C} from './palette';

export type ArchivalTextSound = Exclude<ArchivalMoveSound, 'archival_swell'> | 'none';
export type ArchivalTextBlock = TextBlock & {sound?: ArchivalTextSound; pan?: number};

export function emitArchivalTextEvents(manifest: ManifestBuilder, block: ArchivalTextBlock): void {
  const {sound = 'none', pan, ...text} = block;
  manifest.text(text);
  if (sound !== 'none') emitArchivalMoveEvents(manifest, [{type: sound, frame: text.fromFrame, pan: pan ?? 0}]);
}

type LetteringProps = Pick<ArchivalBounds, 'x' | 'y' | 'width'> & ArchivalFrameSpan & {
  fontSize?: number;
  toFrame?: number;
};

export type ArchivalPlaqueProps = LetteringProps & {
  title: string;
  date?: string;
  dateFontSize?: number;
  finish?: 'lacquer' | 'vellum';
  seal?: 'vertical' | 'horizontal';
};

export function ArchivalPlaque({
  x, y, width, title, date, fontSize = 64, dateFontSize = 40, finish = 'lacquer', seal,
  startFrame, endFrame, toFrame = Infinity,
}: ArchivalPlaqueProps) {
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  const sealIn = easeOutCubic(seg(frame, startFrame + (endFrame - startFrame) * 0.52, endFrame));
  const vellum = finish === 'vellum';
  const vertical = seal === 'vertical';
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, padding: '16px 24px 18px',
      paddingRight: seal ? (vertical ? 70 : 102) : 24, boxSizing: 'border-box',
      color: vellum ? C.ink : C.parchment, fontFamily: FONT_SERIF,
      background: vellum
        ? `radial-gradient(ellipse at 20% 10%, ${C.parchment}, ${C.vellum} 83%, #ad8659)`
        : `linear-gradient(135deg, #3b2a1c, ${C.obsidian} 58%, ${C.void})`,
      border: `2px solid ${vellum ? '#a97c3d' : C.gold}`,
      boxShadow: 'inset 0 0 0 4px #b98c5833, 0 9px 22px #150e0ab0',
      opacity: p, clipPath: `inset(0 ${100 * (1 - p)}% 0 0)`,
    }}>
      <div style={{fontSize: Math.max(40, fontSize), lineHeight: 1.16, fontWeight: 700, overflowWrap: 'anywhere'}}>
        {title}
      </div>
      {date && <div style={{
        marginTop: 7, fontFamily: FONT_MONO, fontSize: Math.max(40, dateFontSize), lineHeight: 1.18,
        color: vellum ? '#604224' : '#e0b978', overflowWrap: 'anywhere',
      }}>{date}</div>}
      {seal && <div aria-hidden="true" style={{
        position: 'absolute', top: vertical ? 13 : 'auto', bottom: vertical ? 'auto' : 14, right: 13,
        width: vertical ? 37 : 69, height: vertical ? 59 : 33,
        background: `repeating-linear-gradient(${vertical ? 0 : 90}deg, #eabd765e 0 2px, transparent 2px 10px), ${C.vermilion}`,
        border: `2px solid ${C.vermilion}`,
        boxShadow: 'inset 0 0 0 2px #deac64, inset 0 0 0 5px #912b20',
        clipPath: 'polygon(2% 3%, 30% 0%, 65% 3%, 99% 1%, 100% 42%, 98% 64%, 100% 98%, 54% 100%, 24% 97%, 0% 100%)',
        opacity: sealIn, transform: `scale(${1.26 - 0.26 * sealIn}) rotate(${vertical ? -3 : 2}deg)`,
      }} />}
    </div>
  );
}

export type ArchivalQuoteStripProps = LetteringProps & {text: string; layout?: 'strip' | 'boxed'};

export function ArchivalQuoteStrip({
  x, y, width, text, layout = 'strip', fontSize = 50, startFrame, endFrame, toFrame = Infinity,
}: ArchivalQuoteStripProps) {
  const {frame} = useFilm();
  if (frame < startFrame || frame > toFrame) return null;
  const p = easeOutCubic(seg(frame, startFrame, endFrame));
  const boxed = layout === 'boxed';
  return (
    <div style={{
      position: 'absolute', left: x, top: y, width, boxSizing: 'border-box',
      padding: boxed ? '20px 25px' : '11px 23px', border: boxed ? '1px solid #b69568' : undefined,
      borderLeft: `6px solid ${C.vermilion}`,
      background: `linear-gradient(104deg, ${C.parchment}, ${C.vellum})`, color: C.ink,
      boxShadow: '0 6px 17px #170e098c, inset 0 -1px 0 #a9814f55',
      fontFamily: FONT_SERIF, fontSize: Math.max(40, fontSize), lineHeight: 1.24, overflowWrap: 'anywhere',
      opacity: p, clipPath: `inset(0 ${100 * (1 - p)}% 0 0)`,
    }}>
      {text}
    </div>
  );
}
