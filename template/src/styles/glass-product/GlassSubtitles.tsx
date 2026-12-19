import React from 'react';
import {FONT_SANS, Subtitles, type SubtitleTheme} from '../../core';
import {GLASS_COLORS as C} from './palette';
import {TUNABLES} from './tunables';

const {reflectionHeight, reflectionOpacity, reflectionSpan} = TUNABLES.subtitles;

export const GlassSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => (
  <Subtitles theme={{
    bandBg: 'linear-gradient(180deg, #080e1a, #060a13)',
    borderTop: '1px solid transparent',
    bandDecor: <div aria-hidden="true" style={{
      position: 'absolute', top: -1, height: reflectionHeight, width: `${reflectionSpan * 100}%`,
      background: 'radial-gradient(ellipse at 50% 0%, #ceefff, transparent 72%)',
      opacity: reflectionOpacity, pointerEvents: 'none',
    }} />,
    fontFamily: FONT_SANS, fontWeight: 650, textColor: C.ink, accentColor: C.cyan, accent2Color: C.indigo,
    accentTextColor: C.studio, accent2TextColor: C.studio, ...props,
  }} />
);
