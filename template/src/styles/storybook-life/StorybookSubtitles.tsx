import React from 'react';
import {NarrativeSubtitles} from '../../core/narrative';

export const StorybookSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#F2BE5C'}) => (
  <NarrativeSubtitles highlights={highlights} accentColor={accentColor} face="sans" />
);
