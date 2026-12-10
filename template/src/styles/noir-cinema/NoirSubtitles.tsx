import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SERIF, Subtitles, useFilm, usePreloadTexture, type SubtitleTheme} from '../../core';
import {NOIR_COLORS as C} from './palette';

export const NoirSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => {
  usePreloadTexture('textures/dust.png');
  const {width = 1920, height = 1080} = useFilm();
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.1,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 44,
          right: 44,
          top: 8,
          height: 1,
          background:
            'linear-gradient(90deg, rgba(244,240,231,0) 0%, rgba(244,240,231,0.34) 50%, rgba(244,240,231,0) 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: '50%',
          top: 3,
          width: 10,
          height: 10,
          transform: 'translateX(-50%) rotate(45deg)',
          backgroundColor: C.ivory,
          opacity: 0.72,
          pointerEvents: 'none',
        }}
      />
    </>
  );

  return (
    <Subtitles
      theme={{
        bandBg: 'linear-gradient(180deg, #121216 0%, #070709 100%)',
        borderTop: '1px solid rgba(244, 240, 231, 0.34)',
        fontFamily: FONT_SERIF,
        fontWeight: 700,
        fontSize: width < height ? 46 : 56,
        textColor: C.ivory,
        accentColor: C.ivory,
        accent2Color: C.warmMid,
        accentTextColor: C.black,
        accent2TextColor: C.black,
        bandDecor,
        ...props,
      }}
    />
  );
};
