import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, useFilm, usePreloadTexture} from '../../core';
import {useMangaPalette} from './stage';

export const JojoSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => {
  usePreloadTexture('textures/newsprint.png');
  const colors = useMangaPalette();
  const {width = 1920, height = 1080} = useFilm();
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '360px 360px',
          opacity: 0.14,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 5,
          background: colors.accent,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 5,
          width: 110,
          height: '100%',
          background: colors.field,
          clipPath: 'polygon(0 0, 100% 0, 58% 100%, 0 100%)',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: 0,
          top: 5,
          width: 110,
          height: '100%',
          background: colors.counter,
          clipPath: 'polygon(42% 0, 100% 0, 100% 100%, 0 100%)',
          opacity: 0.85,
          pointerEvents: 'none',
        }}
      />
    </>
  );

  return (
    <Subtitles
      theme={{
        bandBg: `linear-gradient(180deg, #151126 0%, ${colors.ink} 100%)`,
        borderTop: `6px solid ${colors.ink}`,
        fontFamily: FONT_SANS,
        fontSize: width < height ? 48 : 60,
        fontWeight: 800,
        textColor: colors.light,
        accentColor: colors.accent,
        accent2Color: colors.counter,
        accentTextColor: colors.ink,
        accent2TextColor: colors.ink,
        bandDecor,
        highlights,
        emphasis,
      }}
    />
  );
};
