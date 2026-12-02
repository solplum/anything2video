import React from 'react';
import {FONT_SANS, Subtitles, useFilm, type SubtitleTheme} from '../../core';
import {PLOTTER_COLORS as colors} from './palette';

export const PlotterSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
  const {width = 1920, height = 1080} = useFilm();
  return <Subtitles theme={{
    ...props,
    bandBg: colors.paper, borderTop: `2px solid ${colors.index}`,
    fontFamily: FONT_SANS, fontWeight: 700, fontSize: width < height ? 48 : 56,
    textColor: colors.ink, accentColor: colors.yellow, accent2Color: colors.mint,
    accentTextColor: colors.ink, accent2TextColor: colors.ink,
  }} />;
};
