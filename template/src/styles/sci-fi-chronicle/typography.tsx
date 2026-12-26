import React from 'react';
import {
  ChronicleStamp,
  LiveStatHUD,
  StoryBriefingBar,
  type BriefingBarSpec,
  type ChronicleStampSpec,
  type LiveStatHudSpec,
} from '../../core/narrative';

export const SciFiChapterHeader: React.FC<{
  readonly id: string;
  readonly chapterText: string;
  readonly eraText: string;
  readonly disclaimerTag?: string;
  readonly fromFrame: number;
  readonly toFrame: number;
}> = ({id, chapterText, eraText, disclaimerTag, fromFrame, toFrame}) => {
  const spec: ChronicleStampSpec = {
    variant: 'chapter-era',
    id,
    chapterText,
    eraText,
    disclaimerTag,
    fromFrame,
    toFrame,
  };
  return <ChronicleStamp spec={spec} />;
};

export const SciFiVersusHUD: React.FC<{
  readonly spec: Extract<LiveStatHudSpec, {variant: 'versus-bars'}>;
}> = ({spec}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none', isolation: 'isolate'}}>
    <LiveStatHUD spec={spec} />
  </div>
);

export const SciFiBriefing: React.FC<{
  readonly id: string;
  readonly headline: string;
  readonly subline?: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly placement?: BriefingBarSpec['placement'];
}> = ({id, headline, subline, fromFrame, toFrame, placement = 'top-center'}) => {
  const spec: BriefingBarSpec = {
    id,
    headline,
    subline,
    fromFrame,
    toFrame,
    placement,
    variant: 'tactical-stripe',
    accentColor: '#DF3838',
  };
  return <StoryBriefingBar spec={spec} />;
};
