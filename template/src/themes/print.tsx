import React from 'react';
import {staticFile} from 'remotion';
import {clamp01, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_NUM, FONT_SERIF} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f4efe4',
  ink: '#161616',
  muted: '#4d4a44',
  accent: '#d63329',
  accent2: '#1e4b8f',
  accent3: '#7c756c',
  onCard: '#d63329',
};

export const printTheme: Theme = {
  id: 'print',
  palette: PALETTE,
  fonts: {heading: FONT_SERIF, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: PALETTE.bg, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          right: 40,
          top: 32,
          width: 240,
          height: 140,
          backgroundImage: 'radial-gradient(rgba(30,75,143,0.16) 1.5px, transparent 1.5px)',
          backgroundSize: '12px 12px',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${staticFile('textures/newsprint.png')})`,
          backgroundSize: '512px 512px',
          opacity: 0.72,
          pointerEvents: 'none',
        }}
      />
      <div style={{position: 'absolute', left: 32, top: 28, right: 32, height: 3, background: PALETTE.ink}} />
      <div style={{position: 'absolute', left: 32, top: 34, right: 32, height: 1, background: PALETTE.ink}} />
    </div>
  ),

  PostOverlay: () => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse 94% 90% at 50% 48%, transparent 72%, rgba(22,22,22,0.14) 100%)',
      }}
    />
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 3) / 11));
    if (p <= 0) return null;
    const fs = fitSize(text, maxW, size, Math.max(18, size * 0.52), 1, 1);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          transform: `translate(${align === 'center' ? '-50%' : '0%'}, ${((1 - p) * 10).toFixed(1)}px)`,
          opacity: p,
          fontFamily: FONT_SERIF,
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 11));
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 11));
    if (p <= 0) return null;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          background: '#faf6ee',
          borderTop: `3px solid ${highlight ? accentColor : PALETTE.ink}`,
          borderBottom: `1.5px solid ${PALETTE.ink}`,
          borderLeft: '1px solid rgba(22,22,22,0.22)',
          borderRight: '1px solid rgba(22,22,22,0.22)',
          boxShadow: highlight ? '3px 3px 0 rgba(30,75,143,0.24)' : '2px 2px 0 rgba(22,22,22,0.12)',
          opacity: p,
          boxSizing: 'border-box',
        }}
      >
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 15, color = PALETTE.ink, arrow = true}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay) / dur));
    if (p <= 0) return null;
    const cx = x1 + (x2 - x1) * p;
    const cy = y1 + (y2 - y1) * p;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 10;
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={2.2} />
        {arrow && p > 0.82 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            opacity={(p - 0.82) / 0.18}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 11));
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" style={{opacity: p, flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : easeOutCubic(clamp01((N - from + 2) / 5));
    const exit = isLast ? 1 : 1 - 0.5 * clamp01((N - (to - 5)) / 5);
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit)}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 4,
        background: '#161616',
        borderTop: '2px solid #d63329',
        color: '#f4efe4',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 18));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit, p);
    const fs = fitSize(txt, maxW, size, 42, 1.05);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          fontFamily: FONT_SERIF,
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 9));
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
          boxShadow: '2px 2px 0 rgba(22,22,22,0.85)',
          fontFamily: FONT_NUM,
          fontWeight: 800,
          fontSize: fs,
          letterSpacing: 1.2,
          color: '#faf6ee',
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
