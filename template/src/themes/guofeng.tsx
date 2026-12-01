import React from 'react';
import {staticFile} from 'remotion';
import {clamp01, easeOutCubic} from '../common/easing';
import {fitSize} from '../common/textfit';
import {FONT_SERIF} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#f4ece0',
  ink: '#1c1b18',
  muted: '#57534e',
  accent: '#b91c1c',
  accent2: '#2c4a5e',
  accent3: '#9a6b2f',
  onCard: '#b91c1c',
};

const inkRevealStyle = (p: number, shiftX = 0): React.CSSProperties => {
  const u = easeOutCubic(clamp01(p));
  const blurPx = (1 - u) * 5.2;
  const clipPct = ((1 - u) * 100).toFixed(1);
  return {
    opacity: 0.12 + 0.88 * u,
    filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(1)}px)` : undefined,
    clipPath: u >= 0.99 ? undefined : `inset(-12% ${clipPct}% -16% -4%)`,
    transform: shiftX ? `translateX(${((1 - u) * shiftX).toFixed(1)}px) scale(${(0.97 + 0.03 * u).toFixed(3)})` : `scale(${(0.975 + 0.025 * u).toFixed(3)})`,
  };
};

const CinnabarSeal: React.FC<{text: string; size?: number; opacity?: number}> = ({text, size = 38, opacity = 0.86}) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: 4,
      background: '#b91c1c',
      border: '1.5px solid #991b1b',
      boxShadow: '0 2px 8px rgba(185,28,28,0.22)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      transform: 'rotate(-3deg)',
      opacity,
      position: 'relative',
      boxSizing: 'border-box',
    }}
  >
    <div style={{position: 'absolute', inset: 3, border: '1px solid rgba(253,248,240,0.78)', borderRadius: 2, pointerEvents: 'none'}} />
    <span style={{fontFamily: FONT_SERIF, fontWeight: 900, fontSize: Math.round(size * 0.44), lineHeight: 1, color: '#fdf8f0', letterSpacing: 0}}>
      {text}
    </span>
  </div>
);

export const guofengTheme: Theme = {
  id: 'guofeng',
  palette: PALETTE,
  fonts: {heading: FONT_SERIF, body: FONT_SERIF, num: FONT_SERIF},

  Background: () => (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: PALETTE.bg}}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse 75% 68% at 50% 46%, #faf4e8 0%, #f1e6d2 70%, #e4d4ba 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url(${staticFile('textures/rice_paper.png')})`,
          backgroundSize: '512px 512px',
          opacity: 0.85,
        }}
      />
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
        <defs>
          <radialGradient id="gf-ink-tl" cx="25%" cy="25%" r="65%">
            <stop offset="0%" stopColor="#1c1b18" stopOpacity="0.13" />
            <stop offset="55%" stopColor="#2c2a24" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#1c1b18" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="gf-ink-br" cx="72%" cy="72%" r="65%">
            <stop offset="0%" stopColor="#1c1b18" stopOpacity="0.14" />
            <stop offset="50%" stopColor="#2c2a24" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#1c1b18" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="95" cy="95" rx="260" ry="155" fill="url(#gf-ink-tl)" />
        <ellipse cx="1180" cy="635" rx="290" ry="170" fill="url(#gf-ink-br)" />
        <path d="M 32 135 Q 88 92 162 112 Q 210 124 252 88" fill="none" stroke="#1c1b18" strokeOpacity="0.09" strokeWidth="18" strokeLinecap="round" style={{filter: 'blur(10px)'}} />
        <path d="M 1010 645 Q 1085 595 1175 612 Q 1228 622 1254 575" fill="none" stroke="#1c1b18" strokeOpacity="0.1" strokeWidth="22" strokeLinecap="round" style={{filter: 'blur(12px)'}} />
      </svg>
      <div
        style={{
          position: 'absolute',
          left: 18,
          top: 18,
          right: 18,
          bottom: 18,
          border: '1.5px solid rgba(154,107,47,0.34)',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: 26,
          top: 26,
          right: 26,
          bottom: 26,
          border: '1px solid rgba(28,27,24,0.18)',
          pointerEvents: 'none',
        }}
      />
    </div>
  ),

  PostOverlay: ({N}) => {
    const p = easeOutCubic(clamp01(N / 12));
    const stampScale = 1.38 - 0.38 * p;
    return (
      <>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: 'radial-gradient(ellipse 92% 88% at 50% 48%, transparent 72%, rgba(90,72,48,0.22) 100%)',
          }}
        />
        <div style={{position: 'absolute', right: 38, top: 36, pointerEvents: 'none', opacity: 0.9 * p, transform: `scale(${stampScale.toFixed(3)})`, transformOrigin: 'center'}}>
          <CinnabarSeal text="印" size={38} opacity={0.86} />
        </div>
      </>
    );
  },

  Heading: ({text, N, f0, x, y, maxW, size = 44, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 3) / 15);
    if (p <= 0) return null;
    const fs = fitSize(text, maxW * 0.96, size, Math.max(18, size * 0.52), 1, 2);
    const anim = inkRevealStyle(p);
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
          lineHeight: 1.24,
          letterSpacing: 2,
          color,
          textAlign: align,
          whiteSpace: 'nowrap',
          ...anim,
          transform: align === 'center' ? 'translateX(-50%)' : anim.transform,
        }}
      >
        {text}
      </div>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.5, singleLine = false}) => {
    const p = clamp01((N - f0 - delay + 2) / 14);
    if (p <= 0) return null;
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    const anim = inkRevealStyle(p);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: singleLine ? undefined : maxW,
          maxWidth: maxW,
          fontFamily: FONT_SERIF,
          fontWeight: 600,
          fontSize: fs,
          lineHeight,
          color,
          textAlign: align,
          whiteSpace: singleLine ? 'nowrap' : 'normal',
          wordBreak: 'break-word',
          ...anim,
          transform: align === 'center' ? 'translateX(-50%)' : anim.transform,
        }}
      >
        {singleLine ? text : rows.map((row, idx) => <div key={idx}>{row}</div>)}
      </div>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, children}) => {
    const p = clamp01((N - f0 - delay + 2) / 14);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          width: w,
          height: h,
          borderRadius: 2,
          background: 'rgba(255,251,242,0.84)',
          border: `1.5px solid ${highlight ? 'rgba(185,28,28,0.48)' : 'rgba(28,27,24,0.26)'}`,
          boxShadow: highlight
            ? '0 8px 26px rgba(185,28,28,0.1), 0 0 18px rgba(28,27,24,0.06)'
            : '0 8px 24px rgba(80,62,38,0.09)',
          opacity: u,
          transform: `translateY(${((1 - u) * 10).toFixed(1)}px)`,
          boxSizing: 'border-box',
        }}
      >
        <div style={{position: 'absolute', inset: 5, border: '1px solid rgba(28,27,24,0.11)', pointerEvents: 'none'}} />
        <div style={{position: 'absolute', left: -1, top: -1, width: 12, height: 12, borderTop: `2.5px solid ${PALETTE.ink}`, borderLeft: `2.5px solid ${PALETTE.ink}`, pointerEvents: 'none'}} />
        <div style={{position: 'absolute', right: -1, bottom: -1, width: 12, height: 12, borderBottom: `2.5px solid ${PALETTE.ink}`, borderRight: `2.5px solid ${PALETTE.ink}`, pointerEvents: 'none'}} />
        {highlight && (
          <div style={{position: 'absolute', left: 0, top: 8, width: 4, height: Math.max(12, h - 16), background: accentColor, opacity: 0.88}} />
        )}
        <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
      </div>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 18, color = PALETTE.accent, arrow = true}) => {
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
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={4} strokeOpacity={0.14} strokeLinecap="round" />
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={color} strokeWidth={2.2} strokeLinecap="round" />
        {arrow && u > 0.82 && (
          <path
            d={`M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`}
            fill="none"
            stroke={color}
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={(u - 0.82) / 0.18}
          />
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent2}) => {
    const p = clamp01((N - f0 - delay + 2) / 14);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    const u = easeOutCubic(p);
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{opacity: u, flexShrink: 0, transform: `scale(${(0.86 + 0.14 * u).toFixed(3)})`}}
      >
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const enter = isFirst ? 1 : easeOutCubic(clamp01((N - from + 1) / 8));
    const exit = isLast ? 1 : 1 - 0.55 * clamp01((N - (to - 8)) / 8);
    return <div style={{position: 'absolute', inset: 0, opacity: Math.min(enter, exit)}}>{children}</div>;
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 6,
        background: 'rgba(28,27,24,0.86)',
        border: '1px solid rgba(185,28,28,0.55)',
        fontFamily: FONT_SERIF,
        color: '#faf4e8',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const p = easeOutCubic(clamp01((N - f0 - 3) / 18));
    if (p <= 0) return null;
    const txt = formatStatText(value, decimals, prefix, unit);
    const fs = fitSize(txt, maxW * 0.9, size, 40, 1.05);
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
          ...inkRevealStyle(p),
        }}
      >
        {txt}
      </div>
    );
  },

  Badge: ({text, N, f0, x, y, delay = 0}) => {
    const p = clamp01((N - f0 - delay + 2) / 10);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
    const scale = 1.42 - 0.42 * u;
    const displayText = text === 'DATA' ? '数证' : text;
    const fs = fitSize(displayText, 130, 17, 13, 1, 2);
    return (
      <div
        style={{
          position: 'absolute',
          left: x,
          top: y,
          maxWidth: 168,
          padding: '5px 14px',
          borderRadius: 3,
          background: PALETTE.accent,
          border: '1.5px solid #991b1b',
          boxShadow: '0 2px 10px rgba(185,28,28,0.26)',
          fontFamily: FONT_SERIF,
          fontWeight: 900,
          fontSize: fs,
          letterSpacing: 2,
          color: '#fdf8f0',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          opacity: u,
          transform: `rotate(-2deg) scale(${scale.toFixed(3)})`,
          transformOrigin: 'center',
        }}
      >
        <div style={{position: 'absolute', inset: 2, border: '1px solid rgba(253,248,240,0.75)', borderRadius: 2, pointerEvents: 'none'}} />
        {displayText}
      </div>
    );
  },
};
