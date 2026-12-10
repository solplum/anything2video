import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, useFilm, usePreloadTexture, type SubtitleTheme} from '../../core';
import {ANATOMY} from './palette';

export function AnatomySubtitles({highlights, emphasis}: Pick<SubtitleTheme, 'highlights' | 'emphasis'>) {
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
          opacity: 0.09,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          top: 7,
          height: 1,
          background:
            'linear-gradient(90deg, rgba(228,184,90,0.45) 0%, rgba(56,189,248,0.18) 50%, rgba(228,184,90,0.45) 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 36,
          top: -2,
          width: 72,
          height: 3,
          backgroundColor: ANATOMY.goldChaton,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: 36,
          top: -2,
          width: 72,
          height: 3,
          backgroundColor: ANATOMY.goldChaton,
          pointerEvents: 'none',
        }}
      />
    </>
  );

  return (
    <Subtitles
      theme={{
        bandBg: 'linear-gradient(180deg, rgba(12, 20, 32, 0.96) 0%, rgba(7, 12, 20, 0.99) 100%)',
        borderTop: '2px solid rgba(56, 189, 248, 0.52)',
        textColor: ANATOMY.ink,
        accentColor: ANATOMY.cyan,
        accent2Color: ANATOMY.amber,
        accentTextColor: '#07111c',
        accent2TextColor: '#1a1103',
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: width < height ? 48 : 56,
        highlights,
        emphasis,
        bandDecor,
      }}
    />
  );
}
