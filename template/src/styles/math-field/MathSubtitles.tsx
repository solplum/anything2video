import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {MATH_COLORS} from './palette';

export const MathSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles theme={{
    bandBg: 'linear-gradient(180deg, #0b1426, #060913)',
    borderTop: '1px solid #375779',
    fontFamily: FONT_SANS, fontSize: 58, fontWeight: 650, textColor: MATH_COLORS.text,
    accentColor: MATH_COLORS.cyan, accent2Color: MATH_COLORS.gold,
    accentTextColor: MATH_COLORS.void, accent2TextColor: MATH_COLORS.void,
    highlights, emphasis,
  }} />
);
