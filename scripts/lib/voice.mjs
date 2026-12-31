import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR, VENV_PYTHON, getStyleMeta, sha256} from './catalog.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {loadValidatedScript, spokenChunks} from './check-script.mjs';
import {checkedPath, copyDirRecursive, fileDigest, readJson, writeJson} from './files.mjs';
import {assertOwner, withRunStage} from './run-state.mjs';
import {publishVoice} from './voice-files.mjs';

import {getAspectSpec} from './aspect.mjs';
import {argumentValue, TTS_ENGINES} from './init.mjs';
import {loadTemplateModule, validateBeatRanges} from './remotion-host.mjs';
import {resolveBeatScoreEntries, resolveMusicTrack} from './music.mjs';

const python = VENV_PYTHON;
const aligner = path.join(REPO_ROOT, 'scripts/align_whisperx.py');
const customGridProducer = path.join(REPO_ROOT, 'scripts/beat_grid.py');
const producers = ['tts_build.py', 'narration_lib.py', 'audio_project.py', 'voice_fx.py'];
const overrides = {TTS_ENGINE: 'minimax', MINIMAX_SPEED: '1.15', LEAD: '10', CHAPTER_GAP: '16', GAP: '8', TAIL: '45'};

export function voiceIdentity(beats, env = process.env, options = {}) {
  const text = beats
    .flatMap((b) => b.narration.map((s) => (s.includes('{#') ? spokenChunks(s).join('|') : s.trim())))
    .join('');
  const detected = [...text].filter((ch) => ch >= '一' && ch <= '鿿').length >= 0.2 * [...text].length ? 'zh' : 'en';
  const lang = options.lang === 'zh' || options.lang === 'en' ? options.lang : detected;
  const voice =
    env.MINIMAX_VOICE ||
    (lang === 'en' ? (env.MINIMAX_EN_VOICE ?? 'English_Trustworthy_Man') : 'Chinese (Mandarin)_Reliable_Executive');
  let settings = {
    ...overrides,
    model: env.MINIMAX_TTS_MODEL ?? 'speech-2.6-hd',
    voice,
    lang,
    host: (env.MINIMAX_API_HOST ?? 'https://api.minimaxi.com').replace(/\/+$/, ''),
    fx: (env.VOICE_FX ?? 'on').trim().toLowerCase(),
    prosody: env.PROSODY_MODE ?? 'natural',
  };
  if (Object.keys(options).length) {
    const engine = resolveTts(options.tts, options.voiceFile, env);
    const config = {
      edge: {voice: env.EDGE_VOICE || env.VOICE || (lang === 'en' ? env.EDGE_EN_VOICE || 'en-US-ChristopherNeural' : 'zh-CN-YunyangNeural'),
        rate: env.RATE ?? (lang === 'en' ? '+0%' : '+2%')},
      openai: {model: env.OPENAI_TTS_MODEL ?? 'gpt-4o-mini-tts', voice: env.OPENAI_TTS_VOICE ?? 'alloy',
        host: (env.OPENAI_API_BASE ?? 'https://api.openai.com/v1').replace(/\/+$/, '')},
      elevenlabs: {model: env.ELEVENLABS_MODEL_ID ?? 'eleven_multilingual_v2',
        voice: env.ELEVENLABS_VOICE_ID ?? '21m00Tcm4TlvDq8ikWAM'},
      audio: {voiceFile: options.voiceFile ?? null, voiceFileSha: options.voiceFile ? fileDigest(options.voiceFile) : null},
      none: {silent: true, pace: 'subtitle-v1'},
    };
    if (options.timelineFile) config.audio.timelineSha = fileDigest(options.timelineFile);
    if (engine === 'minimax') settings.group = env.MINIMAX_GROUP_ID?.trim() || '';
    else settings = {...overrides, lang, fx: settings.fx, prosody: settings.prosody, ...config[engine]};
    Object.assign(settings, {TTS_ENGINE: engine, langTag: options.lang ?? 'auto',
      beatTrack: options.beatTrack ?? null, beatGridSha: options.beatGridSha ?? null});
  }
  const revision = [...producers, 'lib/voice.mjs'].map((f) => fileDigest(path.join(REPO_ROOT, 'scripts', f)));
  if (settings.TTS_ENGINE === 'audio' && fs.existsSync(aligner))
    revision.push(fileDigest(aligner));
  const sig = sha256(
    JSON.stringify({
      beats: beats.map(({id, intent, narration, translation, durationSec}) => ({
        id,
        intent,
        narration,
        translation,
        ...(durationSec !== undefined && {durationSec}),
      })),
      settings,
      revision,
    })
  );
  return {sig, settings};
}

