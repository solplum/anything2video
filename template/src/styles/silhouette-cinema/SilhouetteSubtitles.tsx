import React from 'react';
import {staticFile} from 'remotion';
import {aspectFromDimensions, useFilm, usePreloadTexture} from '../../core';
import {NarrativeSubtitles} from '../../core/narrative';
import {SILHOUETTE_COLORS} from './palette';

export const SilhouetteSubtitles: React.FC<{
  readonly highlights?: readonly string[];
  readonly accentColor?: string;
}> = ({highlights = [], accentColor = '#E8BA6B'}) => {
  usePreloadTexture('textures/dust.png');
  const {noSubtitles, subtitleMode, width, height} = useFilm();
  if (noSubtitles || subtitleMode === 'none') {
    return <NarrativeSubtitles highlights={highlights} accentColor={accentColor} face="serif" />;
  }
  const spec = aspectFromDimensions(width, height);
  return (
    <>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          top: spec.subtitleTop - 22,
          width,
          height: spec.subtitleHeight + 22,
          background:
            'linear-gradient(180deg, rgba(7, 10, 16, 0) 0%, rgba(7, 10, 16, 0.94) 16%, rgba(5, 8, 13, 0.99) 100%)',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 22,
            bottom: 0,
            borderTop: '1.5px solid rgba(232, 186, 107, 0.52)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url("${staticFile('textures/dust.png')}")`,
              backgroundSize: '420px 420px',
              opacity: 0.08,
              mixBlendMode: 'screen',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 40,
              top: -1,
              width: 72,
              height: 3,
              backgroundColor: SILHOUETTE_COLORS.rimGold,
            }}
          />
          <div
            style={{
              position: 'absolute',
              right: 40,
              top: -1,
              width: 72,
              height: 3,
              backgroundColor: SILHOUETTE_COLORS.rimGold,
            }}
          />
        </div>
      </div>
      <NarrativeSubtitles highlights={highlights} accentColor={accentColor} textColor="#FBF4E8" face="serif" />
    </>
  );
};
