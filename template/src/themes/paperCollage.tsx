import React from 'react';
import {staticFile} from 'remotion';
import {clamp01, easeOutCubic, rnd} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f2eadc',
  ink: '#233246',
  muted: '#57606f',
  accent: '#c94a38',
  accent2: '#274060',
  accent3: '#d1982e',
  onCard: '#c94a38',
};

export const paperCollageTheme: Theme = {
  id: 'paper-collage',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 75% at 50% 45%, #f7f0e4 0%, #ede1ce 100%)', overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          right: -70,
          top: -70,
          width: 340,
          height: 340,
          borderRadius: 28,
          transform: 'rotate(14deg)',
          background: '#e5d3b3',
          opacity: 0.65,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -80,
          bottom: -80,
          width: 320,
          height: 320,
          borderRadius: '50%',
          background: 'rgba(201,74,56,0.1)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${staticFile('textures/newsprint.png')})`,
          backgroundSize: '512px 512px',
          opacity: 0.55,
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
        background: 'radial-gradient(ellipse 94% 90% at 50% 48%, transparent 74%, rgba(65,48,28,0.16) 100%)',
      }}
    />
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 3) / 13));
    if (p <= 0) return null;
    const fs = fitSize(text, maxW, size, Math.max(18, size * 0.52), 1, 1);
    const ty = (1 - p) * 14;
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 13));
    if (p <= 0) return null;
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    const ty = (1 - p) * 10;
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

  Card: ({N, f0, x, y, w, h, delay = 0, highlight = false, seed = 11, children}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 13));
    if (p <= 0) return null;
    const rot = (rnd(seed, 3) - 0.5) * 1.2;
    const paperBg = highlight ? '#fffaf0' : '#fffdf8';
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: 4,
          background: paperBg,
          border: `1.5px solid ${highlight ? '#c94a38' : '#d5c6ae'}`,
          boxShadow: '0 8px 18px rgba(45,35,22,0.14), 0 2px 4px rgba(45,35,22,0.1)',
          opacity: p,
          transform: `translateY(${((1 - p) * 14).toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`,
          boxSizing: 'border-box',
        }}
      >
        {w >= 140 && (
          <div
            style={{
              position: 'absolute',
              left: 18,
              top: -10,
              width: 58,
              height: 18,
              background: highlight ? 'rgba(201,74,56,0.42)' : 'rgba(209,152,46,0.48)',
              transform: `rotate(${(-4 + (seed % 7)).toFixed(1)}deg)`,
              boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
              pointerEvents: 'none',
            }}
          />
        )}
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
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={3} strokeDasharray="8 6" strokeLinecap="round" />
        {arrow && u > 0.82 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={3}
            strokeLinecap="round"
            opacity={(u - 0.82) / 0.18}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 13));
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" style={{opacity: p, transform: `scale(${(0.82 + 0.18 * p).toFixed(3)})`, flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : easeOutCubic(clamp01((N - from + 2) / 6));
    const exit = isLast ? 1 : 1 - 0.5 * clamp01((N - (to - 6)) / 6);
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit)}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 8,
        background: 'rgba(35,50,70,0.9)',
        border: '1.5px solid #e5d3b3',
        color: '#fffdf8',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 20));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit, p);
    const fs = fitSize(txt, maxW, size, 42, 1.12);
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
    const p = easeOutCubic(clamp01((N - f0 - delay + 2) / 10));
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
          borderRadius: 3,
          background: '#e5d3b3',
          border: `1.5px solid ${color}`,
          fontFamily: FONT_NUM,
          fontWeight: 800,
          fontSize: fs,
          letterSpacing: 1.2,
          color,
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
