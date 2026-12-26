import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SERIF, Subtitles, usePreloadTexture} from '../../core';
import {COLLAGE_COLORS} from './palette';

export const PaperCollageSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => {
  usePreloadTexture('textures/newsprint.png');
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.18,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 24,
          right: 24,
          top: 10,
          borderTop: `2px dashed ${COLLAGE_COLORS.kraft}`,
          opacity: 0.52,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: 44,
          height: 44,
          backgroundColor: COLLAGE_COLORS.kraft,
          clipPath: 'polygon(0 0, 100% 0, 0 100%)',
          opacity: 0.85,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          width: 44,
          height: 44,
          backgroundColor: COLLAGE_COLORS.terracotta,
          clipPath: 'polygon(0 0, 100% 0, 100% 100%)',
          opacity: 0.85,
          pointerEvents: 'none',
        }}
      />
    </>
  );
  return (
    <Subtitles
      theme={{
        bandBg: COLLAGE_COLORS.subBand,
        borderTop: `4px solid ${COLLAGE_COLORS.ochre}`,
        fontFamily: FONT_SERIF,
        fontSize: 58,
        fontWeight: 700,
        textColor: COLLAGE_COLORS.cream,
        accentColor: COLLAGE_COLORS.terracotta,
        accent2Color: COLLAGE_COLORS.ochre,
        accentTextColor: '#ffffff',
        accent2TextColor: '#261f1a',
        highlights,
        emphasis,
        textShadow: '0 2px 6px rgba(0, 0, 0, 0.6)',
        bandDecor,
      }}
    />
  );
};
