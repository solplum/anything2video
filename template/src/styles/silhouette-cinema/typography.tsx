import React from 'react';
import {
  ChronicleStamp,
  StoryBriefingBar,
  type BriefingBarSpec,
  type ChronicleStampSpec,
} from '../../core/narrative';

export const SilhouetteStamp: React.FC<{
  readonly id: string;
  readonly text: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly color?: string;
}> = ({id, text, fromFrame, toFrame, color}) => {
  const spec: ChronicleStampSpec = {
    variant: 'location-dash',
    id,
    text,
    fromFrame,
    toFrame,
    color,
  };
  return <ChronicleStamp spec={spec} />;
};

export const SilhouetteQuote: React.FC<{
  readonly id: string;
  readonly headline: string;
  readonly subline?: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly placement?: 'mid-left' | 'top-center' | 'upper-left';
  readonly accentColor?: string;
}> = ({id, headline, subline, fromFrame, toFrame, placement = 'mid-left', accentColor = '#E8BA6B'}) => {
  const spec: BriefingBarSpec = {
    id,
    headline,
    subline,
    fromFrame,
    toFrame,
    placement,
    variant: 'poetic-serif',
    accentColor,
  };
  return <StoryBriefingBar spec={spec} />;
};
