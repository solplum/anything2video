import React from 'react';
import {FONT_SERIF, Subtitles, type SubtitleTheme} from '../../core';
import {CHRONICLE_COLORS as C} from './palette';

export const ChronicleSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => (
  <Subtitles theme={{
    bandBg: C.bandBg, borderTop: `2px solid ${C.bronze}`, fontFamily: FONT_SERIF, fontWeight: 700,
    textColor: C.paper, accentColor: C.crimson, accentTextColor: '#fff6e6',
    accent2Color: C.bronze, accent2TextColor: C.ink, ...props,
  }} />
);
