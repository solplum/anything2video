import React from 'react';
import {FONT_SANS, Subtitles, type SubtitleTheme} from '../../core';
import {GLASS_COLORS as C} from './palette';

export const GlassSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => (
  <Subtitles theme={{
    bandBg: C.studio, borderTop: `1px solid ${C.specular}`, fontFamily: FONT_SANS,
    fontWeight: 650, textColor: C.ink, accentColor: C.cyan, accent2Color: C.indigo,
    accentTextColor: C.studio, accent2TextColor: C.studio, ...props,
  }} />
);
