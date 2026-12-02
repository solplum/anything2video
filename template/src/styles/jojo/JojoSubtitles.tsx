import React from 'react';
import {FONT_SANS, Subtitles} from '../../core';
import {useMangaPalette} from './stage';

export const JojoSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => {
  const colors = useMangaPalette();
  return (
    <Subtitles theme={{
      bandBg: `linear-gradient(154deg, ${colors.field} 0 6%, ${colors.ink} 6% 92%, ${colors.field} 92%)`,
      borderTop: `6px solid ${colors.ink}`,
      fontFamily: FONT_SANS, fontSize: 60, fontWeight: 800, textColor: colors.light,
      accentColor: colors.accent, accent2Color: colors.counter,
      accentTextColor: colors.ink, accent2TextColor: colors.ink,
      highlights, emphasis,
    }} />
  );
};
