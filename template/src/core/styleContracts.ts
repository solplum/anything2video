import {CLASSIC_STYLE_CONTRACT, type StyleContract} from './contract';
import type {StyleId} from './styleIds';

/** Exact per-style contract registry matching styles/catalog.json. */
export const STYLE_CONTRACTS: Record<StyleId, StyleContract> = {
  chalkboard: CLASSIC_STYLE_CONTRACT,
  'paper-collage': CLASSIC_STYLE_CONTRACT,
  'popup-book': CLASSIC_STYLE_CONTRACT,
  guofeng: CLASSIC_STYLE_CONTRACT,
  'shadow-puppet': CLASSIC_STYLE_CONTRACT,
  jojo: CLASSIC_STYLE_CONTRACT,
  'pixel-rpg': CLASSIC_STYLE_CONTRACT,
  'cel-cartoon': CLASSIC_STYLE_CONTRACT,
  'kinetic-type': CLASSIC_STYLE_CONTRACT,
  'sketch-plotter': CLASSIC_STYLE_CONTRACT,
  anatomy: CLASSIC_STYLE_CONTRACT,
  'math-field': CLASSIC_STYLE_CONTRACT,
  diorama: CLASSIC_STYLE_CONTRACT,
  'glass-product': CLASSIC_STYLE_CONTRACT,
  'noir-cinema': CLASSIC_STYLE_CONTRACT,
  'prism-sizzle': {
    subtitleMode: 'none',
    narrationMode: 'visual-only',
    defaultTts: 'none',
    defaultMusicMode: 'beat-segments',
    supportedSubtitleModes: ['none', 'band'],
    supportedNarrationModes: ['visual-only', 'silent-cards', 'spoken'],
  },
  'war-chronicle': CLASSIC_STYLE_CONTRACT,
  'archival-parallax': CLASSIC_STYLE_CONTRACT,
  'epoch-gallery': {
    subtitleMode: 'none',
    narrationMode: 'visual-only',
    defaultTts: 'none',
    defaultMusicMode: 'beat-segments',
    supportedSubtitleModes: ['none', 'band'],
    supportedNarrationModes: ['visual-only', 'silent-cards', 'spoken'],
  },
  'silhouette-cinema': CLASSIC_STYLE_CONTRACT,
  'sci-fi-chronicle': CLASSIC_STYLE_CONTRACT,
  'storybook-life': CLASSIC_STYLE_CONTRACT,
};
