import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, useFilm, usePreloadTexture, type SubtitleTheme} from '../../core';
import {PLOTTER_COLORS as colors} from './palette';

export const PlotterSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
  usePreloadTexture('textures/rice_paper.png');
  const {width = 1920, height = 1080} = useFilm();
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.24,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 5,
          height: 2,
          borderTop: `1.5px solid ${colors.axis}`,
          opacity: 0.45,
          pointerEvents: 'none',
        }}
      />
    </>
  );

  return (
    <Subtitles
      theme={{
        ...props,
        bandBg: `linear-gradient(180deg, ${colors.paperLight} 0%, #eae2cf 100%)`,
        borderTop: `3px solid ${colors.ink}`,
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: width < height ? 48 : 56,
        textColor: colors.ink,
        accentColor: colors.yellow,
        accent2Color: colors.mint,
        accentTextColor: colors.ink,
        accent2TextColor: colors.ink,
        bandDecor,
      }}
    />
  );
};
