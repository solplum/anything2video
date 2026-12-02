import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR, sha256} from './catalog.mjs';
import {loadValidatedScript, spokenChunks} from './check-script.mjs';
import {checkedPath, copyDirRecursive, fileDigest, readJson, writeJson} from './files.mjs';
import {assertOwner, withRunStage} from './run-state.mjs';

import {getAspectSpec} from './aspect.mjs';
import {argumentValue, TTS_ENGINES} from './init.mjs';
import {validateBeatRanges} from './remotion-host.mjs';
import {resolveMusicTrack} from './music.mjs';

const python = path.join(TEMPLATE_DIR, '.venv/bin/python');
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
    };
    if (engine === 'minimax') settings.group = env.MINIMAX_GROUP_ID?.trim() || '';
    else settings = {...overrides, lang, fx: settings.fx, prosody: settings.prosody, ...config[engine]};
    Object.assign(settings, {TTS_ENGINE: engine, langTag: options.lang ?? 'auto',
      beatTrack: options.beatTrack ?? null, beatGridSha: options.beatGridSha ?? null});
  }
  const revision = [...producers, 'lib/voice.mjs'].map((f) => fileDigest(path.join(REPO_ROOT, 'scripts', f)));
  if (settings.TTS_ENGINE === 'audio' && fs.existsSync(aligner))
    revision.push(fileDigest(aligner));
  const sig = sha256(
    JSON.stringify({beats: beats.map(({id, intent, narration}) => ({id, intent, narration})), settings, revision})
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

export function resolveStaticBeatGrid(mood, bgmDir = BGM_DIR) {
  const track = MOOD_TO_BGM[mood ?? 'knowledge'];
  if (!track || !Object.hasOwn(MOOD_TO_BGM, mood ?? 'knowledge')) throw new Error(`Unknown mood for auto music: ${mood}`);
  const {tracks} = readJson(path.join(bgmDir, 'beat_grid.json'));
  return gridRecord(tracks?.[track], track);
}

function voiceOptions(argv) {
  const args = {force: false};
  const flags = {'--film': 'film', '--tts': 'tts', '--voice-file': 'voiceFile'};
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === '--force') args.force = true;
    else if (flag === '--beat-align' || flag === '--no-beat-align') args.beatAlign = flag === '--beat-align';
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
  const configuredFile = args.voiceFile ?? film.voiceFile;
  const voiceFile = configuredFile && checkedPath(args.voiceFile ? configuredFile : path.resolve(runDir, configuredFile));
  const overrides = {
    ...(args.tts !== undefined && {tts: args.tts}),
    ...(args.voiceFile !== undefined && {voiceFile}),
    ...(args.beatAlign !== undefined && {beatAlign: args.beatAlign}),
  };
  const tts = resolveTts(args.tts ?? film.tts, voiceFile);
  if (tts === 'audio' && (!voiceFile || !fs.statSync(voiceFile, {throwIfNoEntry: false})?.isFile()))
    throw new Error('Audio TTS requires an existing --voice-file <path>');
  const custom = film.music?.mode === 'file' && args.beatAlign === true ? resolveMusicTrack(film.music, script) : null;
  const staticGrid = film.music?.mode === 'auto' && args.beatAlign !== false ? resolveStaticBeatGrid(script.mood) : null;
  const beatTrack = staticGrid?.track ?? (custom && path.basename(custom.path));
  const beatGridSha = staticGrid ? sha256(JSON.stringify(staticGrid)) :
    custom && sha256(JSON.stringify([fileDigest(custom.path), fileDigest(customGridProducer)]));
  const identity = voiceIdentity(script.beats, process.env, {tts, voiceFile, lang: film.lang, beatTrack, beatGridSha});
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
    let beatGrid = staticGrid;
    const gridFile = path.join(vp, 'beat_grid.json');
    if (custom) {
      execFileSync(python, [customGridProducer, '--audio', custom.path, '--out', gridFile], {stdio: 'inherit'});
      beatGrid = gridRecord(readJson(gridFile), beatTrack);
    } else if (beatGrid) {
      const {track: file, ...data} = beatGrid;
      writeJson(gridFile, {file, ...data});
    }
    const {wavFile, timeline} = tts === 'audio'
      ? alignVoice({runDir, vp, voiceFile, settings})
      : synthesizeVoice({film, script, runDir, vp, sig, settings, gridFile: beatGrid && gridFile, patch});
    if (beatGrid) timeline.beatGrid = beatGrid;
    const timelinePath = path.join(vp, 'timeline.json');
    writeJson(timelinePath, timeline);
    const meta = {
      sig, settings, ...(Object.keys(overrides).length && {overrides}), wav: fileDigest(wavFile), timeline: fileDigest(timelinePath),
      slug: film.slug, style: film.style, voiceSec: (performance.now() - started) / 1000,
    };
    const publishedWav = checkedPath(path.join(runDir, 'audio_narration.wav'));
    const publishedTimeline = checkedPath(path.join(runDir, 'timeline.json'));
    const publishedMeta = checkedPath(path.join(runDir, 'voice.meta.json'));
    fs.renameSync(wavFile, publishedWav);
    fs.renameSync(timelinePath, publishedTimeline);
    writeJson(publishedMeta, meta);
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

function alignVoice({runDir, vp, voiceFile, settings}) {
  const wavFile = path.join(vp, 'audio_narration.wav');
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
