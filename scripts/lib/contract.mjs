export const SUBTITLE_MODES = ['band', 'overlay', 'none'];
export const NARRATION_MODES = ['spoken', 'silent-cards', 'visual-only'];
export const SCORE_MODES = ['single', 'beat-segments', 'none'];
export const DEFAULT_TTS_VALUES = ['auto', 'none'];
export const DEFAULT_MUSIC_MODES = ['auto', 'beat-segments', 'none'];

export const CLASSIC_STYLE_CONTRACT = Object.freeze({
  subtitleMode: 'band',
  narrationMode: 'spoken',
  defaultTts: 'auto',
  defaultMusicMode: 'auto',
  supportedSubtitleModes: Object.freeze(['band', 'none']),
  supportedNarrationModes: Object.freeze(['spoken', 'silent-cards', 'visual-only']),
});

function assertOneOf(value, allowed, label) {
  if (!allowed.includes(value)) {
    throw new Error(`Invalid ${label} "${value}"; expected ${allowed.join('|')}`);
  }
}

export function normalizeStyleContract(styleMeta) {
  const raw = styleMeta?.contract;
  if (raw === undefined) return CLASSIC_STYLE_CONTRACT;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Style "${styleMeta?.id ?? '?'}" contract must be an object`);
  }

  const subtitleMode = raw.subtitleMode ?? CLASSIC_STYLE_CONTRACT.subtitleMode;
  const narrationMode = raw.narrationMode ?? CLASSIC_STYLE_CONTRACT.narrationMode;
  const defaultTts = raw.defaultTts ?? CLASSIC_STYLE_CONTRACT.defaultTts;
  const defaultMusicMode = raw.defaultMusicMode ?? CLASSIC_STYLE_CONTRACT.defaultMusicMode;
  const supportedSubtitleModes = raw.supportedSubtitleModes ?? CLASSIC_STYLE_CONTRACT.supportedSubtitleModes;
  const supportedNarrationModes = raw.supportedNarrationModes ?? CLASSIC_STYLE_CONTRACT.supportedNarrationModes;

  assertOneOf(subtitleMode, SUBTITLE_MODES, `style(${styleMeta?.id}).contract.subtitleMode`);
  assertOneOf(narrationMode, NARRATION_MODES, `style(${styleMeta?.id}).contract.narrationMode`);
  assertOneOf(defaultTts, DEFAULT_TTS_VALUES, `style(${styleMeta?.id}).contract.defaultTts`);
  assertOneOf(defaultMusicMode, DEFAULT_MUSIC_MODES, `style(${styleMeta?.id}).contract.defaultMusicMode`);

  if (!Array.isArray(supportedSubtitleModes) || supportedSubtitleModes.length === 0) {
    throw new Error(`style(${styleMeta?.id}).contract.supportedSubtitleModes must be a non-empty array`);
  }
  for (const mode of supportedSubtitleModes) {
    assertOneOf(mode, SUBTITLE_MODES, `style(${styleMeta?.id}).contract.supportedSubtitleModes[]`);
  }
  if (!supportedSubtitleModes.includes(subtitleMode)) {
    throw new Error(`style(${styleMeta?.id}).contract.subtitleMode "${subtitleMode}" missing from supportedSubtitleModes`);
  }

  if (!Array.isArray(supportedNarrationModes) || supportedNarrationModes.length === 0) {
    throw new Error(`style(${styleMeta?.id}).contract.supportedNarrationModes must be a non-empty array`);
  }
  for (const mode of supportedNarrationModes) {
    assertOneOf(mode, NARRATION_MODES, `style(${styleMeta?.id}).contract.supportedNarrationModes[]`);
  }
  if (!supportedNarrationModes.includes(narrationMode)) {
    throw new Error(`style(${styleMeta?.id}).contract.narrationMode "${narrationMode}" missing from supportedNarrationModes`);
  }

  return Object.freeze({
    subtitleMode,
    narrationMode,
    defaultTts,
    defaultMusicMode,
    supportedSubtitleModes: Object.freeze([...supportedSubtitleModes]),
    supportedNarrationModes: Object.freeze([...supportedNarrationModes]),
  });
}

export function resolveFilmContract(styleMeta, overrides = {}) {
  const styleContract = normalizeStyleContract(styleMeta);

  if (overrides.tts === 'none' && overrides.voiceFile) {
    throw new Error('Cannot combine --tts none with --voice-file');
  }

  let tts;
  if (overrides.voiceFile) {
    tts = overrides.tts && overrides.tts !== 'auto' ? overrides.tts : 'audio';
  } else if (overrides.tts !== undefined && overrides.tts !== null) {
    tts = overrides.tts;
  } else if (overrides.narrationMode && overrides.narrationMode !== 'spoken') {
    tts = 'none';
  } else {
    tts = styleContract.defaultTts;
  }

  let narrationMode;
  if (overrides.narrationMode !== undefined && overrides.narrationMode !== null) {
    assertOneOf(overrides.narrationMode, NARRATION_MODES, '--narration-mode');
    narrationMode = overrides.narrationMode;
  } else if (tts === 'none') {
    narrationMode = styleContract.narrationMode !== 'spoken' ? styleContract.narrationMode : 'silent-cards';
  } else {
    narrationMode = 'spoken';
  }

  if (narrationMode !== 'spoken' && tts !== 'none') {
    throw new Error(`Cannot combine spoken TTS "${tts}" with narrationMode "${narrationMode}"`);
  }
  if (narrationMode === 'spoken' && tts === 'none') {
    throw new Error('Cannot combine narrationMode "spoken" with --tts none');
  }
  if (!styleContract.supportedNarrationModes.includes(narrationMode)) {
    throw new Error(
      `Style "${styleMeta?.id}" does not support narrationMode "${narrationMode}" (supported: ${styleContract.supportedNarrationModes.join(', ')})`
    );
  }

  let subtitleMode;
  if (overrides.noSubtitles === true) {
    subtitleMode = 'none';
  } else if (overrides.subtitleMode !== undefined && overrides.subtitleMode !== null) {
    assertOneOf(overrides.subtitleMode, SUBTITLE_MODES, '--subtitle-mode');
    subtitleMode = overrides.subtitleMode;
  } else if (narrationMode === 'spoken' && styleContract.subtitleMode === 'none') {
    subtitleMode = styleContract.supportedSubtitleModes.includes('band')
      ? 'band'
      : styleContract.supportedSubtitleModes[0];
  } else {
    subtitleMode = styleContract.subtitleMode;
  }

  if (!styleContract.supportedSubtitleModes.includes(subtitleMode)) {
    throw new Error(
      `Style "${styleMeta?.id}" does not support subtitleMode "${subtitleMode}" (supported: ${styleContract.supportedSubtitleModes.join(', ')})`
    );
  }

  const musicArg = overrides.music !== undefined && overrides.music !== null
    ? overrides.music
    : styleContract.defaultMusicMode;

  let scoreMode;
  if (musicArg === 'none') scoreMode = 'none';
  else if (musicArg === 'beat-segments' || String(musicArg).toLowerCase().endsWith('.json')) scoreMode = 'beat-segments';
  else scoreMode = 'single';

  return {
    styleContract,
    tts,
    musicArg,
    contract: {
      subtitleMode,
      narrationMode,
      scoreMode,
    },
  };
}

export function filmContractFromConfig(film, styleMeta = null) {
  const styleContract = styleMeta ? normalizeStyleContract(styleMeta) : CLASSIC_STYLE_CONTRACT;
  const raw = film?.contract;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    assertOneOf(raw.subtitleMode, SUBTITLE_MODES, 'film.contract.subtitleMode');
    assertOneOf(raw.narrationMode, NARRATION_MODES, 'film.contract.narrationMode');
    assertOneOf(raw.scoreMode, SCORE_MODES, 'film.contract.scoreMode');
    return {
      subtitleMode: film?.noSubtitles ? 'none' : raw.subtitleMode,
      narrationMode: raw.narrationMode,
      scoreMode: raw.scoreMode,
    };
  }
  const narrationMode = film?.tts === 'none'
    ? (styleContract.narrationMode !== 'spoken' ? styleContract.narrationMode : 'silent-cards')
    : 'spoken';
  const subtitleMode = film?.noSubtitles ? 'none' : styleContract.subtitleMode;
  const musicMode = film?.music?.mode;
  const scoreMode = musicMode === 'none'
    ? 'none'
    : (musicMode === 'segments' || musicMode === 'beat-segments' ? 'beat-segments' : 'single');
  return {subtitleMode, narrationMode, scoreMode};
}