export function projectTimeline(beats, raw, lang) {
  const sentences = [],
    starts = [],
    sep = lang === 'en' ? ' ' : '';
  for (const [idx, beat] of beats.entries()) {
    for (const [line, text] of beat.narration.entries()) {
      const s = raw.sentences[sentences.length];
      if (
        s?.chapter !== idx + 1 ||
        s.text !== spokenChunks(text).join(sep) ||
        !Number.isInteger(s.from) ||
        s.from < 1
      ) {
        throw new Error(`Narration chapter/order/text mismatch at ${beat.id} line ${line + 1}`);
      }
      if (!line) starts.push(s.from);
      const {id, from, to, subs} = s;
      sentences.push({id, from, to, text: s.text, subs, beatId: beat.id});
    }
  }
  if (sentences.length !== raw.sentences.length) throw new Error('Unexpected additional narration sentences');
  let cursor = 0;
  const projection = beats.map(({id, intent, narration}, idx) => {
    const from = raw.beat_ranges?.[idx]?.from ?? (idx ? Math.max(1, starts[idx] - 12) : 1);
    const to = raw.beat_ranges?.[idx]?.to ??
      (idx + 1 === beats.length ? raw.total_frames : Math.max(from, starts[idx + 1] - 13));
    const sentenceStartIdx = cursor;
    cursor += narration.length;
    return {id, intent, from, to, sentenceStartIdx, sentenceCount: narration.length};
  });
  return {fps: raw.fps, totalFrames: raw.total_frames, sentences, beats: projection};
}

function cachedVoice(runDir, sig) {
  try {
    const meta = readJson(path.join(runDir, 'voice.meta.json'));
    const timeline = path.join(runDir, 'timeline.json');
    if (
      meta && (sig === undefined || meta.sig === sig) &&
      meta.timeline === fileDigest(timeline) &&
      meta.wav === fileDigest(path.join(runDir, 'audio_narration.wav'))
    ) {
      return readJson(timeline);
    }
  } catch (err) {
    if (!(err instanceof SyntaxError) && err.code !== 'ENOENT') throw err;
  }
}

export function resolveTts(tts = 'auto', voiceFile, env = process.env) {
  if (!TTS_ENGINES.includes(tts)) throw new Error(`Invalid --tts engine: ${tts}`);
  if (tts === 'none' && voiceFile) throw new Error('Cannot combine --tts none with --voice-file');
  if (voiceFile) return 'audio';
  if (tts === 'auto') return env.MINIMAX_API_KEY?.trim() ? 'minimax' : 'edge';
  return tts;
}

function gridRecord(grid, track) {
  if (grid?.file !== track || !Number.isFinite(grid.bpm) || grid.bpm < 0 || typeof grid.reliable !== 'boolean' ||
      !['beats_s', 'downbeats_s'].every((key) => Array.isArray(grid[key]) &&
        grid[key].every((time, i, times) => Number.isFinite(time) && time >= 0 && (!i || times[i - 1] < time)))) {
    throw new Error(`Missing or invalid beat grid for ${track}`);
  }
  const {bpm, beats_s, downbeats_s, reliable} = grid;
  return {track, bpm, reliable, beats_s, downbeats_s};
}

function catalogTrackMatch(audioPath, bgmDir = BGM_DIR) {
  const abs = checkedPath(audioPath);
  if (!fs.statSync(abs, {throwIfNoEntry: false})?.isFile()) {
    throw new Error(`Beat-grid audio file not found: ${abs}`);
  }
  const digest = fileDigest(abs);
  const gridJsonPath = path.join(bgmDir, 'beat_grid.json');
  if (!fs.existsSync(gridJsonPath)) return {abs, digest, match: null};
  const {tracks} = readJson(gridJsonPath);
  if (tracks && typeof tracks === 'object') {
    for (const [trackName, record] of Object.entries(tracks)) {
      if (record?.sha256 === digest) {
        return {
          abs,
          digest,
          match: {
            grid: gridRecord(record, trackName),
            durationSec: Number.isFinite(record.duration_s) ? record.duration_s : null,
          },
        };
      }
    }
  }
  return {abs, digest, match: null};
}

function projectGridTimes(grid, offsetSec = 0) {
  if (!offsetSec) return grid;
  const shift = (arr) =>
    arr
      .map((s) => Number((s - offsetSec).toFixed(4)))
      .filter((s) => s >= 0);
  return {
    ...grid,
    beats_s: shift(grid.beats_s),
    downbeats_s: shift(grid.downbeats_s),
  };
}

function extendBeatGridForDuration(grid, trackDurationSec, filmDurationSec, offsetSec = 0) {
  if (!Number.isFinite(trackDurationSec) || trackDurationSec <= 0 || filmDurationSec <= trackDurationSec) {
    return grid;
  }
  const repeat = (baseTimes) => {
    const out = [...baseTimes];
    for (let k = 1; ; k++) {
      const shift = k * trackDurationSec - offsetSec;
      let added = false;
      for (const t of baseTimes) {
        const shifted = Number((t + k * trackDurationSec).toFixed(4));
        if (shifted <= filmDurationSec + 0.05 && shifted > (out.at(-1) ?? -1)) {
          out.push(shifted);
          added = true;
        }
      }
      if (!added || shift > filmDurationSec) break;
    }
    return out;
  };
  return {
    ...grid,
    beats_s: repeat(grid.beats_s),
    downbeats_s: repeat(grid.downbeats_s),
  };
}

