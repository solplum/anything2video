import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {DARK_TECH_COLORS} from './palette';

export const DarkTechSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: DARK_TECH_COLORS.subBand,
      borderTop: '1px solid rgba(45, 226, 230, 0.38)',
      fontFamily: FONT_SANS,
      fontSize: 58,
      fontWeight: 700,
      textColor: DARK_TECH_COLORS.textPrimary,
      accentColor: DARK_TECH_COLORS.cyan,
      accent2Color: DARK_TECH_COLORS.amber,
      accentTextColor: '#07111a',
      accent2TextColor: '#1a0f04',
      highlights,
      emphasis,
      textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)',
    }}
  />
);
