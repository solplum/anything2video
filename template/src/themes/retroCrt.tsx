import React from 'react';
import {clamp01, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#060d08',
  ink: '#d9fce3',
  muted: '#86efac',
  accent: '#4ade80',
  accent2: '#fbbf24',
  accent3: '#22d3ee',
};

const TypedLine: React.FC<{text: string; visibleCount: number}> = ({text, visibleCount}) => {
  const chars = Array.from(text);
  const shown = Math.max(0, Math.min(chars.length, visibleCount));
  if (shown >= chars.length) return <>{text}</>;
  return (
    <>
      {chars.slice(0, shown).join('')}
      <span style={{opacity: 0}}>{chars.slice(shown).join('')}</span>
    </>
  );
};

const renderTypedRows = (rows: string[], p: number) => {
  const lengths = rows.map((r) => Array.from(r).length);
  const total = Math.max(1, lengths.reduce((s, n) => s + n, 0));
  let remaining = Math.min(total, Math.max(1, Math.ceil(total * clamp01(p))));
  return rows.map((row, idx) => {
    const take = Math.min(lengths[idx], remaining);
    remaining -= take;
    return (
      <div key={idx}>
        <TypedLine text={row} visibleCount={take} />
      </div>
    );
  });
};

export const retroCrtTheme: Theme = {
  id: 'retro-crt',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 50% 48%, #0a1b10 0%, #060d08 72%, #030704 100%)', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: 'repeating-linear-gradient(to bottom, rgba(74,222,128,0.04) 0px, rgba(74,222,128,0.04) 1px, transparent 1px, transparent 4px)',
          pointerEvents: 'none',
        }}
      />
    </div>
  ),

  PostOverlay: () => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 88% at 50% 48%, transparent 64%, rgba(0,0,0,0.62) 100%)',
        border: '10px solid #13261a',
        boxSizing: 'border-box',
      }}
    />
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 42, align = 'left', color = PALETTE.accent, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 5) / 10);
    if (p <= 0) return null;
    const fs = fitSize(text, maxW * 0.96, size, Math.max(18, size * 0.52), 1, 1.5);
    const chars = Array.from(text);
    const shown = Math.min(chars.length, Math.max(1, Math.ceil(chars.length * p)));
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: 1.2,
          letterSpacing: 1.5,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
          textShadow: '0 0 12px rgba(74,222,128,0.45)',
          transform: align === 'center' ? 'translateX(-50%)' : undefined,
        }}
      >
        <TypedLine text={text} visibleCount={shown} />
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.48, singleLine = false}) => {
    const p = clamp01((N - f0 - delay + 4) / 10);
    if (p <= 0) return null;
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    const singleChars = Array.from(text);
    const singleShown = Math.min(singleChars.length, Math.max(1, Math.ceil(singleChars.length * p)));
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: singleLine ? undefined : maxW,
          maxWidth: maxW,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: fs,
          lineHeight,
          color,
          textAlign: align,
          whiteSpace: singleLine ? 'nowrap' : 'normal',
          wordBreak: 'break-word',
          textShadow: '0 0 8px rgba(74,222,128,0.22)',
          transform: align === 'center' ? 'translateX(-50%)' : undefined,
        }}
      >
        {singleLine ? <TypedLine text={text} visibleCount={singleShown} /> : renderTypedRows(rows, p)}
      </div>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, children}) => {
    const p = clamp01((N - f0 - delay + 2) / 12);
    if (p <= 0) return null;
    const borderCol = highlight ? accentColor : 'rgba(74,222,128,0.48)';
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: 4,
          background: 'rgba(10,28,16,0.82)',
          border: `1.5px solid ${borderCol}`,
          boxShadow: highlight ? `0 0 18px rgba(74,222,128,0.16), inset 0 0 18px rgba(74,222,128,0.06)` : 'inset 0 0 14px rgba(74,222,128,0.04)',
          opacity: easeOutCubic(p),
          boxSizing: 'border-box',
        }}
      >
        <div style={{position: 'absolute', left: -1, top: -1, width: 10, height: 10, borderTop: `2.5px solid ${borderCol}`, borderLeft: `2.5px solid ${borderCol}`}} />
        <div style={{position: 'absolute', right: -1, bottom: -1, width: 10, height: 10, borderBottom: `2.5px solid ${borderCol}`, borderRight: `2.5px solid ${borderCol}`}} />
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 16, color = PALETTE.accent, arrow = true}) => {
    const p = clamp01((N - f0 - delay) / dur);
    if (p <= 0) return null;
    const cx = x1 + (x2 - x1) * p;
    const cy = y1 + (y2 - y1) * p;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 10;
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={2} strokeDasharray="6 4" />
        <rect x={cx - 3} y={cy - 3} width={6} height={6} fill={color} />
        {arrow && p > 0.82 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={2.2}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = clamp01((N - f0 - delay + 2) / 12);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" style={{opacity: easeOutCubic(p), filter: `drop-shadow(0 0 6px ${color}66)`, flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : clamp01((N - from + 2) / 4);
    const exit = isLast ? 1 : 1 - 0.6 * clamp01((N - (to - 5)) / 5);
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit)}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 4,
        background: 'rgba(6,13,8,0.92)',
        border: '1.5px solid #4ade80',
        color: '#d9fce3',
        textShadow: '0 0 8px rgba(74,222,128,0.45)',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 22));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit, p);
    const fs = fitSize(txt, maxW, size, 42, 1.15);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          fontFamily: FONT_NUM,
          fontWeight: 900,
          fontSize: fs,
          color: PALETTE.accent2,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          textShadow: '0 0 18px rgba(251,191,36,0.42)',
        }}
      >
        {txt}
      </div>
    );
  },

  Badge: ({text, N, f0, x, y, color = PALETTE.accent, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 2) / 10);
    if (p <= 0) return null;
    const fs = fitSize(text, 140, 15, 11, 1, 1.2);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: 168,
          padding: '4px 12px',
          borderRadius: 2,
          background: '#060d08',
          border: `1.5px solid ${color}`,
          fontFamily: FONT_NUM,
          fontWeight: 700,
          fontSize: fs,
          letterSpacing: 1.4,
          color,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          opacity: easeOutCubic(p),
        }}
      >
        {text}
      </div>
    );
  },
};