const SYNTH_SCORE_BPM = 108;
const VALID_SYNTH_ERAS = new Set([
  'prologue',
  'ancient',
  'ink',
  'shadow',
  'woodblock',
  'noir',
  'chiptune',
  'code',
  'sizzle',
  'finale',
]);

function buildSynthBeatGrid(trackName, durationSec) {
  const beatSec = 60 / SYNTH_SCORE_BPM;
  const horizonSec = Math.max(120, durationSec + 16);
  const totalBeats = Math.max(8, Math.ceil(horizonSec / beatSec));
  const beats_s = [];
  const downbeats_s = [];
  for (let k = 0; k <= totalBeats; k++) {
    const t = Number((k * beatSec).toFixed(4));
    beats_s.push(t);
    if (k % 4 === 0) downbeats_s.push(t);
  }
  return gridRecord({file: trackName, bpm: SYNTH_SCORE_BPM, reliable: true, beats_s, downbeats_s}, trackName);
}

export function resolveStaticBeatGrid(mood, bgmDir = BGM_DIR) {
  const track = MOOD_TO_BGM[mood ?? 'knowledge'];
  if (!track || !Object.hasOwn(MOOD_TO_BGM, mood ?? 'knowledge')) throw new Error(`Unknown mood for auto music: ${mood}`);
  const {tracks} = readJson(path.join(bgmDir, 'beat_grid.json'));
  return gridRecord(tracks?.[track], track);
}

export function resolveFileBeatGrid(audioPath, {bgmDir = BGM_DIR, vp = null} = {}) {
  const {abs, match} = catalogTrackMatch(audioPath, bgmDir);
  if (match) return match.grid;
  const tmpDir = vp ? null : fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-beatgrid-'));
  const gridFile = path.join(vp ?? tmpDir, 'beat_grid.json');
  try {
    execFileSync(python, [customGridProducer, '--audio', abs, '--out', gridFile], {stdio: 'inherit'});
    return gridRecord(readJson(gridFile), path.basename(abs));
  } finally {
    if (tmpDir) fs.rmSync(tmpDir, {recursive: true, force: true});
  }
}

