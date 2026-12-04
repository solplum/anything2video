import React from 'react';
import {FONT_SERIF, Subtitles, useFilm, type SubtitleTheme} from '../../../core';
import {WOODCUT_COLORS as colors} from './palette';

export const WoodcutSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
  const {width = 1920, height = 1080} = useFilm();
  return <Subtitles theme={{
    ...props,
    bandBg: `repeating-linear-gradient(178deg, transparent 0 13px, #ad8e6518 14px 15px), ${colors.paper}`,
    borderTop: `5px double ${colors.ink}`,
    fontFamily: FONT_SERIF, fontWeight: 800, fontSize: width < height ? 48 : 56,
    textColor: colors.ink, accentColor: colors.vermilion, accent2Color: colors.prussian,
    textShadow: '0 1px #fff9ec',
  }} />;
};
