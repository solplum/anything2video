import React from 'react';
import {staticFile} from 'remotion';
import {FONT_SANS, Subtitles, useFilm, usePreloadTexture} from '../../core';
import {KINETIC_COLORS, getScreenPolarity, type PolarityMode} from './palette';

export const KineticSubtitles: React.FC<{
  polarity: PolarityMode;
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({polarity, highlights, emphasis}) => {
  usePreloadTexture('textures/newsprint.png');
  const pal = getScreenPolarity(polarity);
  const {width = 1920, height = 1080} = useFilm();
  const isInkBand = pal.subBg === KINETIC_COLORS.ink;
  const bandDecor = (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/newsprint.png')}")`,
          backgroundSize: '440px 440px',
          opacity: isInkBand ? 0.16 : 0.34,
          mixBlendMode: isInkBand ? 'screen' : 'multiply',
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: 18,
          backgroundColor: KINETIC_COLORS.vermilion,
          pointerEvents: 'none',
        }}
      />
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 40,
          top: 18,
          fontFamily: FONT_SANS,
          fontWeight: 800,
          fontSize: 16,
          letterSpacing: '0.18em',
          color: pal.subFg,
          opacity: 0.48,
          pointerEvents: 'none',
        }}
      >
        SWISS // TYPE
      </div>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          right: Math.round(44 * (width / 1920)),
          top: 18,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          opacity: 0.56,
          pointerEvents: 'none',
        }}
      >
        <div style={{width: 24, height: 4, backgroundColor: pal.subAccent}} />
        <div style={{width: 10, height: 10, borderRadius: '50%', backgroundColor: pal.subFg}} />
      </div>
    </>
  );
  return (
    <Subtitles
      theme={{
        bandBg: pal.subBg,
        borderTop: pal.subBorder,
        textColor: pal.subFg,
        accentColor: pal.subAccent,
        accent2Color: pal.fg,
        fontFamily: FONT_SANS,
        fontWeight: 800,
        fontSize: width < height ? 48 : 58,
        highlights,
        emphasis,
        bandDecor,
      }}
    />
  );
};
