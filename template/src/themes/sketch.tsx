import React from 'react';
import {clamp01, easeOutCubic} from '../common/easing';
import {ChalkGeo, dLen} from '../common/chalkGeo';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f5f2ea',
  ink: '#1e293b',
  muted: '#475569',
  accent: '#1d4ed8',
  accent2: '#c83e2b',
  accent3: '#0f766e',
  onCard: '#1d4ed8',
};

export const sketchTheme: Theme = {
  id: 'sketch',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, background: PALETTE.bg, overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(30,41,59,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,41,59,0.06) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(to right, rgba(29,78,216,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(29,78,216,0.07) 1px, transparent 1px)',
          backgroundSize: '160px 160px',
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
        background: 'radial-gradient(ellipse 94% 90% at 50% 48%, transparent 74%, rgba(30,41,59,0.12) 100%)',
      }}
    />
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 3) / 14);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
    const fs = fitSize(text, maxW * 0.96, size, Math.max(18, size * 0.52), 1, 1);
    const clipPct = ((1 - u) * 100).toFixed(1);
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
          letterSpacing: 1,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
          clipPath: u >= 0.99 ? undefined : `inset(-10% ${clipPct}% -16% -2%)`,
          transform: align === 'center' ? 'translateX(-50%)' : undefined,
        }}
      >
        {text}
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.48, singleLine = false}) => {
    const p = clamp01((N - f0 - delay + 2) / 13);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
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
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: fs,
          lineHeight,
          color,
          textAlign: align,
          whiteSpace: singleLine ? 'nowrap' : 'normal',
          wordBreak: 'break-word',
          opacity: u,
          transform: align === 'center' ? `translate(-50%, ${((1 - u) * 8).toFixed(1)}px)` : `translateY(${((1 - u) * 8).toFixed(1)}px)`,
        }}
      >
        {singleLine ? text : rows.map((row, idx) => <div key={idx}>{row}</div>)}
      </div>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, seed = 11, children}) => {
    const n = N - f0 - delay + 2;
    if (n <= 0) return null;
    const u = easeOutCubic(clamp01(n / 15));
    const d1 = ChalkGeo.rect(x, y, w, h, seed);
    const d2 = ChalkGeo.rect(x + 2, y + 2, w - 2, h - 2, seed + 17);
    const len = dLen(d1);
    const len2 = dLen(d2);
    const strokeCol = highlight ? accentColor : PALETTE.ink;
    const tick = 8 * u;
    return (
      <>
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: w,
            height: h,
            background: 'rgba(255,253,248,0.88)',
            opacity: clamp01(n / 9),
            boxSizing: 'border-box',
          }}
        >
          <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
        </div>
        <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
          <path
            d={d2}
            fill="none"
            stroke={PALETTE.accent}
            strokeOpacity={0.28}
            strokeWidth={1.3}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${len2} ${len2 + 20}`}
            strokeDashoffset={len2 * (1 - u)}
          />
          <path
            d={d1}
            fill="none"
            stroke={strokeCol}
            strokeWidth={highlight ? 2.6 : 1.9}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${len} ${len + 20}`}
            strokeDashoffset={len * (1 - u)}
          />
          {tick > 1 && (
            <g stroke={strokeCol} strokeOpacity={0.45 * u} strokeWidth={1.3} strokeLinecap="round">
              <line x1={x - tick} y1={y} x2={x + tick} y2={y} />
              <line x1={x} y1={y - tick} x2={x} y2={y + tick} />
              <line x1={x + w - tick} y1={y + h} x2={x + w + tick} y2={y + h} />
              <line x1={x + w} y1={y + h - tick} x2={x + w} y2={y + h + tick} />
            </g>
          )}
        </svg>
      </>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 16, color = PALETTE.accent, arrow = true}) => {
    const n = N - f0 - delay;
    if (n <= 0) return null;
    const u = easeOutCubic(clamp01(n / dur));
    const cx = x1 + (x2 - x1) * u;
    const cy = y1 + (y2 - y1) * u;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.min(12, Math.max(8, Math.hypot(x2 - x1, y2 - y1) * 0.28));
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={2.3} strokeDasharray="7 5" strokeLinecap="round" />
        <circle cx={x1} cy={y1} r={3.5} fill={color} />
        {arrow && u > 0.8 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            opacity={(u - 0.8) / 0.2}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = clamp01((N - f0 - delay + 2) / 14);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    const u = easeOutCubic(p);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}>
        {nodes.map(([tag, attrs], i) =>
          React.createElement(tag, {
            ...attrs,
            key: i,
            pathLength: 1,
            strokeDasharray: 1,
            strokeDashoffset: (1 - u).toFixed(3),
          })
        )}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : easeOutCubic(clamp01((N - from + 1) / 6));
    const exit = isLast ? 1 : 1 - 0.55 * clamp01((N - (to - 7)) / 7);
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit)}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 8,
        background: 'rgba(30,41,59,0.9)',
        border: '1.5px solid rgba(29,78,216,0.5)',
        color: '#f8fafc',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 18));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit);
    const fs = fitSize(txt, maxW * 0.88, size, 40, 1.05);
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
          opacity: p,
        }}
      >
        {txt}
      </div>
    );
  },

  Badge: ({text, N, f0, x, y, color = PALETTE.accent2, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 2) / 12);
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
          borderRadius: 4,
          background: '#fffdf8',
          border: `1.5px solid ${color}`,
          fontFamily: FONT_NUM,
          fontWeight: 700,
          fontSize: fs,
          letterSpacing: 1.2,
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
