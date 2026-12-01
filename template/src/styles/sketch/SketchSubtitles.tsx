import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {SKETCH_COLORS} from './palette';

export const SketchSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles
    theme={{
      bandBg: 'linear-gradient(180deg, rgba(246, 242, 232, 0.90) 0%, rgba(237, 231, 216, 0.98) 100%)',
      borderTop: '2px solid rgba(115, 128, 145, 0.45)',
      fontFamily: FONT_SANS,
      fontSize: 58,
      fontWeight: 700,
      textColor: SKETCH_COLORS.ink,
      accentColor: SKETCH_COLORS.cobalt,
      accent2Color: SKETCH_COLORS.red,
      highlights,
      emphasis,
      textShadow: '0 1px 0 rgba(255, 255, 255, 0.75)',
    }}
  />
);
