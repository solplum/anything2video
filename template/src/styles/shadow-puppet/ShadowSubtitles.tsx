import React from 'react';
import {FONT_SERIF, Subtitles} from '../../core';
import {SHADOW_COLORS} from './palette';

export const ShadowSubtitles: React.FC<{
  highlights?: Array<{text: string; role: 'A' | 'B'}>;
  emphasis?: string[];
}> = ({highlights, emphasis}) => (
  <Subtitles theme={{
    bandBg: 'repeating-linear-gradient(2deg, #eec0820c 0 1px, transparent 1px 6px), #241308',
    borderTop: '3px solid #986131',
    fontFamily: FONT_SERIF, fontSize: 58, fontWeight: 700,
    textColor: SHADOW_COLORS.paper, accentColor: '#f1b25c', accent2Color: '#8dc9b2',
    accentTextColor: SHADOW_COLORS.ink, accent2TextColor: SHADOW_COLORS.ink,
    highlights, emphasis,
  }} />
);
