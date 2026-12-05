import React from 'react';
import {NarrativeSubtitles} from '../../core/narrative';

export const SilhouetteSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#E8BA6B'}) => (
  <NarrativeSubtitles highlights={highlights} accentColor={accentColor} face="serif" />
);
