import React from 'react';
import {staticFile, useVideoConfig} from 'remotion';
import {clamp01, easeOutCubic} from '../common/easing';
import {ChalkGeo, dLen, geoHash, strHash} from '../common/chalkGeo';
import {fitSize, textW} from '../common/textfit';
import {FONT_BODY, FONT_HEADING, FONT_NUM} from '../common/Fonts';
import {SubtitlePill, formatStatText} from '../common/uiHelpers';
import {wrapLines, wlen} from '../common/wrapLines';
import {ICON_NODES} from '../icons';
import {InsideCardCtx, type Theme} from '../theme';

const PALETTE = {
  bg: '#1e3b2f',
  ink: '#f5f2e8',
  muted: '#c8d6ce',
  accent: '#e8d48b',
  accent2: '#a8c8e8',
  accent3: '#e8a8b0',
};

const ChalkDash: React.FC<{
  d: string;
  N: number;
  f0: number;
  dur?: number;
  delay?: number;
  width?: number;
  color?: string;
}> = ({d, N, f0, dur = 18, delay = 0, width = 4, color = PALETTE.ink}) => {
  const n = N - f0 - delay;
  if (n <= 0) return null;
  const len = dLen(d);
  const u = clamp01(n / Math.max(1, dur));
  const reveal = len * (1 - u);
  const cap = {strokeLinecap: 'round', strokeLinejoin: 'round'} as const;
  return (
    <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none'}}>
      <path d={d} fill="none" stroke={color} strokeWidth={width * 1.9} {...cap} strokeDasharray={`${len} ${len + 40}`} strokeDashoffset={reveal} opacity={0.14 * u} style={{filter: 'blur(3.5px)'}} />
      <path d={d} fill="none" stroke={color} strokeWidth={width} {...cap} strokeDasharray={`${len} ${len + 40}`} strokeDashoffset={reveal} opacity={0.9 * u} style={{filter: 'blur(0.4px)'}} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} {...cap} transform="translate(2 -1.5)" strokeDasharray={`${len} ${len + 40}`} strokeDashoffset={reveal} opacity={0.35 * u} style={{filter: 'blur(0.7px)'}} />
    </svg>
  );
};

