import React from 'react';
import {useFilm} from './film';
import {FONT_SANS} from './text';

export interface SubtitleTheme {
  bandBg: string;
  borderTop?: string;
  textColor: string;
  accentColor: string;
  accent2Color?: string;
  accentTextColor?: string;
  accent2TextColor?: string;
  fontFamily?: string;
  fontWeight?: number | string;
  fontSize?: number;
  textShadow?: string;
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
  bandDecor?: React.ReactNode;
}

function pillTextColor(bg: string): string {
  const hex = bg.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!hex) return '#ffffff';
  const raw = hex[1];
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.56 ? '#18130e' : '#ffffff';
}

function renderStyledTokens(
  text: string,
  theme: SubtitleTheme
): React.ReactNode {
  const highlights = theme.highlights ?? [];
  const emphasis = theme.emphasis ?? [];
  if (highlights.length === 0 && emphasis.length === 0) return text;

  const entries: Array<{word: string; kind: 'A' | 'B' | 'em'}> = [
    ...highlights.map((h) => ({word: h.text, kind: h.role})),
    ...emphasis.map((w) => ({word: w, kind: 'em' as const})),
  ]
    .filter((e) => e.word.length > 0)
    .sort((a, b) => b.word.length - a.word.length);

  const nodes: React.ReactNode[] = [];
  let i = 0;
  let k = 0;
  while (i < text.length) {
    const match = entries.find((e) => text.startsWith(e.word, i));
    if (match) {
      if (match.kind === 'A' || match.kind === 'B') {
        const bg = match.kind === 'A' ? theme.accentColor : (theme.accent2Color ?? theme.accentColor);
        const fg =
          (match.kind === 'A' ? theme.accentTextColor : theme.accent2TextColor) ?? pillTextColor(bg);
        nodes.push(
          <span
            key={k++}
            style={{
              backgroundColor: bg,
              color: fg,
              textShadow: 'none',
              padding: '2px 12px',
              margin: '0 4px',
              borderRadius: 4,
              display: 'inline-block',
            }}
          >
            {match.word}
          </span>
        );
      } else {
        nodes.push(
          <span
            key={k++}
            style={{
              borderBottom: `5px solid ${theme.accentColor}`,
              paddingBottom: 2,
            }}
          >
            {match.word}
          </span>
        );
      }
      i += match.word.length;
    } else {
      let nextHit = text.length;
      for (const e of entries) {
        const idx = text.indexOf(e.word, i + 1);
        if (idx >= 0 && idx < nextHit) nextHit = idx;
      }
      nodes.push(text.slice(i, nextHit));
      i = nextHit;
    }
  }
  return nodes;
}

export const Subtitles: React.FC<{theme: SubtitleTheme}> = ({theme}) => {
  const {frame, time, noSubtitles} = useFilm();
  if (noSubtitles) return null;

  const cue = time.cueAt(frame);
  const fontSize = Math.max(56, theme.fontSize ?? 58);

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 910,
        width: 1920,
        height: 170,
        background: theme.bandBg,
        borderTop: theme.borderTop,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 84px',
        boxSizing: 'border-box',
        pointerEvents: 'none',
        overflow: 'hidden',
      }}
    >
      {theme.bandDecor}
      {cue ? (
        <div
          style={{
            position: 'relative',
            fontFamily: theme.fontFamily ?? FONT_SANS,
            fontWeight: theme.fontWeight ?? 700,
            fontSize,
            lineHeight: 1.25,
            color: theme.textColor,
            textAlign: 'center',
            whiteSpace: 'nowrap',
            letterSpacing: '0.02em',
            textShadow: theme.textShadow,
          }}
        >
          {renderStyledTokens(cue.text, theme)}
        </div>
      ) : null}
    </div>
  );
};
