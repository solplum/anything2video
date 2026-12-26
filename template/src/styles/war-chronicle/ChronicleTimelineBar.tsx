import React from 'react';
import {clamp01, FONT_MONO, FONT_SERIF, seg, useFilm} from '../../core';
import {CHRONICLE_COLORS as C} from './palette';
import {TUNABLES} from './tunables';

const T = TUNABLES.furniture;

export type ChronicleMilestone = {year: number; label: string; progress?: number};
export type ChronicleTimelineBarProps = {
  startYear: number;
  endYear: number;
  startFrame: number;
  endFrame: number;
  milestones?: readonly ChronicleMilestone[];
  yearFormat?: 'en' | 'zh';
  y?: number;
};

function yearIndex(year: number): number {
  if (!Number.isSafeInteger(year) || year === 0) {
    throw new Error('ChronicleTimelineBar years must be nonzero integers (negative BCE, positive CE)');
  }
  return year > 0 ? year - 1 : year;
}

export const ChronicleTimelineBar: React.FC<ChronicleTimelineBarProps> = ({
  startYear, endYear, startFrame, endFrame, milestones = [], yearFormat = 'en', y = 24,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const leftYear = yearIndex(startYear);
  const rightYear = yearIndex(endYear);
  const p = seg(frame, startFrame, endFrame);
  const singleYear = leftYear === rightYear;
  const position = leftYear + p * (rightYear - leftYear);
  const year = Math.round(position);
  const sameYearMarks = singleYear ? milestones.filter((m) => yearIndex(m.year) === leftYear) : [];
  const marks = milestones.map((mark) => {
    const at = yearIndex(mark.year);
    let t: number;
    if (singleYear) {
      if (at !== leftYear) {
        t = -1;
      } else if (mark.progress !== undefined && Number.isFinite(mark.progress)) {
        t = clamp01(mark.progress);
      } else if (sameYearMarks.length <= 1) {
        t = 0.5;
      } else {
        const idx = sameYearMarks.indexOf(mark);
        t = idx / sameYearMarks.length;
      }
    } else {
      t = mark.progress !== undefined && Number.isFinite(mark.progress)
        ? clamp01(mark.progress)
        : (at - leftYear) / (rightYear - leftYear);
    }
    return {...mark, at, t};
  });
  const active = singleYear
    ? [...marks]
        .filter((m) => m.t >= 0 && m.t <= 1)
        .sort((a, b) => b.t - a.t)
        .find((m) => (sameYearMarks.length <= 1 && m.progress === undefined ? true : m.t <= p + 1e-6))
    : [...marks].sort((a, b) => b.at - a.at).find((mark) => mark.at <= year);
  const margin = T.timelineMarginWide;
  const railLeft = yearFormat === 'zh' ? 324 : 310;
  const railRight = marks.length ? (yearFormat === 'zh' ? 396 : 348) : 26;
  const railWidth = width - 2 * margin - railLeft - railRight;
  const tickCount = 24;
  const top = Math.max(0, Math.min(y, safeBottom - T.timelineHeight));
  const cursor = singleYear ? (sameYearMarks.length <= 1 && sameYearMarks[0]?.progress === undefined && milestones.length === 1 ? 0.5 : p) : p;
  const format = yearFormat === 'zh'
    ? (year < 0 ? `公元前${-year}年` : `公元${year + 1}年`)
    : (year < 0 ? `${-year} BCE` : `${year + 1} CE`);
  return (
    <div style={{
      position: 'absolute', left: margin, right: margin, top, height: T.timelineHeight, boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', pointerEvents: 'none',
      color: C.paper, background: `linear-gradient(#4b3724, ${C.bandBg} 24% 78%, #423120)`,
      border: `1px solid ${C.bronze}`, boxShadow: 'inset 0 0 0 3px #2c2117, inset 0 0 0 4px #967348, 1px 4px 0 #38231670',
    }}>
      {[false, true].map((right) => <i key={String(right)} aria-hidden="true" style={{
        position: 'absolute', [right ? 'right' : 'left']: 9, width: 7, height: 7, borderRadius: '50%',
        background: 'linear-gradient(135deg, #fff0ad 12%, #bc914e 48%, #624726 88%)',
        boxShadow: '1px 1px 0 #100e08',
      }} />)}
      <div style={{
        paddingLeft: 23,
        fontFamily: yearFormat === 'zh' ? FONT_SERIF : FONT_MONO,
        fontWeight: 700,
        fontSize: yearFormat === 'zh' ? 34 : 40,
        lineHeight: 1.1,
        fontVariantNumeric: 'tabular-nums',
        width: railLeft - 24,
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
      }} title={format}>{format}</div>
      <div aria-hidden="true" style={{position: 'absolute', left: railLeft, width: railWidth, height: 34}}>
        <div style={{position: 'absolute', inset: '18px 0 auto', height: 1, background: '#ae9973'}} />
        <div style={{
          position: 'absolute', top: 17, left: 0, height: 3, background: 'linear-gradient(90deg,#976f38,#ebc67a)',
          width: `${100 * cursor}%`,
        }} />
        {Array.from({length: tickCount * 2 + 1}, (_, i) => <i key={i} style={{
          position: 'absolute', left: `${50 * i / tickCount}%`, bottom: 15, width: 1,
          height: i % 2 ? 4 : i % 4 ? 8 : 13, boxShadow: '1px 1px 0 #070503', background: '#ae9973',
        }} />)}
        {marks.map((mark, i) => {
          const t = mark.t;
          if (t < 0 || t > 1) return null;
          const age = frame - (startFrame + t * (endFrame - startFrame));
          const stamp = Math.sin(Math.PI * clamp01(age / T.stampFrames));
          const activeScale = active === mark ? 1.16 + 0.44 * stamp : 1;
          return <i key={i} style={{
            position: 'absolute', top: 18, left: `${100 * t}%`, width: 9, height: 9,
            transform: `translate(-50%, -50%) rotate(45deg) scale(${activeScale})`, border: `1px solid ${C.bronze}`,
            background: active === mark ? '#f6d28b' : C.bandBg,
            outline: active === mark ? '1px solid #ceae72' : undefined, outlineOffset: 3,
          }} />;
        })}
        <div style={{
          position: 'absolute', left: `${100 * cursor}%`,
          top: 3, width: 12, height: 29, transform: 'translateX(-50%)',
          background: `linear-gradient(90deg, ${C.paper} 43%, ${C.crimson} 43% 57%, ${C.paper} 57%)`,
          clipPath: 'polygon(0 0, 100% 0, 100% 30%, 65% 50%, 65% 100%, 35% 100%, 35% 50%, 0 30%)',
        }} />
      </div>
      {active && <div style={{
        position: 'absolute', right: 30, left: railLeft + railWidth + 16,
        textAlign: 'right', fontFamily: FONT_SERIF, fontWeight: 700, fontSize: active.label.length > 8 ? 27 : 30, lineHeight: 1.15,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }} title={active.label}>{active.label}</div>}
    </div>
  );
};
