import React from 'react';
import {clamp01} from '../../../core';
import {NOIR_COLORS as C} from '../palette';

export const CinemaViewfinderMarks: React.FC<{label?: string}> = ({label = '2.39:1 ANAMORPHIC · 35MM'}) => (
  <div aria-hidden="true" style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <svg viewBox="0 0 1000 420" preserveAspectRatio="none" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
      <g stroke="rgba(232, 231, 227, 0.34)" strokeWidth={1.05} fill="none">
        <polyline points="22,52 22,20 58,20" />
        <polyline points="942,20 978,20 978,52" />
        <polyline points="22,368 22,400 58,400" />
        <polyline points="942,400 978,400 978,368" />
        <line x1={490} y1={210} x2={510} y2={210} opacity={0.35} />
        <line x1={500} y1={200} x2={500} y2={220} opacity={0.35} />
      </g>
    </svg>
    <div
      style={{
        position: 'absolute',
        right: 34,
        bottom: 16,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        fontSize: 15,
        letterSpacing: '0.18em',
        color: 'rgba(232, 231, 227, 0.44)',
      }}
    >
      {label}
    </div>
  </div>
);

export const OpticalLensScale: React.FC<{
  side: 'left' | 'right';
  title: string;
  valueText: string;
  subText: string;
  progress: number;
  ticks: readonly string[];
  compact?: boolean;
  dockedStyle?: React.CSSProperties;
}> = ({side, title, valueText, subText, progress, ticks, compact = false, dockedStyle}) => {
  const pct = clamp01(progress) * 100;
  return (
    <div
      style={{
        position: 'absolute',
        [side]: compact ? 24 : 52,
        top: compact ? '24%' : '26%',
        width: compact ? 210 : 276,
        padding: compact ? '12px 14px' : '16px 20px',
        background: 'rgba(7,7,8,0.78)',
        borderTop: `1px solid rgba(232, 231, 227, 0.65)`,
        borderBottom: `1px solid rgba(232, 231, 227, 0.28)`,
        [side === 'left' ? 'borderLeft' : 'borderRight']: '1px solid rgba(232, 231, 227, 0.5)',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        color: C.ivory,
        pointerEvents: 'none',
        ...dockedStyle,
      }}
    >
      <div style={{fontSize: compact ? 15 : 19, letterSpacing: '0.16em', color: C.warmMid}}>{title}</div>
      <div style={{fontSize: compact ? 36 : 48, fontWeight: 700, lineHeight: 1.08, marginTop: 4, color: C.ivory}}>
        {valueText}
      </div>
      <div style={{position: 'relative', height: 26, marginTop: 10, borderBottom: '1px solid rgba(232,231,227,0.34)'}}>
        {Array.from({length: 25}, (_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: `${(i / 24) * 100}%`,
              bottom: 0,
              width: 1,
              height: i % 6 === 0 ? 15 : i % 3 === 0 ? 10 : 5,
              background: i % 3 === 0 ? C.ivory : 'rgba(232,231,227,0.4)',
            }}
          />
        ))}
        <div
          style={{
            position: 'absolute',
            left: `${pct.toFixed(1)}%`,
            bottom: 0,
            width: 6,
            height: 22,
            transform: 'translateX(-3px)',
            background: C.ivory,
            clipPath: 'polygon(0 0,100% 0,100% 80%,50% 100%,0 80%)',
          }}
        />
      </div>
      <div style={{display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: compact ? 13 : 15, color: C.warmMid}}>
        {ticks.map((tk) => (
          <span key={tk}>{tk}</span>
        ))}
      </div>
      <div style={{fontSize: compact ? 17 : 21, marginTop: 10, color: C.silver, letterSpacing: '0.04em'}}>{subText}</div>
    </div>
  );
};
