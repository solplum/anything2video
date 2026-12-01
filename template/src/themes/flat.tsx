import React from 'react';
import {clamp01, easeOutBack, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f6f8fc',
  ink: '#0f172a',
  muted: '#475569',
  accent: '#4f46e5',
  accent2: '#e11d48',
  accent3: '#059669',
  onCard: '#4f46e5',
};

const pop = (n: number, dur = 14) => (n < 0 ? 0 : easeOutCubic(clamp01((n + 4) / dur)));

export const flatTheme: Theme = {
  id: 'flat',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: PALETTE.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', right: -120, top: -120, width: 420, height: 420, borderRadius: '50%', background: 'rgba(79,70,229,0.08)'}} />
      <div style={{position: 'absolute', left: -90, bottom: -110, width: 360, height: 360, borderRadius: 48, transform: 'rotate(18deg)', background: 'rgba(225,29,72,0.07)'}} />
    </div>
  ),

  PostOverlay: () => null,

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = pop(N - f0 - delay, 13);
    if (p <= 0) return null;
    const fs = fitSize(text, maxW, size, Math.max(18, size * 0.52), 1, 0.5);
    const ty = (1 - p) * 18;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          transform: `translate(${align === 'center' ? '-50%' : '0%'}, ${ty.toFixed(1)}px)`,
          opacity: p,
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: 1.2,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.48, singleLine = false}) => {
    const p = pop(N - f0 - delay, 13);
    if (p <= 0) return null;
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    const ty = (1 - p) * 14;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: singleLine ? undefined : maxW,
          maxWidth: maxW,
          transform: `translate(${align === 'center' ? '-50%' : '0%'}, ${ty.toFixed(1)}px)`,
          opacity: p,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: fs,
          lineHeight,
          color,
          textAlign: align,
          whiteSpace: singleLine ? 'nowrap' : 'normal',
          wordBreak: 'break-word',
        }}
      >
        {singleLine ? text : rows.map((row, idx) => <div key={idx}>{row}</div>)}
      </div>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, children}) => {
    const u = clamp01((N - f0 - delay + 3) / 14);
    if (u <= 0) return null;
    const sc = 0.92 + 0.08 * Math.min(1.03, easeOutBack(u));
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: 16,
          background: '#ffffff',
          border: `2.5px solid ${PALETTE.ink}`,
          boxShadow: highlight ? `6px 6px 0 ${accentColor}` : '5px 5px 0 #cbd5e1',
          opacity: Math.min(1, u * 2.2),
          transform: `scale(${sc.toFixed(4)})`,
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {highlight && <div style={{position: 'absolute', left: 0, top: 0, width: '100%', height: 6, background: accentColor}} />}
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 16, color = PALETTE.accent, arrow = true}) => {
    const p = clamp01((N - f0 - delay) / dur);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
    const cx = x1 + (x2 - x1) * u;
    const cy = y1 + (y2 - y1) * u;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 10;
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={3.5} strokeLinecap="round" />
        {arrow && u > 0.8 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={(u - 0.8) / 0.2}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = pop(N - f0 - delay, 12);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" style={{opacity: p, transform: `scale(${(0.75 + 0.25 * p).toFixed(3)})`, flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : easeOutCubic(clamp01((N - from + 2) / 6));
    const exit = isLast ? 1 : 1 - 0.5 * clamp01((N - (to - 6)) / 6);
    const tx = isFirst ? 0 : (1 - enter) * 28;
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit), transform: `translateX(${tx.toFixed(1)}px)`}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        background: '#0f172a',
        border: '2px solid #4f46e5',
        color: '#ffffff',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 4) / 24));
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
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          color: PALETTE.accent,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
        }}
      >
        {txt}
      </div>
    );
  },

  Badge: ({text, N, f0, x, y, color = PALETTE.accent2, delay = 0}) => {
    const p = pop(N - f0 - delay, 10);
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
          borderRadius: 999,
          background: color,
          border: `2px solid ${PALETTE.ink}`,
          fontFamily: FONT_NUM,
          fontWeight: 800,
          fontSize: fs,
          letterSpacing: 1.2,
          color: '#ffffff',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          opacity: p,
        }}
      >
        {text}
      </div>
    );
  },
};
