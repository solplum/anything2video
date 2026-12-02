import React from 'react';
import {FONT_MONO, seg, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
import {GLASS_COLORS as C} from './palette';
import {FloatingGlassWindow, type GlassBounds} from './moves';

export type CodeStreamLine = {text: string; startFrame: number; endFrame: number};

export function emitGlassTextEvents(
  manifest: ManifestBuilder,
  block: TextBlock & {sound?: 'code_type' | 'none'; pan?: number},
): void {
  const {sound = 'none', pan = 0, ...text} = block;
  manifest.text(text);
  if (sound !== 'none') manifest.event({frame: text.fromFrame, type: sound, pan, gain: 0.51});
}

const tokenPattern = /(\/\/.*|#.*|"[^"]*"|'[^']*'|`[^`]*`|\b(?:await|async|const|let|return|function|import|from|new|export|if|else|for|def|class|true|false|null)\b|\b\d+(?:\.\d+)?\b|[A-Za-z_$][\w$]*(?=\s*\())/g;

export function GlassCodeLine({text, visible = Infinity}: {text: string; visible?: number}) {
  let used = 0;
  return <>{text.split(tokenPattern).map((token, i) => {
    const part = Array.from(token);
    const shown = part.slice(0, Math.max(0, visible - used)).join('');
    used += part.length;
    if (!shown) return null;
    let color: string = C.ink;
    if (i % 2) {
      if (/^(\/\/|#)/.test(token)) color = C.muted;
      else if (/^["'`]/.test(token)) color = C.mint;
      else if (/^\d/.test(token)) color = '#f6c38e';
      else if (/\b(?:await|async|const|let|return|function|import|from|new|export|if|else|for|def|class|true|false|null)\b/.test(token)) color = C.indigo;
      else color = C.cyan;
    }
    return <span key={i} style={{color}}>{shown}</span>;
  })}</>;
}

export const CodeStreamWindow: React.FC<GlassBounds & {
  lines: readonly CodeStreamLine[];
  title?: string;
  size?: number;
  startFrame?: number;
  endFrame?: number;
  depth?: number;
}> = ({lines, size = 42, title, ...window}) => {
  const {frame} = useFilm();
  return (
    <FloatingGlassWindow {...window} title={title}>
      <div style={{
        position: 'absolute', inset: 0, boxSizing: 'border-box', padding: '22px 26px',
        fontFamily: FONT_MONO, fontSize: size, lineHeight: 1.38, background: '#080d1a82',
        whiteSpace: 'pre', overflow: 'hidden',
      }}>
        {lines.map(({text, startFrame, endFrame}, index) => {
          if (frame < startFrame) return null;
          const visible = Math.floor(Array.from(text).length * seg(frame, startFrame, endFrame));
          return (
            <div key={index} style={{display: 'flex', gap: 20, minHeight: '1.38em'}}>
              <span aria-hidden="true" style={{color: C.muted, width: '2ch', textAlign: 'right', flexShrink: 0}}>
                {index + 1}
              </span>
              <span>
                <GlassCodeLine text={text} visible={visible} />
                {frame < endFrame && <span aria-hidden="true" style={{
                  display: 'inline-block', background: C.cyan, width: 3, height: '0.82em', marginLeft: 3,
                }} />}
              </span>
            </div>
          );
        })}
      </div>
    </FloatingGlassWindow>
  );
};
