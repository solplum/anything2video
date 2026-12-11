import React from 'react';
import {staticFile} from 'remotion';
import {FONT_MONO, FONT_SANS, Subtitles, useFilm, usePreloadTexture, type SubtitleTheme} from '../../core';
import {PRISM_COLORS, getPrismPolarity, type PrismPolarity} from './palette';

export interface PrismSubtitlesProps extends Pick<SubtitleTheme, 'highlights' | 'emphasis'> {
  polarity?: PrismPolarity;
}

export const PrismSubtitles: React.FC<PrismSubtitlesProps> = ({polarity = 'obsidian', highlights, emphasis}) => {
  usePreloadTexture('textures/dust.png');
  const pal = getPrismPolarity(polarity);
  const {width, height} = useFilm();
  const isPortrait = width < height;

  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.08,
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
          height: 3,
          background: `linear-gradient(90deg, ${PRISM_COLORS.cobalt} 0%, ${PRISM_COLORS.lime} 50%, ${PRISM_COLORS.magenta} 100%)`,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: isPortrait ? 28 : 44,
          top: 16,
          fontFamily: FONT_MONO,
          fontSize: 14,
          letterSpacing: '0.18em',
          color: pal.subAccent,
          opacity: 0.72,
          pointerEvents: 'none',
        }}
      >
        PRISM // REEL
      </div>
    </>
  );

  return (
    <Subtitles
      theme={{
        bandBg: 'linear-gradient(180deg, #0b0c12 0%, #060609 100%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.14)',
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: isPortrait ? 46 : 56,
        textColor: pal.subFg,
        accentColor: pal.subAccent,
        accent2Color: PRISM_COLORS.goldHot,
        accentTextColor: PRISM_COLORS.ink,
        accent2TextColor: PRISM_COLORS.ink,
        highlights,
        emphasis,
        bandDecor,
      }}
    />
  );
};
