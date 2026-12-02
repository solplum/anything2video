import React from 'react';
import {FONT_SERIF, Subtitles, type SubtitleTheme} from '../../core';
import {NOIR_COLORS as C} from './palette';

export const NoirSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => (
  <Subtitles theme={{
    bandBg: C.matte, borderTop: '1px solid #3c3c40',
    fontFamily: FONT_SERIF, fontWeight: 700, textColor: C.silver, accentColor: C.silver,
    accent2Color: C.mid, accentTextColor: C.black, accent2TextColor: C.black, ...props,
  }} />
);
