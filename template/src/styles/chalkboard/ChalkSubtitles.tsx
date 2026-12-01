import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {CHALK_COLORS} from './slate';

export const ChalkSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: 'rgba(10, 20, 15, 0.94)',
      borderTop: '3px dashed rgba(237, 241, 236, 0.28)',
      textColor: CHALK_COLORS.white,
      accentColor: CHALK_COLORS.accent,
      accent2Color: '#4c7b5c',
      fontFamily: FONT_SANS,
      fontWeight: 700,
      fontSize: 58,
      highlights,
      emphasis,
    }}
  />
);
