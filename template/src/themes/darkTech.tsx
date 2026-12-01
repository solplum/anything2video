import React from 'react';
import {clamp01, easeInOutPow, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#0B0B12',
  ink: '#F4F6FB',
  muted: '#9AA3B8',
  accent: '#21E6C1',
  accent2: '#8B5CF6',
  accent3: '#F59E0B',
};

const springPop = (n: number, dur = 16): number => (n < 0 ? 0 : easeOutCubic(clamp01((n + 5) / dur)));

export const darkTechTheme: Theme = {
  id: 'dark-tech',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: ({N}) => {
    const driftX = Math.sin(N * 0.015) * 40;
    const driftY = Math.cos(N * 0.012) * 25;
    return (
      <div style={{position: 'absolute', inset: 0, backgroundColor: PALETTE.bg, overflow: 'hidden'}}>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: 'radial-gradient(rgba(154,163,184,0.16) 1.2px, transparent 1.2px)',
            backgroundSize: '32px 32px',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 160 + driftX,
            top: -120 + driftY,
            width: 760,
            height: 760,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(33,230,193,0.11) 0%, transparent 65%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: -120 - driftX,
            bottom: -160 - driftY,
            width: 740,
            height: 740,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.14) 0%, transparent 65%)',
          }}
        />
      </div>
    );
  },

  PostOverlay: () => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        background: 'radial-gradient(ellipse 92% 88% at 50% 48%, transparent 68%, rgba(4,4,10,0.45) 100%)',
      }}
    />
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = springPop(N - f0 - delay, 14);
    if (p <= 0) return null;
    const fs = fitSize(text, maxW, size, Math.max(18, size * 0.52), 1, 1);
    const ty = (1 - p) * 18;
    const tx = align === 'center' ? '-50%' : '0%';
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: maxW,
          transform: `translate(${tx}, ${ty.toFixed(1)}px)`,
          opacity: p,
          fontFamily: FONT_HEADING,
          fontWeight: 900,
          fontSize: fs,
          lineHeight: 1.2,
          letterSpacing: 1,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
          textShadow: '0 2px 18px rgba(33,230,193,0.18)',
        }}
      >
        {text}
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.45, singleLine = false}) => {
    const p = springPop(N - f0 - delay, 14);
    if (p <= 0) return null;
    const fs = singleLine ? fitSize(text, maxW, size, 16) : size;
    const ty = (1 - p) * 14;
    const tx = align === 'center' ? '-50%' : '0%';
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: singleLine ? undefined : maxW,
          maxWidth: maxW,
          transform: `translate(${tx}, ${ty.toFixed(1)}px)`,
          opacity: p,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: fs,
          lineHeight,
          color,
          textAlign: align,
          whiteSpace: singleLine ? 'nowrap' : 'normal',
          textWrap: singleLine ? undefined : 'balance',
          wordBreak: 'break-word',
        }}
      >
        {text}
      </div>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, children}) => {
    const p = springPop(N - f0 - delay, 16);
    if (p <= 0) return null;
    const scale = 0.96 + 0.04 * p;
    const ty = (1 - p) * 16;
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: 16,
          background: highlight ? 'rgba(33,230,193,0.08)' : 'rgba(255,255,255,0.055)',
          border: `1.5px solid ${highlight ? accentColor : 'rgba(33,230,193,0.32)'}`,
          boxShadow: highlight
            ? '0 10px 36px rgba(33,230,193,0.16), inset 0 1px 0 rgba(255,255,255,0.12)'
            : '0 12px 32px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.08)',
          opacity: p,
          transform: `translateY(${ty.toFixed(1)}px) scale(${scale.toFixed(4)})`,
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 18, color = PALETTE.accent, arrow = true}) => {
    const p = clamp01((N - f0 - delay) / dur);
    if (p <= 0) return null;
    const u = easeInOutPow(2)(p);
    const cx = x1 + (x2 - x1) * u;
    const cy = y1 + (y2 - y1) * u;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = 10;
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={3} strokeOpacity={0.35} style={{filter: 'blur(3px)'}} />
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        <circle cx={cx} cy={cy} r={4.5} fill={PALETTE.ink} />
        <circle cx={cx} cy={cy} r={8} fill={color} opacity={0.35} />
        {arrow && u > 0.85 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={2.4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={(u - 0.85) / 0.15}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = springPop(N - f0 - delay, 14);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          opacity: p,
          transform: `scale(${(0.75 + 0.25 * p).toFixed(3)})`,
          filter: `drop-shadow(0 0 8px ${color}55)`,
          flexShrink: 0,
        }}
      >
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : 0.78 + 0.22 * clamp01((N - from + 1) / 5);
    const exit = isLast ? 1 : 1 - 0.45 * clamp01((N - (to - 5)) / 6);
    const op = Math.min(enter, exit);
    const y = isFirst ? 0 : (1 - easeOutCubic(clamp01((N - from + 2) / 8))) * 10;
    return <div style={{position: 'absolute', inset: 0, opacity: op, transform: `translateY(${y.toFixed(1)}px)`}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        background: 'rgba(11,11,18,0.82)',
        border: '1px solid rgba(33,230,193,0.28)',
        color: PALETTE.ink,
        textShadow: '0 2px 6px rgba(0,0,0,0.8)',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 6) / 28));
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
          color: PALETTE.accent,
          fontVariantNumeric: 'tabular-nums',
          whiteSpace: 'nowrap',
          textShadow: '0 0 28px rgba(33,230,193,0.38)',
          opacity: clamp01((N - f0) / 10),
        }}
      >
        {txt}
      </div>
    );
  },

  Badge: ({text, N, f0, x, y, color = PALETTE.accent, delay = 0}) => {
    const p = springPop(N - f0 - delay, 12);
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
          background: `${color}20`,
          border: `1px solid ${color}80`,
          fontFamily: FONT_NUM,
          fontWeight: 700,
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