export function resolveFilmBeatGrid({
  film,
  script,
  beatGridFlag,
  beatGridFile,
  bgmDir = BGM_DIR,
  runDir = REPO_ROOT,
  vp = null,
  deferCustom = false,
}) {
  if (beatGridFlag && beatGridFile) {
    throw new Error('Cannot combine --beat-grid with --beat-grid-file');
  }
  if (beatGridFile) {
    const abs = checkedPath(beatGridFile);
    if (!fs.statSync(abs, {throwIfNoEntry: false})?.isFile()) {
      throw new Error(`--beat-grid-file not found: ${abs}`);
    }
    const raw = readJson(abs);
    if (!raw || typeof raw !== 'object' || typeof raw.file !== 'string' || !raw.file.trim()) {
      throw new Error(`Invalid beat grid JSON (expected single-track {file, bpm, reliable, beats_s, downbeats_s}): ${abs}`);
    }
    const grid = gridRecord(raw, raw.file);
    return deferCustom ? {grid, trackDurationSec: null, offsetSec: 0, deferredAudio: null} : grid;
  }
  if (!beatGridFlag) return null;
  const musicMode = film.music?.mode ?? 'none';
  if (musicMode === 'auto') {
    const trackName = MOOD_TO_BGM[script.mood ?? 'knowledge'];
    const rawTracks = readJson(path.join(bgmDir, 'beat_grid.json')).tracks;
    const grid = resolveStaticBeatGrid(script.mood, bgmDir);
    const dur = Number.isFinite(rawTracks?.[trackName]?.duration_s) ? rawTracks[trackName].duration_s : null;
    return deferCustom ? {grid, trackDurationSec: dur, offsetSec: 0, deferredAudio: null} : grid;
  }
  if (musicMode === 'file' || musicMode === 'beat-segments') {
    let audioPath;
    let offsetSec = 0;
    if (musicMode === 'file') {
      audioPath = resolveMusicTrack(film.music, script, bgmDir, null, runDir).path;
    } else {
      const scBeats = Array.isArray(script?.beats) ? script.beats : [];
      if (!scBeats.length) throw new Error('--beat-grid requires at least one beat in script.json');
      for (let i = 1; i < scBeats.length; i++) {
        if (scBeats[i]?.score?.sourceStartSec !== undefined) {
          throw new Error(
            `--beat-grid cannot project mid-film sourceStartSec restarts at ${scBeats[i].id}; pass --beat-grid-file <json>`,
          );
        }
      }
      offsetSec = scBeats[0]?.score?.sourceStartSec ?? 0;
      let cursor = 1;
      const synthTimeline = {
        fps: 30,
        beats: scBeats.map((b) => {
          const frames = Math.max(45, Math.round((b.durationSec ?? 3) * 30));
          const out = {id: b.id, from: cursor, to: cursor + frames - 1};
          cursor = out.to + 1;
          return out;
        }),
        totalFrames: Math.max(1, cursor - 1),
      };
      const entries = resolveBeatScoreEntries(script, synthTimeline, bgmDir, runDir);
      const synthEntries = entries.filter((e) => e.kind === 'synth');
      if (synthEntries.length === entries.length && synthEntries.length > 0) {
        for (const e of synthEntries) {
          if (!VALID_SYNTH_ERAS.has(e.era)) {
            throw new Error(`Beat ${e.beatId}: unknown synth era "${e.era}" (expected one of ${[...VALID_SYNTH_ERAS].join(', ')})`);
          }
        }
        const uniqueSynthTracks = [...new Set(synthEntries.map((e) => e.track))];
        const synthTrackName = uniqueSynthTracks.length === 1 ? uniqueSynthTracks[0] : 'synth:score';
        const rawSynthGrid = buildSynthBeatGrid(synthTrackName, synthTimeline.totalFrames / 30 + offsetSec);
        const projected = projectGridTimes(rawSynthGrid, offsetSec);
        return deferCustom
          ? {grid: projected, trackDurationSec: null, offsetSec, deferredAudio: null}
          : projected;
      }
      const fileEntries = entries.filter((e) => e.kind === 'file');
      const uniquePaths = [...new Set(fileEntries.map((e) => e.path))];
      if (fileEntries.length !== entries.length || uniquePaths.length !== 1) {
        throw new Error(
          `--beat-grid supports single-track file or pure synth beat-segments; got ${entries.length - fileEntries.length} synth and ${uniquePaths.length} unique file tracks (pass --beat-grid-file <json> for custom mixes)`,
        );
      }
      audioPath = uniquePaths[0];
    }
    const {abs, digest, match} = catalogTrackMatch(audioPath, bgmDir);
    if (match) {
      const projected = projectGridTimes(match.grid, offsetSec);
      return deferCustom
        ? {grid: projected, trackDurationSec: match.durationSec, offsetSec, deferredAudio: null}
        : projected;
    }
    if (deferCustom) {
      return {grid: null, trackDurationSec: null, offsetSec, deferredAudio: {path: abs, digest, track: path.basename(abs)}};
    }
    const rawGrid = resolveFileBeatGrid(abs, {bgmDir, vp});
    const projected = projectGridTimes(rawGrid, offsetSec);
    return projected;
  }
  throw new Error(`--beat-grid requires --music auto, file, or single-track beat-segments (got mode "${musicMode}")`);
}

function voiceOptions(argv) {
  const args = {force: false};
  const flags = {'--film': 'film', '--tts': 'tts', '--voice-file': 'voiceFile', '--timeline-file': 'timelineFile', '--beat-grid-file': 'beatGridFile'};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--force') args.force = true;
    else if (flag === '--beat-align' || flag === '--no-beat-align') args.beatAlign = flag === '--beat-align';
    else if (flag === '--beat-grid') args.beatGrid = true;
    else if (Object.hasOwn(flags, flag)) args[flags[flag]] = argumentValue(argv, i++);
    else throw new Error(`Unknown flag for voice: ${flag}`);
  }
  return args;
}

export function runVoice(argv) {
  const args = voiceOptions(argv);
  return withRunStage(args.film, 'voice', (ctx) => buildVoice(ctx, args));
}

