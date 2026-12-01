import React from 'react';
import {FONT_SERIF, Subtitles} from '../../core';
import {GUOFENG_COLORS} from './palette';

export const GuofengSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: 'linear-gradient(180deg, rgba(242, 234, 217, 0.90) 0%, rgba(235, 224, 200, 0.98) 100%)',
      borderTop: '2px solid rgba(110, 104, 92, 0.38)',
      fontFamily: FONT_SERIF,
      fontSize: 58,
      fontWeight: 700,
      textColor: GUOFENG_COLORS.inkDense,
      accentColor: GUOFENG_COLORS.vermilion,
      accent2Color: GUOFENG_COLORS.mineralBlue,
      highlights,
      emphasis,
      textShadow: '0 1px 0 rgba(255, 252, 244, 0.72)',
    }}
  />
);
