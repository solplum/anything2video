import React from 'react';
import {FONT_SERIF, Subtitles, type SubtitleTheme} from '../../core';
import {ARCHIVAL_COLORS as C} from './palette';

export type ArchivalSubtitlesProps = Pick<SubtitleTheme, 'highlights' | 'emphasis'>;

export function ArchivalSubtitles(props: ArchivalSubtitlesProps) {
  return <Subtitles theme={{
    bandBg: C.void, borderTop: `2px solid ${C.gold}`, fontFamily: FONT_SERIF,
    fontWeight: 700, textColor: C.parchment, accentColor: C.gold, accentTextColor: C.ink,
    accent2Color: C.vermilion, accent2TextColor: '#fff8e7', ...props,
  }} />;
}