export function buildVoice({film, runDir, owner, invalidate}, args = {}) {
  assertOwner(owner, runDir);
  const {script} = loadValidatedScript(film, runDir);
  if (args.timelineFile !== undefined && (args.tts !== 'audio' || !args.voiceFile))
    throw new Error('--timeline-file requires --tts audio --voice-file <wav>');
  const timelineFile = args.timelineFile && checkedPath(args.timelineFile);
  const configuredFile = args.voiceFile ?? film.voiceFile;
  const voiceFile = configuredFile && checkedPath(args.voiceFile ? configuredFile : path.resolve(runDir, configuredFile));
  const contract = filmContractFromConfig(film, getStyleMeta(film.style));
  const configuredTts = args.tts ?? film.tts ?? (contract.narrationMode === 'spoken' ? 'auto' : 'none');
  const tts = resolveTts(configuredTts, voiceFile);
  if (tts === 'audio' && (!voiceFile || !fs.statSync(voiceFile, {throwIfNoEntry: false})?.isFile()))
    throw new Error('Audio TTS requires an existing --voice-file <path>');
  const musicMode = film.music?.mode ?? 'none';
  if (args.beatAlign === true) {
    if (tts === 'none' || tts === 'audio') {
      throw new Error(`--beat-align requires synthesized speech (not supported with --tts ${tts})`);
    }
    if (musicMode !== 'auto' && musicMode !== 'file') {
      throw new Error(`--beat-align requires --music auto or single-file music (got mode "${musicMode}")`);
    }
  }
  const explicitGridRequested = Boolean(args.beatGrid || args.beatGridFile);
  if (explicitGridRequested && args.beatAlign === false) {
    throw new Error('Cannot combine --beat-grid/--beat-grid-file with --no-beat-align');
  }
  const canUseGrid = tts !== 'none' && tts !== 'audio';
  const custom = !explicitGridRequested && canUseGrid && musicMode === 'file' && args.beatAlign === true
    ? resolveMusicTrack(film.music, script)
    : null;
  const staticGrid = !explicitGridRequested && canUseGrid && musicMode === 'auto' && args.beatAlign !== false
    ? resolveStaticBeatGrid(script.mood)
    : null;
  const staticDurationSec = staticGrid
    ? readJson(path.join(BGM_DIR, 'beat_grid.json')).tracks?.[staticGrid.track]?.duration_s ?? null
    : null;
  const explicitPlan = explicitGridRequested
    ? resolveFilmBeatGrid({
        film,
        script,
        beatGridFlag: args.beatGrid,
        beatGridFile: args.beatGridFile,
        runDir,
        deferCustom: true,
      })
    : null;
  const beatTrack =
    explicitPlan?.grid?.track ??
    explicitPlan?.deferredAudio?.track ??
    staticGrid?.track ??
    (custom && path.basename(custom.path));
  const beatGridSha = explicitPlan
    ? explicitPlan.grid
      ? sha256(JSON.stringify([explicitPlan.grid, explicitPlan.trackDurationSec, explicitPlan.offsetSec]))
      : sha256(JSON.stringify([explicitPlan.deferredAudio.digest, fileDigest(customGridProducer), explicitPlan.offsetSec]))
    : staticGrid
      ? sha256(JSON.stringify(staticGrid))
      : custom && sha256(JSON.stringify([fileDigest(custom.path), fileDigest(customGridProducer)]));
  const overrides = {
    ...(args.tts !== undefined && {tts: args.tts}),
    ...(args.voiceFile !== undefined && {voiceFile}),
    ...(timelineFile && {timelineFile}),
    ...(args.beatAlign !== undefined && {beatAlign: args.beatAlign}),
    ...(args.beatGrid !== undefined && {beatGrid: args.beatGrid}),
    ...(args.beatGridFile !== undefined && {beatGridFile: checkedPath(args.beatGridFile)}),
  };
  const identity = voiceIdentity(script.beats, process.env, {tts, voiceFile, timelineFile, lang: film.lang, beatTrack, beatGridSha});
  const {settings} = identity;
  const sig = Object.keys(overrides).length ? sha256(JSON.stringify([identity.sig, overrides])) : identity.sig;
  const cached = !args.force && cachedVoice(runDir, sig);
  if (cached) return cached;

  let patch;
  if (args.patchBeat && tts !== 'audio') {
    const previous = cachedVoice(runDir);
    if (previous) {
      const previousBeats = validateBeatRanges(previous);
      if (previousBeats.length !== script.beats.length ||
          previousBeats.some(({id}, i) => id !== script.beats[i].id))
        throw new Error('Patch requires the previous narration beat order; run a2v voice for a changed beat list');
      patch = {timeline: previous, chapter: previousBeats.findIndex(({id}) => id === args.patchBeat) + 1};
    } else if (['voice.meta.json', 'timeline.json', 'audio_narration.wav'].some((name) =>
      fs.existsSync(path.join(runDir, name)))) {
      throw new Error('Patch requires intact previous narration artifacts; restore them or run a2v voice');
    }
  }

  invalidate();
  const vp = fs.mkdtempSync(path.join(runDir, '.voice-'));
  try {
    const started = performance.now();
    let beatGrid = explicitPlan?.grid ?? staticGrid;
    let trackDurationSec = explicitPlan?.trackDurationSec ?? staticDurationSec;
    const gridOffsetSec = explicitPlan?.offsetSec ?? 0;
    const gridFile = path.join(vp, 'beat_grid.json');
    if (custom) {
      execFileSync(python, [customGridProducer, '--audio', custom.path, '--out', gridFile], {stdio: 'inherit'});
      const rawCustom = readJson(gridFile);
      trackDurationSec = Number.isFinite(rawCustom.duration_s) ? rawCustom.duration_s : null;
      beatGrid = gridRecord(rawCustom, beatTrack);
    } else if (explicitPlan?.deferredAudio) {
      execFileSync(python, [customGridProducer, '--audio', explicitPlan.deferredAudio.path, '--out', gridFile], {stdio: 'inherit'});
      const rawCustom = readJson(gridFile);
      trackDurationSec = Number.isFinite(rawCustom.duration_s) ? rawCustom.duration_s : null;
      beatGrid = projectGridTimes(gridRecord(rawCustom, beatTrack), gridOffsetSec);
      const {track: file, ...data} = beatGrid;
      writeJson(gridFile, {file, ...data});
    } else if (beatGrid) {
      const {track: file, ...data} = beatGrid;
      writeJson(gridFile, {file, ...data});
    }
    const {wavFile, timeline} = tts === 'audio'
      ? alignVoice({runDir, vp, voiceFile, settings, timelineFile})
      : tts === 'none'
        ? synthesizeSilentVoice({script, vp, settings})
        : synthesizeVoice({film, script, runDir, vp, sig, settings, gridFile: canUseGrid && beatGrid ? gridFile : undefined, patch});
    if (timelineFile || script.beats.some(b => b.translation)) {
      validateSpokenTimeline(script.beats, timeline, settings.lang, Boolean(timelineFile));
    }
    if (beatGrid) {
      const filmDurSec = timeline.totalFrames / (timeline.fps || 30);
      timeline.beatGrid = extendBeatGridForDuration(beatGrid, trackDurationSec, filmDurSec, gridOffsetSec);
    }
    const timelinePath = path.join(vp, 'timeline.json');
    writeJson(timelinePath, timeline);
    const meta = {
      sig, settings, ...(Object.keys(overrides).length && {overrides}), wav: fileDigest(wavFile), timeline: fileDigest(timelinePath),
      slug: film.slug, style: film.style, voiceSec: (performance.now() - started) / 1000,
    };
    publishVoice(runDir, vp, wavFile, meta);
    console.log(`[voice] ${timeline.totalFrames} frames -> ${runDir}`);
    return timeline;
  } finally {
    fs.rmSync(vp, {recursive: true, force: true});
  }
}

