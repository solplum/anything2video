import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, useFilm, usePreloadTexture, type SubtitleTheme} from '../../core';
import {CEL_COLORS as colors} from './palette';

export const CelSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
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
          backgroundSize: '400px 400px',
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
          borderTop: '2px dashed rgba(33, 29, 48, 0.28)',
          pointerEvents: 'none',
        }}
      />
    </>
  );

  return (
    <Subtitles
      theme={{
        ...props,
        bandBg: `linear-gradient(180deg, ${colors.subtitleBand} 0%, #ead7b0 100%)`,
        borderTop: `4px solid ${colors.ink}`,
        fontFamily: FONT_SANS,
        fontWeight: 900,
        fontSize: width < height ? 48 : 56,
        textColor: colors.ink,
        accentColor: colors.coral,
        accent2Color: colors.teal,
        accentTextColor: '#18130e',
        accent2TextColor: '#18130e',
        bandDecor,
      }}
    />
  );
};
