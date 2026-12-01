import React from 'react';
import {Img, staticFile} from 'remotion';
import {clamp01, easeOutCubic} from '../common/easing';
import {fitSize, textW} from '../common/textfit';
import {FONT_BODY, FONT_HEADING} from '../common/Fonts';
import {GranularSweepReveal, HandShadow, SAND_PALETTE, SandBoard, SandPost, SandSubtitle, SandWipe, hashStr} from '../common/sandShared';
import {formatStatText} from '../common/uiHelpers';
import {wrapLines} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: SAND_PALETTE.sandDark,
  ink: SAND_PALETTE.inkLight,
  muted: SAND_PALETTE.mutedLight,
  accent: SAND_PALETTE.glowLight,
  accent2: SAND_PALETTE.glowEdge,
  accent3: '#d97706',
  onCard: '#9c4a12',
};

export const sandTheme: Theme = {
  id: 'sand',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_HEADING},

  Background: () => <SandBoard />,
  PostOverlay: () => <SandPost />,

  Heading: ({text, N, f0, x, y, maxW, size = 42, align = 'left', delay = 0}) => {
    const inside = React.useContext(InsideCardCtx);
    const fs = fitSize(text, maxW * 0.95, size, Math.max(18, size * 0.52), 1, 1.5);
    const w = textW(text, fs, 1, 1.5);
    const left = align === 'center' ? x - w / 2 : x;
    const startF = f0 + (delay === 0 ? -6 : Math.max(0, delay - 2));
    const textColor = inside ? SAND_PALETTE.inkDark : SAND_PALETTE.inkLight;
    const shadow = inside
      ? '0 1px 0 rgba(255,241,207,0.55)'
      : '0 0 14px rgba(233,160,74,0.42), 0 2px 10px rgba(20,11,4,0.85)';

    return (
      <GranularSweepReveal
        id={`h-${hashStr(`${text}|${x}|${y}`)}`}
        N={N}
        startF={startF}
        dur={10}
        x0={Math.max(0, left - 16)}
        x1={Math.min(1280, left + w + 24)}
        y0={Math.max(0, y - 10)}
        y1={Math.min(720, y + fs * 1.4)}
        seed={(hashStr(text) % 89) + 3}
      >
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            maxWidth: maxW,
            transform: align === 'center' ? 'translateX(-50%)' : undefined,
            fontFamily: FONT_HEADING,
            fontWeight: 900,
            fontSize: fs,
            lineHeight: 1.2,
            letterSpacing: 1.5,
            color: textColor,
            textAlign: align,
            whiteSpace: 'nowrap',
            textShadow: shadow,
          }}
        >
          {text}
        </div>
      </GranularSweepReveal>
    );
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', delay = 0, lineHeight = 1.48, singleLine = false}) => {
    const inside = React.useContext(InsideCardCtx);
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1)));
    const rows = singleLine ? [text] : wrapLines(text, maxEm);
    const fs = singleLine
      ? fitSize(text, maxW, size, 16)
      : rows.reduce((s, r) => Math.min(s, fitSize(r, maxW, size, 16, 1, 0)), size);
    const startF = f0 + (delay === 0 ? -4 : Math.max(0, delay - 2));
    const textColor = inside ? SAND_PALETTE.inkDark : SAND_PALETTE.inkLight;
    const left = align === 'center' ? Math.max(0, x - maxW / 2) : x;
    return (
      <GranularSweepReveal
        id={`b-${hashStr(`${text}|${x}|${y}`)}`}
        N={N}
        startF={startF}
        dur={10}
        x0={Math.max(0, left - 16)}
        x1={Math.min(1280, left + maxW + 24)}
        y0={Math.max(0, y - 10)}
        y1={Math.min(720, y + 260)}
        seed={(hashStr(text) % 83) + 5}
      >
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width: singleLine ? undefined : maxW,
            maxWidth: maxW,
            transform: align === 'center' ? 'translateX(-50%)' : undefined,
            fontFamily: FONT_BODY,
            fontWeight: 700,
            fontSize: fs,
            lineHeight,
            color: textColor,
            textAlign: align,
            whiteSpace: singleLine ? 'nowrap' : 'normal',
            wordBreak: 'break-word',
          }}
        >
          {singleLine ? text : rows.map((row, idx) => <div key={idx}>{row}</div>)}
        </div>
      </GranularSweepReveal>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, highlight = false, seed = 11, children}) => {
    const startF = f0 + (delay === 0 ? 2 : Math.max(0, delay - 2));
    const dur = 11;
    const local = N - startF;
    if (local < 0) return null;
    const u = clamp01(local / dur);
    const frontX = x + w * u;
    const showPalm = local >= 0 && local <= dur + 2 && w >= 140;

    return (
      <>
        <GranularSweepReveal
          id={`card-${seed}-${x}-${y}`}
          N={N}
          startF={startF}
          dur={dur}
          x0={x - 12}
          x1={x + w + 12}
          y0={y - 12}
          y1={y + h + 12}
          seed={(seed % 97) + 11}
        >
          <div
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: w,
              height: h,
              borderRadius: 12,
              background: `radial-gradient(ellipse 80% 75% at 48% 45%, #fff0c4 0%, ${SAND_PALETTE.glowLight} 58%, ${SAND_PALETTE.glowEdge} 100%)`,
              boxShadow: highlight
                ? 'inset 0 0 28px rgba(36,23,12,0.86), 0 0 12px rgba(20,11,4,0.8)'
                : 'inset 0 0 24px rgba(36,23,12,0.78), 0 0 8px rgba(20,11,4,0.7)',
              overflow: 'hidden',
              boxSizing: 'border-box',
            }}
          >
            <Img
              src={staticFile('textures/sand_thickness.png')}
              style={{position: 'absolute', left: -x, top: -y, width: 1280, height: 720, opacity: 0.22, mixBlendMode: 'multiply', pointerEvents: 'none'}}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${staticFile('textures/sand_speckle.png')})`,
                backgroundSize: '512px 512px',
                opacity: 0.18,
                pointerEvents: 'none',
              }}
            />
            <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
          </div>
        </GranularSweepReveal>
        {showPalm && <HandShadow x={frontX} y={y + h * 0.5} opacity={0.2 * Math.sin(u * Math.PI)} />}
      </>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 16, arrow = true}) => {
    const inside = React.useContext(InsideCardCtx);
    const p = clamp01((N - f0 - delay) / dur);
    if (p <= 0) return null;
    const u = easeOutCubic(p);
    const cx = x1 + (x2 - x1) * u;
    const cy = y1 + (y2 - y1) * u;
    const ang = Math.atan2(y2 - y1, x2 - x1);
    const head = Math.min(12, Math.max(7, Math.hypot(x2 - x1, y2 - y1) * 0.3));
    const a1 = ang + Math.PI * 0.82;
    const a2 = ang - Math.PI * 0.82;
    const mainStroke = inside ? SAND_PALETTE.inkDark : SAND_PALETTE.glowLight;
    const ridgeStroke = inside ? 'rgba(255,241,207,0.45)' : SAND_PALETTE.ridge;
    const arrowD = `M ${(x2 + Math.cos(a1) * head).toFixed(1)} ${(y2 + Math.sin(a1) * head).toFixed(1)} L ${x2} ${y2} L ${(x2 + Math.cos(a2) * head).toFixed(1)} ${(y2 + Math.sin(a2) * head).toFixed(1)}`;
    return (
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={ridgeStroke} strokeWidth={inside ? 6 : 10} strokeLinecap="round" opacity={0.55} />
        <line x1={x1} y1={y1} x2={cx} y2={cy} stroke={mainStroke} strokeWidth={inside ? 3 : 4.5} strokeLinecap="round" opacity={0.95} />
        {arrow && u > 0.8 && (
          <>
            <path d={arrowD} fill="none" stroke={ridgeStroke} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" opacity={0.5 * ((u - 0.8) / 0.2)} />
            <path d={arrowD} fill="none" stroke={mainStroke} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity={(u - 0.8) / 0.2} />
          </>
        )}
      </svg>
    );
  },

  Icon: ({name, size = 36, N, f0, delay = 0}) => {
    const inside = React.useContext(InsideCardCtx);
    const p = clamp01((N - f0 - delay + 2) / 14);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    const strokeCol = inside ? PALETTE.onCard : SAND_PALETTE.inkLight;
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={strokeCol}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{
          flexShrink: 0,
          opacity: easeOutCubic(p),
          transform: `scale(${(0.84 + 0.16 * easeOutCubic(p)).toFixed(3)})`,
        }}
      >
        {nodes.map(([tag, attrs], i) => React.createElement(tag, {...attrs, key: i}))}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => (
    <SandWipe N={N} from={from} to={to} isFirst={isFirst} isLast={isLast}>
      {children}
    </SandWipe>
  ),

  Subtitle: ({text}) => <SandSubtitle text={text} />,

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 104}) => {
    const txt = formatStatText(value, decimals, prefix, unit);
    const fs = fitSize(txt, maxW * 0.88, size, 38, 1.15);
    return (
      <GranularSweepReveal id={`stat-${hashStr(txt)}`} N={N} startF={f0 - 4} dur={14} x0={x - 16} x1={x + maxW} y0={y - 16} y1={y + fs * 1.4} seed={61}>
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            maxWidth: maxW,
            fontFamily: FONT_HEADING,
            fontWeight: 900,
            fontSize: fs,
            color: SAND_PALETTE.inkDark,
            fontVariantNumeric: 'tabular-nums',
            whiteSpace: 'nowrap',
            textShadow: '0 1px 0 rgba(255,241,207,0.65)',
          }}
        >
          {txt}
        </div>
      </GranularSweepReveal>
    );
  },

  Badge: ({text, N, f0, x, y, delay = 0}) => {
    const inside = React.useContext(InsideCardCtx);
    const fs = fitSize(text, 140, 16, 12, 1, 1.2);
    const startF = f0 + (delay === 0 ? -2 : Math.max(0, delay - 2));
    const color = inside ? PALETTE.onCard : SAND_PALETTE.inkLight;
    const bg = inside ? 'rgba(255,241,207,0.72)' : 'rgba(36,23,12,0.78)';
    const borderCol = inside ? PALETTE.onCard : SAND_PALETTE.glowEdge;
    return (
      <GranularSweepReveal id={`badge-${hashStr(`${text}|${x}|${y}`)}`} N={N} startF={startF} dur={10} x0={x - 10} x1={x + 170} y0={y - 8} y1={y + 42} seed={71}>
        <div
          style={{
            position: 'absolute',
            left: x,
            top: y,
            maxWidth: 168,
            padding: '4px 12px',
            borderRadius: 999,
            background: bg,
            border: `1.5px solid ${borderCol}`,
            fontFamily: FONT_HEADING,
            fontWeight: 700,
            fontSize: fs,
            letterSpacing: 1.2,
            color,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {text}
        </div>
      </GranularSweepReveal>
    );
  },
};
