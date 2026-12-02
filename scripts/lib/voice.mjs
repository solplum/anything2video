import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {REPO_ROOT, TEMPLATE_DIR, sha256} from './catalog.mjs';
import {loadValidatedScript, spokenChunks} from './check-script.mjs';
import {checkedPath, copyDirRecursive, fileDigest, readJson, writeJson} from './files.mjs';
import {withRunStage} from './run-state.mjs';

const producers = ['tts_build.py', 'narration_lib.py', 'audio_project.py', 'voice_fx.py'];
const overrides = {TTS_ENGINE: 'minimax', MINIMAX_SPEED: '1.15', LEAD: '10', CHAPTER_GAP: '16', GAP: '8', TAIL: '45'};

export function voiceIdentity(beats, env = process.env) {
  const text = beats
    .flatMap((b) => b.narration.map((s) => (s.includes('{#') ? spokenChunks(s).join('|') : s.trim())))
    .join('');
  const lang = [...text].filter((ch) => ch >= '一' && ch <= '鿿').length >= 0.2 * [...text].length ? 'zh' : 'en';
  const voice =
    env.MINIMAX_VOICE ||
    (lang === 'en' ? (env.MINIMAX_EN_VOICE ?? 'English_Trustworthy_Man') : 'Chinese (Mandarin)_Reliable_Executive');
  const settings = {
    ...overrides,
    model: env.MINIMAX_TTS_MODEL ?? 'speech-2.6-hd',
    voice,
    lang,
    host: (env.MINIMAX_API_HOST ?? 'https://api.minimaxi.com').replace(/\/+$/, ''),
    fx: (env.VOICE_FX ?? 'on').trim().toLowerCase(),
    prosody: env.PROSODY_MODE ?? 'natural',
  };
  const revision = [...producers, 'lib/voice.mjs'].map((f) => fileDigest(path.join(REPO_ROOT, 'scripts', f)));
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
    const from = idx ? Math.max(1, starts[idx] - 12) : 1;
    const to = idx + 1 === beats.length ? raw.total_frames : Math.max(from, starts[idx + 1] - 13);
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
      meta?.sig === sig &&
      meta.timeline === fileDigest(timeline) &&
      meta.wav === fileDigest(path.join(runDir, 'audio_narration.wav'))
    ) {
      return readJson(timeline);
    }
  } catch (err) {
    if (!(err instanceof SyntaxError) && err.code !== 'ENOENT') throw err;
  }
}

export function runVoice(argv) {
  let filmArg,
    force = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--force') force = true;
    else if (argv[i] === '--film') filmArg = argv[++i];
    else throw new Error(`Unknown flag for voice: ${argv[i]}`);
  }
  return withRunStage(filmArg, 'voice', ({film, runDir, invalidate}) => {
    const {script} = loadValidatedScript(film, runDir);
    const {sig, settings} = voiceIdentity(script.beats);
    const cached = !force && cachedVoice(runDir, sig);
    if (cached) return cached;
    invalidate();
    const vp = fs.mkdtempSync(path.join(runDir, '.voice-'));
    try {
      const cache = checkedPath(path.join(runDir, '.voice-cache'));
      if (fs.existsSync(cache)) copyDirRecursive(cache, path.join(vp, 'audio/cache'));
      for (const sub of ['scripts', 'script', 'src/common', 'public/assets/v'])
        fs.mkdirSync(path.join(vp, sub), {recursive: true});
      writeJson(path.join(vp, 'project.json'), {
        schemaVersion: 1,
        status: 'draft',
        slug: 'v',
        fps: 30,
        width: 1920,
        height: 1080,
        voiceSignature: sig,
      });
      fs.writeFileSync(
        path.join(vp, 'src/config.ts'),
        `export const VIDEO = { slug: 'v', lang: '${settings.lang}' };\n`
      );
      const lines = script.beats.flatMap((b, i) => [
        `# CHAPTER ${i + 1} ${b.intent.replace(/\s+/g, ' ').trim()}`,
        ...b.narration,
      ]);
      fs.writeFileSync(path.join(vp, 'script/narration.txt'), lines.join('\n') + '\n');
      for (const file of producers)
        fs.copyFileSync(path.join(REPO_ROOT, 'scripts', file), path.join(vp, 'scripts', file));
      const started = performance.now();
      execFileSync(path.join(TEMPLATE_DIR, '.venv/bin/python'), [path.join(vp, 'scripts/tts_build.py'), '--force'], {
        cwd: vp,
        stdio: 'inherit',
        env: {...process.env, ...overrides, MINIMAX_VOICE: settings.voice},
      });
      const rawFile = path.join(vp, 'script/timeline.json'),
        wavFile = path.join(vp, 'public/assets/v/audio_narration.wav');
      const done = readJson(path.join(vp, 'script/voice.complete.json'));
      if (done.voiceSignature !== sig || done.wav !== fileDigest(wavFile) || done.timeline !== fileDigest(rawFile))
        throw new Error('Incomplete Python voice generation');
      const raw = readJson(rawFile);
      if (raw.lang !== settings.lang) throw new Error('Voice language differs from requested narration');
      const timeline = projectTimeline(script.beats, raw, settings.lang);
      writeJson(rawFile, timeline);
      const meta = {
        sig,
        settings,
        wav: done.wav,
        timeline: fileDigest(rawFile),
        slug: film.slug,
        style: film.style,
        voiceSec: (performance.now() - started) / 1000,
      };
      const blocks = path.join(vp, 'audio/cache');
      fs.mkdirSync(cache, {recursive: true});
      const names = fs.readdirSync(blocks);
      names.sort((a, b) => Number(a.endsWith('.complete.json')) - Number(b.endsWith('.complete.json')));
      for (const name of names) fs.renameSync(path.join(blocks, name), checkedPath(path.join(cache, name)));
      fs.renameSync(wavFile, checkedPath(path.join(runDir, 'audio_narration.wav')));
      fs.renameSync(rawFile, checkedPath(path.join(runDir, 'timeline.json')));
      writeJson(path.join(runDir, 'voice.meta.json'), meta);
      console.log(`[voice] ${timeline.totalFrames} frames -> ${runDir}`);
      return timeline;
    } finally {
      fs.rmSync(vp, {recursive: true, force: true});
    }
  });
}
