import React from 'react';
import {FONT_SERIF, Subtitles} from '../../core';
import {PRINT_COLORS} from './palette';

export const PrintSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: 'linear-gradient(180deg, rgba(239, 231, 213, 0.92) 0%, rgba(227, 215, 188, 0.98) 100%)',
      borderTop: '3px double rgba(36, 32, 29, 0.65)',
      fontFamily: FONT_SERIF,
      fontSize: 58,
      fontWeight: 800,
      textColor: PRINT_COLORS.ink,
      accentColor: PRINT_COLORS.crimson,
      accent2Color: PRINT_COLORS.charcoal,
      highlights,
      emphasis,
      textShadow: '0 1px 0 rgba(255, 250, 240, 0.72)',
    }}
  />
);