const WriteText: React.FC<{
  text: string;
  N: number;
  f0: number;
  x: number;
  y: number;
  size: number;
  color: string;
  spacing: number;
  rotate: number;
  a: number;
  b: number;
}> = ({text, N, f0, x, y, size, color, spacing, rotate, a, b}) => {
  const {fps} = useVideoConfig();
  const sec = (s: number) => s * fps;
  const chars = Array.from(text);
  const local = N - f0;
  const span = Math.max(1, b - a);
  const totalEm = Math.max(1, wlen(text));
  const atDur = chars.map((ch, j) => {
    const startU = wlen(chars.slice(0, j).join('')) / totalEm;
    const at = a + span * startU;
    const dur = Math.max(1, sec(0.08), Math.min(sec(0.18), sec(0.04) + (span * wlen(ch)) / totalEm));
    return {at, dur};
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `rotate(${rotate}deg)`,
        opacity: 0.96,
        fontFamily: FONT_HEADING,
        fontWeight: 900,
        fontSize: size,
        lineHeight: 1.15,
        color,
        letterSpacing: spacing,
        whiteSpace: 'nowrap',
        filter: 'blur(0.4px)',
        textShadow: '0 0 1px rgba(245,242,232,0.6)',
      }}
    >
      {chars.map((ch, j) => {
        if (ch === ' ') return <span key={j}>{' '}</span>;
        const u = clamp01((local - atDur[j].at) / atDur[j].dur);
        const hidden = u <= 0;
        const clip = u >= 1 ? 'none' : `inset(-12% ${((1 - u) * 100).toFixed(1)}% -22% -4%)`;
        return (
          <span key={j} style={{display: 'inline-block', visibility: hidden ? 'hidden' : 'visible', clipPath: hidden ? undefined : clip}}>
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const ChalkErase: React.FC<{N: number; f0: number; x: number; y: number; w: number; h: number; dur: number}> = ({N, f0, x, y, w, h, dur}) => {
  const {fps} = useVideoConfig();
  const local = N - f0;
  const u = clamp01(local / Math.max(1, dur));
  const r = Math.min(2, Math.floor(u * 3));
  let along = u * 3 - r;
  if (r % 2 === 1) along = 1 - along;
  const rot = -8 + 6 * Math.sin((local / fps) * 30);
  if (u <= 0) return null;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, filter: 'blur(18px)', opacity: u, pointerEvents: 'none'}}>
        {[0, 1, 2].map((q) => (
          <div
            key={q}
            style={{
              position: 'absolute',
              left: x + 20 + (geoHash(q * 17.31) - 0.5) * 60,
              top: y + ((q + 0.2) / 3) * h,
              width: Math.max(10, w - 40),
              height: (h / 3) * 0.6,
              borderRadius: 30,
              background: `rgba(225,235,228,${(0.05 + 0.02 * q).toFixed(3)})`,
            }}
          />
        ))}
      </div>
      {local > 0 && local < dur && (
        <div
          style={{
            position: 'absolute',
            left: x + along * w - 95,
            top: y + ((r + 0.5) / 3) * h - 40,
            width: 190,
            height: 80,
            transform: `rotate(${rot.toFixed(1)}deg)`,
            transformOrigin: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{position: 'absolute', left: 0, top: 0, width: 190, height: 58, borderRadius: 8, background: '#3d4d63', boxShadow: '8px 14px 10px rgba(0,0,0,0.5)'}} />
          <div style={{position: 'absolute', left: 0, top: 50, width: 190, height: 22, borderRadius: 4, background: '#d9d4c7'}} />
        </div>
      )}
    </>
  );
};

export const chalkboardTheme: Theme = {
  id: 'chalkboard',
  palette: PALETTE,
  fonts: {heading: FONT_HEADING, body: FONT_BODY, num: FONT_NUM},

  Background: () => (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(ellipse 70% 60% at 50% 45%, #24473a, ${PALETTE.bg} 62%, #152b23 100%)`,
      }}
    />
  ),

  PostOverlay: () => (
    <>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          backgroundImage: `url(${staticFile('textures/dust.png')})`,
          backgroundSize: '512px 512px',
          mixBlendMode: 'screen',
          opacity: 0.34,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: 'radial-gradient(ellipse 94% 86% at 50% 46%, transparent 66%, rgba(8,18,12,0.4) 100%)',
          border: '14px solid #5a4632',
          boxSizing: 'border-box',
        }}
      />
    </>
  ),

  Heading: ({text, N, f0, x, y, maxW, size = 42, align = 'left', color = PALETTE.ink, delay = 0}) => {
    const fs = fitSize(text, maxW * 0.94, size, Math.max(18, size * 0.52), 1, 3);
    const w = textW(text, fs, 1, 3);
    const left = align === 'center' ? x - w / 2 : x;
    return <WriteText text={text} N={N} f0={f0} x={left} y={y} size={fs} color={color} spacing={3} rotate={-0.7} a={delay === 0 ? -8 : delay - 2} b={delay + Math.min(18, Math.max(8, text.length * 1.3))} />;
  },

  Body: ({text, N, f0, x, y, maxW, size = 24, align = 'left', color = PALETTE.ink, delay = 0, lineHeight = 1.48, singleLine = false}) => {
    if (singleLine) {
      const fs = fitSize(text, maxW * 0.96, size, 16, 1, 1.5);
      const w = textW(text, fs, 1, 1.5);
      const left = align === 'center' ? x - w / 2 : x;
      return <WriteText text={text} N={N} f0={f0} x={left} y={y} size={fs} color={color} spacing={1.5} rotate={-0.5} a={delay} b={delay + Math.min(12, Math.max(5, text.length * 0.7))} />;
    }
    const maxEm = Math.max(5, Math.floor(maxW / (size * 1.06 + 1.5)));
    const rows = wrapLines(text, maxEm);
    return (
      <>
        {rows.map((row, idx) => {
          const fs = fitSize(row, maxW * 0.96, size, 17, 1, 1.5);
          const w = textW(row, fs, 1, 1.5);
          const left = align === 'center' ? x - w / 2 : x;
          const rowStart = delay + idx * 4;
          return (
            <WriteText
              key={`${strHash(row)}-${idx}`}
              text={row}
              N={N}
              f0={f0}
              x={left}
              y={y + idx * (size * lineHeight)}
              size={fs}
              color={color}
              spacing={1.5}
              rotate={-0.5}
              a={rowStart}
              b={rowStart + Math.min(10, Math.max(4, row.length * 0.6))}
            />
          );
        })}
      </>
    );
  },

  Card: ({N, f0, x, y, w, h, delay = 0, accentColor = PALETTE.accent, highlight = false, seed = 11, children}) => {
    const d = ChalkGeo.rect(x, y, w, h, seed);
    const contentP = clamp01((N - f0 - delay - 4) / 12);
    return (
      <>
        <ChalkDash d={d} N={N} f0={f0} delay={delay - 1} dur={18} width={highlight ? 4.2 : 3.2} color={highlight ? accentColor : 'rgba(245,242,232,0.72)'} />
        <div style={{position: 'absolute', left: x, top: y, width: w, height: h, opacity: contentP, boxSizing: 'border-box'}}>
          <InsideCardCtx.Provider value={true}>{children}</InsideCardCtx.Provider>
        </div>
      </>
    );
  },

  Connector: ({x1, y1, x2, y2, N, f0, delay = 0, dur = 18, color = PALETTE.accent, arrow = true}) => {
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2 - (Math.abs(x2 - x1) > Math.abs(y2 - y1) ? 14 : 0);
    const segLen = Math.hypot(x2 - x1, y2 - y1);
    const head = Math.min(14, Math.max(8, segLen * 0.3));
    const d = arrow ? ChalkGeo.arrow(x1, y1, cx, cy, x2, y2, head) : ChalkGeo.line(x1, y1, x2, y2, Math.round(x1 + y1));
    return <ChalkDash d={d} N={N} f0={f0} delay={delay} dur={dur} width={3.4} color={color} />;
  },

  Icon: ({name, size = 36, N, f0, delay = 0, color = PALETTE.accent}) => {
    const p = clamp01((N - f0 - delay) / 16);
    if (!name || p <= 0) return null;
    const nodes = ICON_NODES[name];
    if (!nodes) throw new Error(`Unknown icon: ${name}`);
    const u = easeOutCubic(p);
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0, filter: 'blur(0.4px)', opacity: 0.94, transform: 'rotate(-1.2deg)'}}>
        {nodes.map(([tag, attrs], i) =>
          React.createElement(tag, {...attrs, key: i, pathLength: 1, strokeDasharray: 1, strokeDashoffset: (1 - u).toFixed(3)})
        )}
      </svg>
    );
  },

  SceneTransition: ({N, from, to, isFirst, isLast, children}) => {
    const inOp = isFirst ? 1 : 0.78 + 0.22 * clamp01((N - from + 1) / 6);
    const outOp = isLast ? 1 : 1 - 0.55 * clamp01((N - (to - 10)) / 10);
    return (
      <>
        <div style={{position: 'absolute', inset: 0, opacity: Math.min(inOp, outOp)}}>{children}</div>
        {!isLast && to - from > 28 && <ChalkErase N={N} f0={to - 16} x={60} y={54} w={1160} h={560} dur={16} />}
      </>
    );
  },

  Subtitle: ({text}) => (
    <SubtitlePill
      text={text}
      style={{
        borderRadius: 12,
        background: 'rgba(15,32,25,0.86)',
        border: '1.5px solid rgba(245,242,232,0.28)',
        color: PALETTE.ink,
        filter: 'blur(0.35px)',
      }}
    />
  ),

  StatNumber: ({value, decimals = 0, prefix = '', unit = '', N, f0, x, y, maxW, size = 96, seed = 77}) => {
    const txt = formatStatText(value, decimals, prefix, unit);
    const fs = fitSize(txt, maxW * 0.72, size, 30, 1.05);
    const w = textW(txt, fs, 1, 2);
    const rx = Math.min(maxW / 2 - 2, w * 0.56 + 48);
    const circD = ChalkGeo.circ(x + w * 0.5, y + fs * 0.58, rx, fs * 0.94 + 28, seed);
    return (
      <>
        <WriteText text={txt} N={N} f0={f0} x={x} y={y} size={fs} color={PALETTE.accent} spacing={2} rotate={-1.1} a={-4} b={18} />
        <ChalkDash d={circD} N={N} f0={f0} delay={8} dur={20} width={3.8} color={PALETTE.accent3} />
      </>
    );
  },

  Badge: ({text, N, f0, x, y, color = PALETTE.accent, delay = 0}) => {
    const fs = fitSize(text, 140, 18, 13, 1, 1.2);
    const w = Math.min(168, textW(text, fs, 1, 1.2) + 22);
    const d = ChalkGeo.rect(x, y, w, 34, Math.round(x + y));
    return (
      <>
        <ChalkDash d={d} N={N} f0={f0} delay={delay} dur={14} width={2.4} color={color} />
        <WriteText text={text} N={N} f0={f0} x={x + 11} y={y + 6} size={fs} color={color} spacing={1.2} rotate={-0.6} a={delay + 3} b={delay + 12} />
      </>
    );
  },
};
