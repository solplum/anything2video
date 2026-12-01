import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {getScreenPolarity, type PolarityMode} from './palette';

export const KineticSubtitles: React.FC<{
  polarity: PolarityMode;
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({polarity, highlights, emphasis}) => {
  const pal = getScreenPolarity(polarity);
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
        fontSize: 58,
        highlights,
        emphasis,
      }}
    />
  );
};
