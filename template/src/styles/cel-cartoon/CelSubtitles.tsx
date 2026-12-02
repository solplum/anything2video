import React from 'react';
import {FONT_SANS, Subtitles, useFilm, type SubtitleTheme} from '../../core';
import {CEL_COLORS as colors} from './palette';

export const CelSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
  const {width = 1920, height = 1080} = useFilm();
  return <Subtitles theme={{
    ...props,
    bandBg: colors.paper, borderTop: `4px solid ${colors.ink}`,
    fontFamily: FONT_SANS, fontWeight: 900, fontSize: width < height ? 48 : 56,
    textColor: colors.ink, accentColor: colors.yellow, accent2Color: colors.teal,
    accentTextColor: colors.ink, accent2TextColor: colors.ink,
  }} />;
};
