export type SubtitleMode = 'band' | 'overlay' | 'none';
export type NarrationMode = 'spoken' | 'silent-cards' | 'visual-only';
export type ScoreMode = 'single' | 'beat-segments' | 'none';

export interface StyleContract {
  readonly subtitleMode: SubtitleMode;
  readonly narrationMode: NarrationMode;
  readonly defaultTts: 'auto' | 'none';
  readonly defaultMusicMode: 'auto' | 'beat-segments' | 'none';
  readonly supportedSubtitleModes: readonly SubtitleMode[];
  readonly supportedNarrationModes: readonly NarrationMode[];
}

export interface FilmContract {
  readonly subtitleMode: SubtitleMode;
  readonly narrationMode: NarrationMode;
  readonly scoreMode: ScoreMode;
}

export interface BeatScoreCue {
  track: string;
  gainDb?: number;
  sourceStartSec?: number;
  crossfadeSec?: number;
}

export interface BeatEra {
  label: string;
  year?: string;
  theme?: string;
}

export const CLASSIC_STYLE_CONTRACT: StyleContract = Object.freeze({
  subtitleMode: 'band',
  narrationMode: 'spoken',
  defaultTts: 'auto',
  defaultMusicMode: 'auto',
  supportedSubtitleModes: ['band', 'none'] as const,
  supportedNarrationModes: ['spoken', 'silent-cards', 'visual-only'] as const,
});

export function resolveEffectiveSubtitleMode(opts: {
  subtitleMode?: SubtitleMode;
  contract?: Partial<FilmContract>;
  noSubtitles?: boolean;
}): SubtitleMode {
  if (opts.noSubtitles) return 'none';
  if (opts.subtitleMode) return opts.subtitleMode;
  if (opts.contract?.subtitleMode) return opts.contract.subtitleMode;
  return 'band';
}
