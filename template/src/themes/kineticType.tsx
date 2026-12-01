import React from 'react';
import {clamp01, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f5f0e6',
  ink: '#141414',
  muted: '#525252',
  accent: '#e8442a',
  accent2: '#262626',
  accent3: '#141414',
  onCard: '#e8442a',
};

export const kineticTypeTheme: Theme = {
  id: 'kinetic-type',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: PALETTE.bg, overflow: 'hidden'}}>
      <div style={{position: 'absolute', left: 32, top: 32, width: 1216, height: 1.5, background: 'rgba(20,20,20,0.12)'}} />
      <div style={{position: 'absolute', left: 32, bottom: 20, width: 1216, height: 1.5, background: 'rgba(20,20,20,0.12)'}} />
    </div>
  ),

  PostOverlay: () => null,

  Heading: ({text, N, f0, x, y, maxW, size = 46, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 3) / 6));
    if (p <= 0) return null;
    const fs = fitSize(text, maxW, size, Math.max(18, size * 0.52), 1, 0.5);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          transform: `translate(${align === 'center' ? '-50%' : '0%'}, ${((1 - p) * 10).toFixed(1)}px)`,
          opacity: 0.45 + 0.55 * p,
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: 1.18,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.46, singleLine = false}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 6));
    if (p <= 0) return null;
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: singleLine ? undefined : maxW,
          maxWidth: maxW,
          transform: `translate(${align === 'center' ? '-50%' : '0%'}, ${((1 - p) * 8).toFixed(1)}px)`,
          opacity: 0.45 + 0.55 * p,
          fontFamily: FONT_BODY,
          fontWeight: 700,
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 6));
    if (p <= 0) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          background: '#ffffff',
          border: `2.5px solid ${PALETTE.ink}`,
          opacity: 0.5 + 0.5 * p,
          transform: `scale(${(0.96 + 0.04 * p).toFixed(3)})`,
          transformOrigin: 'center',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: highlight ? 8 : 4,
            height: '100%',
            background: highlight ? accentColor : PALETTE.ink,
          }}
        />
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 14, color = PALETTE.accent, arrow = true}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay) / dur));
    if (p <= 0) return null;
    const cx = x1 + (x2 - x1) * p;
    const cy = y1 + (y2 - y1) * p;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 11;
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={4} />
        {arrow && p > 0.8 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={4}
            opacity={(p - 0.8) / 0.2}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 6));
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="square" strokeLinejoin="miter" style={{opacity: 0.5 + 0.5 * p, transform: `scale(${(0.86 + 0.14 * p).toFixed(3)})`, flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({children}) => <div style={{position: 'absolute', inset: 0}}>{children}</div>,

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 0,
        background: '#141414',
        borderBottom: '3px solid #e8442a',
        color: '#f5f0e6',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 108}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 16));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit, p);
    const fs = fitSize(txt, maxW, size, 44, 1.12);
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

  Badge: ({text, N, f0, x, y, color = PALETTE.ink, delay = 0}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 6));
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
          background: color,
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          letterSpacing: 1.4,
          color: '#f5f0e6',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          opacity: 0.5 + 0.5 * p,
        }}
      >
        {text}
      </div>
    );
  },
};
