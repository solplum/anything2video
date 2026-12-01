import React from 'react';
import {FONT_SERIF, Subtitles} from '../../core';
import {COLLAGE_COLORS} from './palette';

export const PaperCollageSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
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
    }}
  />
);
