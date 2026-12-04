import React from 'react';
import {FONT_SANS, Subtitles} from '../../../core';
import {CRT_COLORS} from './palette';

export const RetroCrtSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
  channelLabel?: string;
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: '#171a18',
      borderTop: '2px solid rgba(125, 255, 138, 0.45)',
      fontFamily: FONT_SANS,
      fontSize: 58,
      fontWeight: 700,
      textColor: CRT_COLORS.phosphorBright,
      accentColor: CRT_COLORS.phosphor,
      accent2Color: CRT_COLORS.amber,
      accentTextColor: '#041009',
      accent2TextColor: '#1a0f04',
      highlights,
      emphasis,
      textShadow: '0 0 12px rgba(125, 255, 138, 0.28)',
    }}
  />
);
