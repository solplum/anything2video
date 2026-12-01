import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {FLAT_COLORS} from './palette';

export const FlatSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: FLAT_COLORS.subBand,
      borderTop: `4px solid ${FLAT_COLORS.cobalt}`,
      fontFamily: FONT_SANS,
      fontSize: 58,
      fontWeight: 700,
      textColor: FLAT_COLORS.ivory,
      accentColor: FLAT_COLORS.coral,
      accent2Color: FLAT_COLORS.mustard,
      accentTextColor: '#ffffff',
      accent2TextColor: '#162032',
      highlights,
      emphasis,
      textShadow: 'none',
    }}
  />
);
