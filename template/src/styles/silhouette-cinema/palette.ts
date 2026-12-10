import {ACT_MOODS, type ActMoodId, type ActMoodSpec} from '../../core/narrative';

export const SILHOUETTE_COLORS = {
  zenith: '#0A1424',
  midSky: '#132036',
  duskCrimson: '#B84C14',
  horizonGlow: '#F47A1E',
  amberCore: '#FFB03B',
  rimGold: '#FFB85C',
  tealLining: '#1D6B68',
  parapet: '#0A101B',
  parapetBevel: '#E08B3C',
  titleGold: '#E5B567',
  stampSilver: '#DCE6F4',
  flameCore: '#FFE08A',
  flameEdge: '#EE5B24',
  smokeSlate: '#23161E',
  steelGlint: '#FFF4DA',
  subtitleMatte: '#070A10',
} as const;

export const SILHOUETTE_DEFAULT_MOODS: Record<'dusk' | 'nightmare' | 'memory' | 'dawn', ActMoodId> = {
  dusk: 'dusk-amber',
  nightmare: 'crisis-crimson',
  memory: 'memory-warm',
  dawn: 'dawn-gold',
};

export function resolveSilhouetteMood(
  _frame: number,
  acts: ReadonlyArray<{frame: number; mood: ActMoodId; transitionFrames?: number}>,
): ActMoodSpec {
  return acts.length
    ? ACT_MOODS[acts[0].mood] && acts.length === 1
      ? ACT_MOODS[acts[0].mood]
      : ACT_MOODS['dusk-amber']
    : ACT_MOODS['dusk-amber'];
}
