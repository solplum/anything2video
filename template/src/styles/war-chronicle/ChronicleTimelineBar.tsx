import React from 'react';
import {breathe, FONT_MONO, FONT_SERIF, seg, useFilm} from '../../core';
import {CHRONICLE_COLORS as C} from './palette';

export type ChronicleMilestone = {year: number; label: string};
export type ChronicleTimelineBarProps = {
  startYear: number;
  endYear: number;
  startFrame: number;
  endFrame: number;
  milestones?: readonly ChronicleMilestone[];
  y?: number;
};

function yearIndex(year: number): number {
  if (!Number.isSafeInteger(year) || year === 0) {
    throw new Error('ChronicleTimelineBar years must be nonzero integers (negative BCE, positive CE)');
  }
  return year > 0 ? year - 1 : year;
}

export const ChronicleTimelineBar: React.FC<ChronicleTimelineBarProps> = ({
  startYear, endYear, startFrame, endFrame, milestones = [], y = 24,
}) => {
  const {frame, width, safeBottom} = useFilm();
  const leftYear = yearIndex(startYear);
  const rightYear = yearIndex(endYear);
  const p = seg(frame, startFrame, endFrame);
  const position = leftYear + p * (rightYear - leftYear);
  const year = Math.round(position);
  const marks = milestones.map((mark) => ({...mark, at: yearIndex(mark.year)}))
    .sort((a, b) => b.at - a.at);
  const active = marks.find((mark) => mark.at <= year);
  const narrow = width < 1200;
  const margin = narrow ? 36 : 52;
  const railLeft = narrow ? 254 : 310;
  const railRight = marks.length ? (narrow ? 252 : 348) : 26;
  const railWidth = width - 2 * margin - railLeft - railRight;
  const tickCount = narrow ? 14 : 24;
  const top = Math.max(0, Math.min(y, safeBottom - 62));
  const format = year < 0 ? `${-year} BCE` : `${year + 1} CE`;
  return (
    <div style={{
      position: 'absolute', left: margin, right: margin, top, height: 62, boxSizing: 'border-box',
      display: 'flex', alignItems: 'center', pointerEvents: 'none',
      color: C.paper, background: `linear-gradient(90deg, ${C.bandBg}, #342c21 68%, ${C.bandBg})`,
      border: `1px solid ${C.bronze}`, boxShadow: '0 3px 0 #594a3747',
    }}>
      <div style={{
        paddingLeft: 17, font: `600 40px/1 ${FONT_MONO}`, fontVariantNumeric: 'tabular-nums',
        width: railLeft - 24, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }} title={format}>{format}</div>
      <div aria-hidden="true" style={{position: 'absolute', left: railLeft, width: railWidth, height: 34}}>
        <div style={{position: 'absolute', inset: '18px 0 auto', height: 1, background: '#ae9973'}} />
        <div style={{
          position: 'absolute', top: 17, left: 0, height: 3, background: C.bronze,
          width: `${100 * (leftYear === rightYear ? 0.5 : p)}%`,
        }} />
        {Array.from({length: tickCount + 1}, (_, i) => <i key={i} style={{
          position: 'absolute', left: `${100 * i / tickCount}%`, bottom: 15, width: 1,
          height: i % 4 ? 5 : 10, background: '#ae9973',
        }} />)}
        {marks.map((mark, i) => {
          const t = rightYear === leftYear ? (mark.at === leftYear ? 0.5 : -1) : (mark.at - leftYear) / (rightYear - leftYear);
          if (t < 0 || t > 1) return null;
          const activeScale = active === mark ? breathe(11, frame, 0.14, 1.2) : 1;
          return <i key={i} style={{
            position: 'absolute', top: 18, left: `${100 * t}%`, width: 9, height: 9,
            transform: `translate(-50%, -50%) rotate(45deg) scale(${activeScale})`, border: `1px solid ${C.bronze}`,
            background: active === mark ? C.bronze : C.bandBg,
          }} />;
        })}
        <div style={{
          position: 'absolute', left: `${100 * (leftYear === rightYear ? 0.5 : p)}%`,
          top: 3, width: 12, height: 29, transform: 'translateX(-50%)', background: C.paper,
          clipPath: 'polygon(0 0, 100% 0, 100% 30%, 65% 50%, 65% 100%, 35% 100%, 35% 50%, 0 30%)',
        }} />
      </div>
      {active && <div style={{
        position: 'absolute', right: 16, left: railLeft + railWidth + 18,
        textAlign: 'right', font: `700 40px/1.12 ${FONT_SERIF}`,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }} title={active.label}>{active.label}</div>}
    </div>
  );
};
