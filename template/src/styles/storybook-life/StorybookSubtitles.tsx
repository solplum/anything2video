import React from 'react';
import {staticFile} from 'remotion';
import {aspectFromDimensions, useFilm, usePreloadTexture} from '../../core';
import {NarrativeSubtitles} from '../../core/narrative';

export const StorybookSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#F2BE5C'}) => {
  usePreloadTexture('textures/rice_paper.png');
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
          background: 'linear-gradient(180deg, rgba(16, 23, 38, 0.94) 0%, rgba(10, 15, 26, 0.98) 100%)',
          borderTop: '3px solid rgba(242, 190, 92, 0.72)',
          boxShadow: 'inset 0 2px 0 rgba(255, 240, 200, 0.16)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `url("${staticFile('textures/rice_paper.png')}")`,
            backgroundSize: '420px 420px',
            opacity: 0.14,
            mixBlendMode: 'soft-light',
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: 28,
            right: 28,
            top: 8,
            height: 1,
            background: 'linear-gradient(90deg, rgba(242,190,92,0) 0%, rgba(242,190,92,0.38) 50%, rgba(242,190,92,0) 100%)',
          }}
        />
      </div>
      <NarrativeSubtitles highlights={highlights} accentColor={accentColor} textColor="#FBF6EA" face="sans" />
    </>
  );
};
