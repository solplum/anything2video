import React from 'react';
import {easeOutCubic, FONT_MONO, seg, springStep, SPRING, useFilm, type ManifestBuilder, type TextBlock} from '../../core';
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
      else if (/^\d/.test(token)) color = '#ffb870';
      else if (/\b(?:await|async|const|let|return|function|import|from|new|export|if|else|for|def|class|true|false|null)\b/.test(token)) color = C.indigo;
      else color = C.cyan;
    }
    return <span key={i} style={{color}}>{shown}</span>;
  })}</>;
}

export const CodeStreamWindow: React.FC<GlassBounds & {
  lines: readonly CodeStreamLine[];
  selectedLine?: number;
  title?: string;
  size?: number;
  startFrame?: number;
  endFrame?: number;
  depth?: number;
  impactFrames?: readonly number[];
  packetArrivalFrames?: readonly number[];
}> = ({lines, selectedLine, size = 42, title, ...window}) => {
  const {frame} = useFilm();
  const activeIdx = selectedLine ?? lines.reduce(
    (best, ln, idx) => (frame >= ln.startFrame ? idx : best),
    -1,
  );
  return (
    <FloatingGlassWindow {...window} title={title}>
      <div style={{
        position: 'absolute', inset: 0, boxSizing: 'border-box', padding: '22px 26px',
        fontFamily: FONT_MONO, fontSize: size, lineHeight: 1.38, background: 'rgba(8, 13, 26, 0.52)',
        whiteSpace: 'pre', overflow: 'hidden',
      }}>
        {lines.map(({text, startFrame, endFrame}, index) => {
          if (frame < startFrame) return null;
          const raw = seg(frame, startFrame, endFrame);
          const eased = 0.28 * raw + 0.72 * easeOutCubic(raw);
          const visible = Math.floor(Array.from(text).length * eased);
          const rowSpring = springStep((frame - startFrame) / 30, SPRING.snappy);
          const isCurrent = index === activeIdx;
          const selected = index === selectedLine;
          const blinkOn = !selected && (frame < endFrame || Math.sin(frame * 0.24) > 0);
          return (
            <div key={index} style={{
              display: 'flex', gap: 20, minHeight: '1.38em',
              borderRadius: 8, padding: '0 8px',
              background: isCurrent ? 'rgba(76, 228, 246, 0.08)' : 'transparent',
              boxShadow: selected ? 'inset 4px 0 ' + C.cyan + ', inset 0 0 0 2px ' + C.cyan : undefined,
              transform: `translateY(${((1 - rowSpring) * 10).toFixed(1)}px)`,
              opacity: Math.min(1, 0.35 + rowSpring * 0.65),
            }}>
              <span aria-hidden="true" style={{color: isCurrent ? C.cyan : C.muted, width: '2ch', textAlign: 'right', flexShrink: 0}}>
                {index + 1}
              </span>
              <span>
                <GlassCodeLine text={text} visible={visible} />
                {isCurrent && blinkOn && <span aria-hidden="true" style={{
                  display: 'inline-block', background: C.cyan, width: 3.5, height: '0.84em',
                  marginLeft: 4, verticalAlign: 'text-bottom',
                  boxShadow: `0 0 8px ${C.cyan}`,
                }} />}
              </span>
            </div>
          );
        })}
      </div>
    </FloatingGlassWindow>
  );
};
