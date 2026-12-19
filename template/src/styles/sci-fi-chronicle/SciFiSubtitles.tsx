import React from 'react';
import {aspectFromDimensions, useFilm} from '../../core';
import {NarrativeSubtitles} from '../../core/narrative';

const TUNABLES = {accent: '#E0BE6B', band: 'linear-gradient(180deg, rgba(6, 13, 25, 0.92), rgba(4, 8, 16, 0.98))'};

export const SciFiSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = TUNABLES.accent}) => {
  const {noSubtitles, subtitleMode, width, height} = useFilm();
  if (noSubtitles || subtitleMode === 'none') {
    return <NarrativeSubtitles highlights={highlights} accentColor={accentColor} face="sans" />;
  }
  const spec = aspectFromDimensions(width, height);
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: spec.subtitleTop,
          width,
          height: spec.subtitleHeight,
          background: TUNABLES.band,
          borderTop: '2px solid rgba(108, 226, 255, 0.58)',
          boxShadow: 'inset 0 2px 14px rgba(108, 226, 255, 0.12)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 36,
            top: -1,
            width: 84,
            height: 3,
            backgroundColor: accentColor,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: 36,
            top: -1,
            width: 84,
            height: 3,
            backgroundColor: accentColor,
          }}
        />
      </div>
      <NarrativeSubtitles highlights={highlights} accentColor={accentColor} textColor="#F2F8FF" face="sans" />
    </>
  );
};
