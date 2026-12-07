import React from 'react';
import {aspectFromDimensions, type AspectSpec} from './aspect';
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

export function pillTextColor(background: string): string {
  const color = background.trim();
  const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(color);
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(color);
  let channels: number[];
  if (hex) {
    const full = hex[1].length === 3 ? [...hex[1]].map((c) => c + c).join('') : hex[1];
    channels = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
  } else if (rgb && rgb.slice(1).every((n) => Number(n) <= 255)) {
    channels = rgb.slice(1).map(Number);
  } else {
    const unresolved = () => new Error(`Specify an explicit accent text color for "${background}"`);
    if (typeof document === 'undefined' || /var\(|currentcolor/i.test(color)) throw unresolved();
    // Transparent sentinel also detects unsupported CSS assignments (canvas leaves its old fillStyle intact).
    const ctx = document.createElement('canvas').getContext('2d')!;
    ctx.fillStyle = 'transparent';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
    if (alpha !== 255) throw unresolved();
    channels = [r, g, b];
  }
  const luminance = (values: number[]) =>
    values.reduce((sum, channel, i) => {
      const v = channel / 255;
      return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    }, 0);
  const lum = luminance(channels);
  const dark = luminance([24, 19, 14]);
  const darkContrast = (Math.max(lum, dark) + 0.05) / (Math.min(lum, dark) + 0.05);
  return darkContrast >= 1.05 / (lum + 0.05) ? '#18130e' : '#ffffff';
}

type Role = 'A' | 'B' | 'em' | 'plain';
type Token = {text: string; role: Role};
const segments = new Intl.Segmenter(undefined, {granularity: 'grapheme'});
const isPill = (role: Role) => role === 'A' || role === 'B';

function tokenize(text: string, highlights: SubtitleTheme['highlights'] = [], emphasis: string[] = []): Token[] {
  const words = [...highlights, ...emphasis.map((word) => ({text: word, role: 'em' as const}))]
    .filter((entry) => entry.text)
    .sort((a, b) => b.text.length - a.text.length);
  const tokens: Token[] = [];
  for (let i = 0; i < text.length; ) {
    const hit = words.find((entry) => text.startsWith(entry.text, i));
    if (hit) {
      tokens.push(hit);
      i += hit.text.length;
    } else {
      let end = text.length;
      for (const word of words) {
        const at = text.indexOf(word.text, i + 1);
        if (at >= 0) end = Math.min(end, at);
      }
      tokens.push({text: text.slice(i, end), role: 'plain'});
      i = end;
    }
  }
  return tokens;
}

export function layoutSubtitle(
  text: string,
  highlights: SubtitleTheme['highlights'],
  emphasis: SubtitleTheme['emphasis'],
  measure: (text: string) => number,
  maxWidth = 1752
): Token[][] {
  return layoutTokens(tokenize(text, highlights, emphasis), measure, maxWidth);
}

function rowWidth(row: Token[], measure: (text: string) => number): number {
  return row.reduce((sum, token) => sum + measure(token.text) + (isPill(token.role) ? 32 : 0), 0);
}

function layoutTokens(tokens: Token[], measure: (text: string) => number, maxWidth: number): Token[][] {
  const widths = new Map<string, number>();
  const measureCached = (text: string) => {
    let w = widths.get(text);
    if (w === undefined) {
      w = measure(text);
      widths.set(text, w);
    }
    return w;
  };
  const width = (row: Token[]) => rowWidth(row, measureCached);
  if (width(tokens) <= maxWidth) return [tokens];

  // Prefer a break between whole words/pills. Allow a grapheme break when the two rows need it.
  let best: Token[][] | undefined;
  let bestCost = Infinity;
  for (const [i, token] of tokens.entries()) {
    for (const {index} of segments.segment(token.text)) {
      if (!i && !index) continue;
      const left = tokens.slice(0, i);
      if (index) left.push({...token, text: token.text.slice(0, index)});
      const right = [{...token, text: token.text.slice(index)}, ...tokens.slice(i + 1)];
      const a = width(left),
        b = width(right);
      if (Math.max(a, b) > maxWidth) continue;
      const splitWord =
        index > 0 &&
        (token.role !== 'plain' ||
          (/[\p{Script=Latin}\d]$/u.test(token.text.slice(0, index)) &&
            /^[\p{Script=Latin}\d]/u.test(token.text.slice(index))));
      const cost = (splitWord ? maxWidth : 0) + Math.abs(a - b);
      if (cost < bestCost) {
        bestCost = cost;
        best = [left, right];
      }
    }
  }
  if (!best) throw new Error(`Subtitle cannot fit in two rows of ${maxWidth}px: "${tokens.map((token) => token.text).join('')}"`);
  return best;
}

function Caption({text, theme, spec}: {text: string; theme: SubtitleTheme; spec: AspectSpec}) {
  const {subtitleContentWidth: contentWidth, maxTwoRowSubtitleFontSize} = spec;
  const size = Math.max(spec.minSubtitleFontSize, theme.fontSize ?? (spec.aspect === '16:9' ? 58 : spec.minSubtitleFontSize));
  if (!Number.isFinite(size)) throw new Error('Subtitle font size must be finite');
  const weight = theme.fontWeight ?? 700;
  const family = theme.fontFamily ?? FONT_SANS;
  // Theme wrappers recreate their arrays while seeking. Key the layout by their values.
  const decorations = JSON.stringify([theme.highlights ?? [], theme.emphasis ?? []]);
  const {rows, renderSize} = React.useMemo(() => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    const setMeasureSize = (fontSize: number) => {
      ctx.font = `${weight} ${fontSize}px ${family}`;
      ctx.letterSpacing = `${fontSize * 0.02}px`;
    };
    const measure = (s: string) => ctx.measureText(s).width;
    const [highlights, emphasis] = JSON.parse(decorations);
    const tokens = tokenize(text, highlights, emphasis);
    const twoRowSize = Math.min(size, maxTwoRowSubtitleFontSize);
    let layoutSize = size;
    setMeasureSize(layoutSize);
    if (spec.aspect === '9:16' && twoRowSize < size && rowWidth(tokens, measure) > contentWidth) {
      layoutSize = twoRowSize;
      setMeasureSize(layoutSize);
    }
    const rows = layoutTokens(tokens, measure, contentWidth);
    return {rows, renderSize: rows.length > 1 ? twoRowSize : layoutSize};
  }, [text, size, weight, family, decorations, spec.aspect, contentWidth, maxTwoRowSubtitleFontSize]);

  const caption = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    const el = caption.current!;
    if (el.offsetHeight > el.parentElement!.clientHeight || el.scrollWidth > contentWidth)
      throw new Error(`Subtitle exceeds its ${contentWidth}×${spec.subtitleHeight} content box: "${text}"`);
  }, [rows, theme.borderTop, contentWidth, spec.subtitleHeight, text]);

  return (
    <div
      ref={caption}
      style={{
        position: 'relative',
        width: contentWidth,
        fontFamily: family,
        fontWeight: weight,
        fontSize: renderSize,
        lineHeight: 1.25,
        letterSpacing: '0.02em',
        color: theme.textColor,
        textShadow: theme.textShadow,
      }}
    >
      {rows.map((row, i) => (
        <div key={i} style={{display: 'flex', alignItems: 'center', justifyContent: 'center', whiteSpace: 'pre'}}>
          {row.map(({text: word, role}, j) => {
            let style: React.CSSProperties = {flexShrink: 0};
            if (isPill(role)) {
              const bg = role === 'A' ? theme.accentColor : (theme.accent2Color ?? theme.accentColor);
              const fg = role === 'A' ? theme.accentTextColor : theme.accent2TextColor;
              style = {
                ...style,
                backgroundColor: bg,
                color: fg ?? pillTextColor(bg),
                textShadow: 'none',
                padding: '2px 12px',
                margin: '0 4px',
                borderRadius: 4,
              };
            } else if (role === 'em') {
              style.borderBottom = `5px solid ${theme.accentColor}`;
              style.paddingBottom = 2;
            }
            return (
              <span key={j} style={style}>
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export const Subtitles: React.FC<{theme: SubtitleTheme}> = ({theme}) => {
  const {frame, time, noSubtitles, subtitleMode, width, height} = useFilm();
  if (noSubtitles || subtitleMode === 'none') return null;
  const spec = aspectFromDimensions(width, height);
  const cue = time.cueAt(frame);
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: spec.subtitleTop,
        width,
        height: spec.subtitleHeight,
        background: theme.bandBg,
        borderTop: theme.borderTop,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `0 ${spec.subtitlePaddingX}px`,
        boxSizing: 'border-box',
        pointerEvents: 'none',
      }}
    >
      {theme.bandDecor}
      {cue && <Caption text={cue.text} theme={theme} spec={spec} />}
    </div>
  );
};