function synthesizeVoice({film, script, runDir, vp, sig, settings, gridFile, patch}) {
  const cache = checkedPath(path.join(runDir, '.voice-cache'));
  const blocks = path.join(vp, 'audio/cache');
  if (fs.existsSync(cache)) copyDirRecursive(cache, blocks);
  for (const sub of ['scripts', 'script', 'src/common', 'public/assets/v'])
    fs.mkdirSync(path.join(vp, sub), {recursive: true});
  const {width, height} = getAspectSpec(film.aspect);
  writeJson(path.join(vp, 'project.json'), {
    schemaVersion: 1, status: 'draft', slug: 'v', fps: 30, width, height, voiceSignature: sig,
  });
  fs.writeFileSync(path.join(vp, 'src/config.ts'), `export const VIDEO = { slug: 'v', lang: '${settings.lang}' };\n`);
  const lines = script.beats.flatMap((b, i) => [`# CHAPTER ${i + 1} ${b.intent.replace(/\s+/g, ' ').trim()}`, ...b.narration]);
  fs.writeFileSync(path.join(vp, 'script/narration.txt'), lines.join('\n') + '\n');
  for (const file of producers) fs.copyFileSync(path.join(REPO_ROOT, 'scripts', file), path.join(vp, 'scripts', file));
  const producerArgs = [path.join(vp, 'scripts/tts_build.py'), '--force'];
  if (gridFile) producerArgs.push('--beat-grid', path.relative(vp, gridFile));
  if (patch) {
    writeJson(path.join(vp, 'patch.json'), patch);
    fs.copyFileSync(checkedPath(path.join(runDir, 'audio_narration.wav')), path.join(vp, 'previous.wav'),
      fs.constants.COPYFILE_FICLONE);
    producerArgs.push('--patch', 'patch.json', 'previous.wav');
  }
  const engineEnv = {TTS_ENGINE: settings.TTS_ENGINE};
  if (settings.TTS_ENGINE === 'minimax') engineEnv.MINIMAX_VOICE = settings.voice;
  if (settings.TTS_ENGINE === 'edge') Object.assign(engineEnv, {EDGE_VOICE: settings.voice, RATE: settings.rate});
  execFileSync(python, producerArgs, {
    cwd: vp, stdio: 'inherit', env: {...process.env, ...overrides, ...engineEnv},
  });
  const rawFile = path.join(vp, 'script/timeline.json');
  const wavFile = path.join(vp, 'public/assets/v/audio_narration.wav');
  const done = readJson(path.join(vp, 'script/voice.complete.json'));
  if (done.voiceSignature !== sig || done.wav !== fileDigest(wavFile) || done.timeline !== fileDigest(rawFile))
    throw new Error('Incomplete Python voice generation');
  const raw = readJson(rawFile);
  if (!['en', 'zh'].includes(raw.lang)) throw new Error('Invalid producer narration language');
  const timeline = projectTimeline(script.beats, raw, raw.lang);
  if (patch) validateBeatRanges(timeline);
  fs.mkdirSync(cache, {recursive: true});
  const names = fs.readdirSync(blocks);
  names.sort((a, b) => Number(a.endsWith('.complete.json')) - Number(b.endsWith('.complete.json')));
  for (const name of names) fs.renameSync(path.join(blocks, name), checkedPath(path.join(cache, name)));
  return {wavFile, timeline};
}

