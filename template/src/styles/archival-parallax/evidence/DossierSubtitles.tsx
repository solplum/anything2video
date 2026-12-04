import React from 'react';
import {FONT_SERIF, Subtitles, type SubtitleTheme} from '../../../core';
import {DOSSIER_COLORS as C} from './palette';

export const DossierSubtitles: React.FC<Pick<SubtitleTheme, 'highlights' | 'emphasis'>> = (props) => (
  <Subtitles theme={{
    bandBg: C.desk, borderTop: `2px solid ${C.brass}`, fontFamily: FONT_SERIF,
    fontWeight: 700, textColor: C.sheet, accentColor: '#facc15', accentTextColor: C.ink,
    accent2Color: '#a21e23', accent2TextColor: '#fff', ...props,
  }} />
);
