import React from 'react';
import {staticFile} from 'remotion';
import {aspectFromDimensions, useFilm, usePreloadTexture} from '../../core';
import {NarrativeSubtitles} from '../../core/narrative';

export const SciFiSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#E0BE6B'}) => {
  usePreloadTexture('textures/dust.png');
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
          background: 'linear-gradient(180deg, rgba(6, 13, 25, 0.94) 0%, rgba(4, 8, 16, 0.98) 100%)',
          borderTop: '2px solid rgba(108, 226, 255, 0.58)',
          boxShadow: 'inset 0 2px 14px rgba(108, 226, 255, 0.12)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${staticFile('textures/dust.png')}")`,
            backgroundSize: '420px 420px',
            opacity: 0.1,
            mixBlendMode: 'screen',
          }}
        />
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
