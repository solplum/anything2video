import React from 'react';
import {staticFile} from 'remotion';
import {useFilm} from '../../core/film';
import {mulberry32} from '../../core/rand';
import {NarrativeSubtitles} from '../../core/narrative/NarrativeSubtitles';
import {Vignette, usePreloadTexture} from '../../core/post';
import {epicMoment, type EpicCut, type EpicMoment} from './direction';

export const EPIC_COLORS = {
  void: '#030e14',
  letterbox: '#03080c',
  vignette: '#010710',
  rain: '#caedee',
  emberGold: '#ffcb70',
  emberCore: '#fffaca',
  flare: '#ffeeb9',
  accentGold: '#ffda94',
  textCream: '#f6f1dc',
} as const;

const seeds = (() => {
  const r = mulberry32(31621);
  return Array.from({length: 225}, () => ({x: r(), y: r(), z: r(), phase: r() * Math.PI * 2}));
})();

export const EpicWeather: React.FC<{moment: EpicMoment}> = ({moment: {frame: f, heat, rain}}) => (
  <g pointerEvents="none">
    {rain > 0.015 && (
      <g stroke={EPIC_COLORS.rain} opacity={rain}>
        {seeds.map(({x, y, z}, i) => {
          const k = (f * (15 + 55 * z) + 1400 * y) % 1400;
          const u = ((x * 2600 + 2600 - k * 0.39) % 2600) - 300;
          return (
            <path
              key={i}
              d={`M${u} ${k - 135}l${8 + z * 20} -${21 + z * 51}`}
              strokeWidth={0.6 + 2 * z}
              opacity={0.07 + z * 0.24}
            />
          );
        })}
      </g>
    )}
    {heat > 0 && (
      <g opacity={heat}>
        {seeds.slice(0, 130).map(({x, y, z, phase}, i) => {
          const u = ((2300 * x + f * (2 + 4 * z) + 38 * Math.sin(f * 0.04 + phase)) % 2300) - 190;
          const v = 1170 - ((1400 * y + f * (1 + 6 * z)) % 1400);
          return (
            <ellipse
              key={i}
              transform={`translate(${u} ${v}) rotate(${140 + 40 * Math.cos(phase + f * 0.06)})`}
              rx={1 + z * z * 8}
              ry={0.6 + z * 2}
              fill={i % 4 ? EPIC_COLORS.emberGold : EPIC_COLORS.emberCore}
              opacity={0.5 + 0.38 * Math.sin(phase + f * 0.19)}
            />
          );
        })}
      </g>
    )}
  </g>
);

export interface EpicStageProps {
  cuts: readonly EpicCut[];
  children: (moment: EpicMoment, portrait: boolean) => React.ReactNode;
  highlights?: readonly string[];
}

/** Full bleed on both axes. The child arranges its actors around the 960,540 optical centre. */
export const EpicStage: React.FC<EpicStageProps> = ({cuts, children, highlights}) => {
  usePreloadTexture('textures/dust.png');
  const {width, height, frame, aspect} = useFilm();
  const m = epicMoment(frame, cuts);
  const portrait = aspect === '9:16';
  const h = m.aperture * 830;
  return (
    <div data-epic={m.phase} style={{position: 'absolute', inset: 0, background: EPIC_COLORS.void, overflow: 'hidden'}}>
      <svg key={frame} width={width} height={height} viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMid slice">
        {children(m, portrait)}
        <EpicWeather moment={m} />
        {m.aperture < 1 && (
          <g fill={EPIC_COLORS.letterbox}>
            <path d={`M0 0H1920V530 Q960 ${530 - h * 2} 0 530Z`} />
            <path d={`M0 1080H1920V530 Q960 ${530 + h * 2} 0 530Z`} />
          </g>
        )}
        {m.flare > 0 && <rect width="1920" height="1080" opacity={m.flare} fill={EPIC_COLORS.flare} />}
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage: `url("${staticFile('textures/dust.png')}")`,
          backgroundSize: '620px',
          mixBlendMode: 'soft-light',
          opacity: 0.38,
        }}
      />
      <Vignette strength={0.55} color={EPIC_COLORS.vignette} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(transparent 73%,rgba(1,8,12,.72))'}} />
      <NarrativeSubtitles face="serif" highlights={highlights} accentColor={EPIC_COLORS.accentGold} textColor={EPIC_COLORS.textCream} />
    </div>
  );
};
