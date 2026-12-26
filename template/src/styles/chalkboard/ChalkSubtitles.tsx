import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, usePreloadTexture} from '../../core';
import {CHALK_COLORS} from './slate';

export const ChalkSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => {
  usePreloadTexture('textures/dust.png');
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: 10,
          background: `linear-gradient(180deg, ${CHALK_COLORS.woodLight} 0%, ${CHALK_COLORS.wood} 58%, ${CHALK_COLORS.woodDark} 100%)`,
          opacity: 0.72,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '420px 420px',
          opacity: 0.16,
          mixBlendMode: 'screen',
          pointerEvents: 'none',
        }}
      />
    </>
  );
  return (
    <Subtitles
      theme={{
        bandBg: '#0a140f',
        borderTop: '3px dashed rgba(237, 241, 236, 0.28)',
        textColor: CHALK_COLORS.white,
        accentColor: CHALK_COLORS.accent,
        accent2Color: '#4c7b5c',
        fontFamily: FONT_SANS,
        fontWeight: 700,
        fontSize: 58,
        highlights,
        emphasis,
        bandDecor,
      }}
    />
  );
};
