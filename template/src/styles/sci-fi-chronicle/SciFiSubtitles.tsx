import React from 'react';
import {NarrativeSubtitles} from '../../core/narrative';

export const SciFiSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#E0BE6B'}) => (
  <NarrativeSubtitles highlights={highlights} accentColor={accentColor} face="sans" />
);
