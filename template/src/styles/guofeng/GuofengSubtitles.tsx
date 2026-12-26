import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SERIF, Subtitles, usePreloadTexture} from '../../core';
import {GUOFENG_COLORS} from './palette';

export const GuofengSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => {
  usePreloadTexture('textures/rice_paper.png');
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
          backgroundSize: '440px 440px',
          opacity: 0.45,
          mixBlendMode: 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 36,
          right: 36,
          top: 9,
          borderTop: `1.5px solid ${GUOFENG_COLORS.silkTrim}`,
          opacity: 0.68,
          pointerEvents: 'none',
        }}
      />
      {/* Left & right Song brocade scroll corner accents */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 18,
          backgroundColor: GUOFENG_COLORS.brocade,
          borderRight: `2px solid ${GUOFENG_COLORS.silkTrim}`,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: 18,
          backgroundColor: GUOFENG_COLORS.brocade,
          borderLeft: `2px solid ${GUOFENG_COLORS.silkTrim}`,
          pointerEvents: 'none',
        }}
      />
    </>
  );
  return (
    <Subtitles
      theme={{
        bandBg: `linear-gradient(180deg, ${GUOFENG_COLORS.paper}, ${GUOFENG_COLORS.paperWarm})`,
        borderTop: `3px solid ${GUOFENG_COLORS.silkTrim}`,
        fontFamily: FONT_SERIF,
        fontSize: 58,
        fontWeight: 700,
        textColor: GUOFENG_COLORS.inkDense,
        accentColor: GUOFENG_COLORS.vermilion,
        accent2Color: GUOFENG_COLORS.mineralBlue,
        highlights,
        emphasis,
        textShadow: '0 1px 0 rgba(255, 252, 244, 0.72)',
        bandDecor,
      }}
    />
  );
};
