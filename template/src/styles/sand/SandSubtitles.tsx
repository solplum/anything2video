import React from 'react';
import {FONT_SERIF, Subtitles} from '../../core';
import {SAND_COLORS} from './palette';

export const SandSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: 'linear-gradient(180deg, rgba(36, 20, 9, 0.80) 0%, rgba(44, 25, 12, 0.96) 100%)',
      borderTop: '2px solid rgba(246, 196, 106, 0.35)',
      fontFamily: FONT_SERIF,
      fontSize: 58,
      fontWeight: 700,
      textColor: SAND_COLORS.subText,
      accentColor: SAND_COLORS.subHighlight,
      accent2Color: SAND_COLORS.backlitCore,
      accentTextColor: SAND_COLORS.sandRidge,
      accent2TextColor: SAND_COLORS.sandRidge,
      highlights,
      emphasis,
      textShadow: '0 2px 10px rgba(18, 9, 3, 0.92)',
    }}
  />
);