function writeSilentStereoWav(outPath, totalFrames, fps = 30, sampleRate = 48000) {
  const samples = Math.round((totalFrames * sampleRate) / fps);
  const dataBytes = samples * 4;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataBytes, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataBytes, 40);
  const fd = fs.openSync(outPath, 'w');
  try {
    fs.writeSync(fd, header);
    const zeroChunk = Buffer.alloc(Math.min(dataBytes, 1024 * 1024));
    let remaining = dataBytes;
    while (remaining > 0) {
      const writeLen = Math.min(remaining, zeroChunk.length);
      fs.writeSync(fd, zeroChunk, 0, writeLen);
      remaining -= writeLen;
    }
  } finally {
    fs.closeSync(fd);
  }
}

function synthesizeSilentVoice({script, vp, settings}) {
  const fps = 30;
  const leadFrames = 12;
  const lineGapFrames = 6;
  const chunkGapFrames = 3;
  const beatGapFrames = 45;
  const tailFrames = 60;
  const sep = settings.lang === 'en' ? ' ' : '';
  const hasExplicitDurations = script.beats.some((b) => Number.isFinite(b.durationSec));
  const sentences = [];
  const beatRanges = [];
  let cursor = hasExplicitDurations ? 1 : 1 + leadFrames;
  let sentenceCounter = 0;

  for (const [bIdx, beat] of script.beats.entries()) {
    const sentenceStartIdx = sentences.length;
    if (Number.isFinite(beat.durationSec)) {
      const beatFrames = Math.max(45, Math.round(beat.durationSec * fps));
      const beatFrom = cursor;
      const beatTo = beatFrom + beatFrames - 1;
      const lines = Array.isArray(beat.narration) ? beat.narration : [];
      if (lines.length > 0) {
        const pad = Math.min(8, Math.floor(beatFrames * 0.1));
        const usable = Math.max(1, beatFrames - pad * 2);
        const slot = Math.max(1, Math.floor(usable / lines.length));
        for (const [lIdx, line] of lines.entries()) {
          const lineFrom = beatFrom + pad + lIdx * slot;
          const lineTo = lIdx + 1 === lines.length ? beatTo - pad : Math.min(beatTo - pad, lineFrom + slot - 2);
          const chunks = spokenChunks(line);
          const subs = [];
          const chunkSpan = Math.max(1, Math.floor((lineTo - lineFrom + 1) / Math.max(1, chunks.length)));
          for (const [cIdx, chunk] of chunks.entries()) {
            const subFrom = lineFrom + cIdx * chunkSpan;
            const subTo = cIdx + 1 === chunks.length ? lineTo : Math.min(lineTo, subFrom + chunkSpan - 1);
            const points = Array.from(chunk);
            const durFrames = Math.max(1, subTo - subFrom + 1);
            const chars = points.map((_, idx) =>
              subFrom + Math.floor((idx * durFrames) / Math.max(1, points.length))
            );
            subs.push({from: subFrom, to: subTo, text: chunk, chars});
          }
          sentences.push({
            id: `s${++sentenceCounter}`,
            beatId: beat.id,
            from: lineFrom,
            to: lineTo,
            text: chunks.join(sep),
            subs,
          });
        }
      }
      beatRanges.push({
        id: beat.id,
        intent: beat.intent,
        sentenceStartIdx,
        sentenceCount: lines.length,
        explicitFrom: beatFrom,
        explicitTo: beatTo,
        firstFrom: beatFrom,
        lastTo: beatTo,
      });
      cursor = beatTo + 1;
      continue;
    }

    if (bIdx > 0) cursor += beatGapFrames;
    const beatFirstLineFrom = cursor;
    for (const [lIdx, line] of beat.narration.entries()) {
      if (lIdx > 0) cursor += lineGapFrames;
      const chunks = spokenChunks(line);
      const subs = [];
      const lineFrom = cursor;
      for (const [cIdx, chunk] of chunks.entries()) {
        if (cIdx > 0) cursor += chunkGapFrames;
        const points = Array.from(chunk);
        let cjk = 0;
        let other = 0;
        for (const ch of points) {
          if (/\s/.test(ch)) continue;
          if (/[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u.test(ch)) cjk++;
          else other++;
        }
        const sec = cjk / 6.2 + other / 16 + 0.55;
        const durFrames = Math.max(48, Math.round(sec * fps));
        const subFrom = cursor;
        const subTo = subFrom + durFrames - 1;
        const chars = points.map((_, idx) =>
          subFrom + Math.floor((idx * durFrames) / Math.max(1, points.length))
        );
        subs.push({from: subFrom, to: subTo, text: chunk, chars});
        cursor = subTo + 1;
      }
      const lineTo = subs.at(-1).to;
      sentences.push({
        id: `s${++sentenceCounter}`,
        beatId: beat.id,
        from: lineFrom,
        to: lineTo,
        text: chunks.join(sep),
        subs,
      });
    }
    beatRanges.push({
      id: beat.id,
      intent: beat.intent,
      sentenceStartIdx,
      sentenceCount: beat.narration.length,
      firstFrom: beatFirstLineFrom,
      lastTo: sentences.at(-1).to,
    });
  }

  const totalFrames = hasExplicitDurations ? cursor - 1 : cursor + tailFrames - 1;
  const beats = beatRanges.map((entry, idx) => {
    const from = entry.explicitFrom ?? (idx === 0 ? 1 : Math.floor((beatRanges[idx - 1].lastTo + entry.firstFrom) / 2) + 1);
    const to = entry.explicitTo ?? (idx + 1 === beatRanges.length
      ? totalFrames
      : Math.floor((entry.lastTo + beatRanges[idx + 1].firstFrom) / 2));
    return {
      id: entry.id,
      intent: entry.intent,
      from,
      to,
      sentenceStartIdx: entry.sentenceStartIdx,
      sentenceCount: entry.sentenceCount,
    };
  });
  const timeline = {fps, totalFrames, sentences, beats};
  validateBeatRanges(timeline);
  const wavFile = path.join(vp, 'audio_narration.wav');
  writeSilentStereoWav(wavFile, totalFrames, fps, 48000);
  return {wavFile, timeline};
}

export function validateSpokenTimeline(beats, timeline, lang, imported) {
  if (timeline.beats.length !== beats.length) throw new Error('Timeline beat count differs from script');
  const ids = new Set();
  for (const [i, beat] of beats.entries()) {
    const range = timeline.beats[i];
    if (range.id !== beat.id || range.sentenceCount !== beat.narration.length)
      throw new Error('Timeline beat differs from script: ' + beat.id);
    for (const [line, raw] of beat.narration.entries()) {
      const sentence = timeline.sentences[range.sentenceStartIdx + line];
      const parts = spokenChunks(raw);
      if (!sentence?.id || ids.has(sentence.id) || typeof sentence.id !== 'string' ||
          sentence.text !== parts.join(lang === 'en' ? ' ' : '') || sentence.subs.length !== parts.length)
        throw new Error('Timeline sentence disagrees with narration in ' + beat.id);
      ids.add(sentence.id);
      const translation = beat.translation?.[line].split('|').map(s => s.trim());
      for (const [index, sub] of sentence.subs.entries()) {
        if (sub.text !== parts[index]) throw new Error('Timeline subtitle disagrees with narration in ' + beat.id);
        if (!translation) continue;
        if (imported && sub.secondaryText !== undefined && sub.secondaryText !== translation[index])
          throw new Error('Timeline secondaryText disagrees with translation in ' + beat.id);
        sub.secondaryText = translation[index];
      }
    }
  }
  validateBeatRanges(timeline);
  loadTemplateModule('core/time.ts').createTimeHelper(timeline);
}

export function validateWavDuration(wavFile, timeline) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0',
    '-show_entries', 'stream=duration_ts,time_base:format=format_name', '-of', 'json', wavFile],
    {encoding:'utf8', stdio:'pipe'}));
  const stream = probe.streams?.[0];
  const [n, d] = (stream?.time_base ?? '').split('/').map(Number);
  const samples = Number(stream?.duration_ts);
  if (probe.format?.format_name !== 'wav' || !Number.isSafeInteger(samples) || samples <= 0 || !(n > 0 && d > 0))
    throw new Error('--voice-file must contain a WAV audio stream with a known duration');
  if (Math.abs(samples * n * 30 - timeline.totalFrames * d) > 3 * d)
    throw new Error('WAV duration differs from timeline by more than 0.1 seconds');
}

function alignVoice({runDir, vp, voiceFile, settings, timelineFile}) {
  const wavFile = path.join(vp, 'audio_narration.wav');
  if (timelineFile) {
    const bytes = fs.readFileSync(timelineFile);
    const timeline = JSON.parse(bytes);
    validateBeatRanges(timeline);
    fs.copyFileSync(voiceFile, wavFile, fs.constants.COPYFILE_FICLONE);
    if (sha256(bytes) !== settings.timelineSha || fileDigest(wavFile) !== settings.voiceFileSha)
      throw new Error('Voice inputs changed while importing');
    validateWavDuration(wavFile, timeline);
    return {wavFile, timeline};
  }
  const timelinePath = path.join(vp, 'aligned.json');
  const lang = settings.langTag.split('-')[0];
  const producerArgs = [aligner, '--audio', voiceFile, '--script', path.join(runDir, 'script.json'),
    '--out-wav', wavFile, '--out-timeline', timelinePath, '--lang', ['zh', 'en'].includes(lang) ? lang : 'auto',
    '--voice-fx', settings.fx];
  execFileSync(python, producerArgs, {stdio: 'inherit'});
  const timeline = readJson(timelinePath);
  validateBeatRanges(timeline);
  return {wavFile, timeline};
}
