import React from 'react';
import {FONT_SERIF, Subtitles, type SubtitleTheme} from '../../core';
import {POPUP_PALETTE} from './palette';

export const PopUpBookSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = ({
  highlights,
  emphasis,
}) => (
  <Subtitles
    theme={{
      bandBg: POPUP_PALETTE.subBand,
      borderTop: `3px solid ${POPUP_PALETTE.ochre}`,
      fontFamily: FONT_SERIF,
      fontSize: 58,
      fontWeight: 700,
      textColor: POPUP_PALETTE.cream,
      accentColor: POPUP_PALETTE.cinnabar,
      accent2Color: POPUP_PALETTE.ochre,
      accentTextColor: '#ffffff',
      accent2TextColor: '#241913',
      highlights,
      emphasis,
      textShadow: '0 2px 5px rgba(0, 0, 0, 0.55)',
    }}
  />
);
