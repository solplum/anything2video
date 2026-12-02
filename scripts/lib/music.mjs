import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {ffmpegLog} from './ffmpeg.mjs';
import {assertOwner, withRunLock, withRunStage} from './run-state.mjs';
import {checkedPath, component, fileDigest} from './files.mjs';
import {BGM_DIR, MOOD_TO_BGM, getStyleMeta, REPO_ROOT, TEMPLATE_DIR, sha256} from './catalog.mjs';

export function resolveMusicTrack(musicSpec, script, bgmDir = BGM_DIR) {
  if (!musicSpec || musicSpec.mode === 'none') {
    return {mode: 'none', path: null, key: 'none'};
  }
  if (musicSpec.mode === 'auto') {
    const mood = script?.mood || 'knowledge';
    const file = MOOD_TO_BGM[mood];
    if (!file) throw new Error(`Unknown mood for auto music: ${mood}`);
    if (file.startsWith('wx-')) throw new Error(`Unlicensed wx-* track blocked in auto mode: ${file}`);
    const abs = path.join(bgmDir, file);
    if (!fs.existsSync(abs)) throw new Error(`Auto BGM file missing: ${abs}`);
    return {mode: 'auto', mood, path: abs, key: `auto-${mood}`};
  }
  if (musicSpec.mode === 'file') {
    const abs = path.resolve(musicSpec.path);
    if (!fs.existsSync(abs)) throw new Error(`Music file not found: ${abs}`);
    return {mode: 'file', path: abs, key: `file-${sha256(abs).slice(0, 8)}`};
  }
  throw new Error(`Invalid music mode: ${musicSpec.mode}`);
}

function measurement(log, pass) {
  const match = log.match(/\{[^{}]*"input_i"[^{}]*\}/);
  if (!match) throw new Error(`Missing loudnorm pass ${pass} measurements: ${log.slice(-500)}`);
  const data = JSON.parse(match[0]);
  for (const key of [
    'input_i',
    'input_tp',
    'input_lra',
    'input_thresh',
    'target_offset',
    'output_i',
    'output_tp',
    'output_lra',
    'output_thresh',
  ]) {
    if (
      !['string', 'number'].includes(typeof data[key]) ||
      !String(data[key]).trim() ||
      !Number.isFinite(Number(data[key]))
    ) {
      throw new Error(`Invalid loudnorm pass ${pass} measurement ${key}: ${data[key]}`);
    }
  }
  return data;
}

export function twoPassLoudnorm(inputWav, outputWav) {
  const args = ['-y', '-i', inputWav, '-map', '0:a:0', '-af'];
  const target = 'loudnorm=I=-16:TP=-2.0:LRA=9';
  const m = measurement(ffmpegLog([...args, target + ':print_format=json', '-f', 'null', '-']), 1);
  const filter = [
    target,
    `measured_I=${m.input_i}`,
    `measured_TP=${m.input_tp}`,
    `measured_LRA=${m.input_lra}`,
    `measured_thresh=${m.input_thresh}`,
    `offset=${m.target_offset}`,
    'linear=true',
    'print_format=json',
  ].join(':');
  const out = measurement(ffmpegLog([...args, filter, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', outputWav]), 2);
  return {lufs: Number(out.output_i), truePeak: Number(out.output_tp)};
}

function mixAudio({film, runDir, eventsPath, workDir, owner, inputDir = runDir}) {
  assertOwner(owner, runDir);
  const evFile = eventsPath || path.join(runDir, 'events.json');
  if (eventsPath && !fs.existsSync(evFile)) throw new Error(`Missing events input: ${evFile}`);
  const script = JSON.parse(fs.readFileSync(checkedPath(path.join(inputDir, 'script.json')), 'utf8'));
  const timeline = JSON.parse(fs.readFileSync(checkedPath(path.join(inputDir, 'timeline.json')), 'utf8'));
  const narWav = checkedPath(path.join(inputDir, 'audio_narration.wav'));
  if (!fs.existsSync(narWav)) throw new Error(`Missing narration audio: ${narWav}`);

  if (timeline.fps !== 30 || !Number.isInteger(timeline.totalFrames) || timeline.totalFrames < 1)
    throw new Error('Music requires 30 fps and positive integer totalFrames');
  const durNum = timeline.totalFrames / timeline.fps;
  const dur = String(durNum);
  const events = fs.existsSync(evFile) ? JSON.parse(fs.readFileSync(evFile, 'utf8')) : [];
  const foleyEvents = fs.existsSync(evFile) ? evFile : path.join(workDir, 'events.json');
  if (!fs.existsSync(foleyEvents)) fs.writeFileSync(foleyEvents, '[]\n');
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
  if (!fs.existsSync(pyBin)) throw new Error(`Missing Python venv at ${pyBin}`);
  const foleyWav = path.join(workDir, 'audio_foley.wav');
  const foleyMetaPath = path.join(workDir, 'foley.meta.json');
  execFileSync(
    pyBin,
    [
      path.join(REPO_ROOT, 'scripts/foley.py'),
      '--events',
      foleyEvents,
      '--frames',
      String(timeline.totalFrames),
      '--fps',
      String(timeline.fps),
      '--style',
      film.style,
      '--out',
      foleyWav,
      '--meta',
      foleyMetaPath,
    ],
    {stdio: 'inherit'}
  );
  const foleyMeta = JSON.parse(fs.readFileSync(foleyMetaPath, 'utf8'));

  const musicSpec = resolveMusicTrack(film.music, script);
  let bgm = musicSpec.path;
  if (bgm && workDir === inputDir) {
    const archive = path.join(workDir, 'source', 'mix-input');
    fs.mkdirSync(archive, {recursive: true});
    const copied = path.join(archive, path.basename(bgm));
    fs.copyFileSync(bgm, copied, fs.constants.COPYFILE_FICLONE);
    bgm = copied;
  }
  const rawMixWav = path.join(workDir, 'audio_raw_mix.wav');
  const finalMixWav = path.join(workDir, 'audio_mix.wav');

  if (musicSpec.mode === 'none') {
    const filter = [
      `[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar]`,
      `[1:a]aresample=48000,volume=0.85[fol]`,
      `[nar][fol]amix=inputs=2:duration=first:normalize=0[out]`,
    ].join(';');
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        narWav,
        '-i',
        foleyWav,
        '-filter_complex',
        filter,
        '-map',
        '[out]',
        '-t',
        dur,
        '-ar',
        '48000',
        '-ac',
        '2',
        '-c:a',
        'pcm_f32le',
        rawMixWav,
      ],
      {stdio: 'pipe'}
    );
  } else {
    const fadeOutStart = Math.max(0.5, durNum - 2.5).toFixed(3);
    const filter = [
      `[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar_raw]`,
      `[nar_raw]asplit=2[nar][nar_sc]`,
      `[1:a]aresample=48000,volume=0.85[fol]`,
      `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,volume=-19dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`,
      `[bgm_base][nar_sc]sidechaincompress=threshold=0.015:ratio=3:attack=50:release=1400[bgm_duck]`,
      `[nar][fol][bgm_duck]amix=inputs=3:duration=first:normalize=0[out]`,
    ].join(';');
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        narWav,
        '-i',
        foleyWav,
        '-stream_loop',
        '-1',
        '-i',
        bgm,
        '-filter_complex',
        filter,
        '-map',
        '[out]',
        '-t',
        dur,
        '-ar',
        '48000',
        '-ac',
        '2',
        '-c:a',
        'pcm_f32le',
        rawMixWav,
      ],
      {stdio: 'pipe'}
    );
  }

  const norm = twoPassLoudnorm(rawMixWav, finalMixWav);
  const mixMeta = {
    musicSpec,
    bgmSha256: bgm && fileDigest(bgm),
    manifestEventCount: events.length,
    foleyEventCount: foleyMeta.renderedEvents,
    foleySha256: foleyMeta.sha256,
    lufs: norm.lufs,
    truePeak: norm.truePeak,
  };
  fs.writeFileSync(path.join(workDir, 'mix.meta.json'), JSON.stringify(mixMeta, null, 2) + '\n');
  console.log(
    `[music] mode=${musicSpec.mode} events=${foleyMeta.renderedEvents}/${events.length} lufs=${norm.lufs} tp=${norm.truePeak} -> ${finalMixWav}`
  );
  return {wavPath: finalMixWav, mixMeta};
}

export function runMusic(argv) {
  let filmArg;
  let eventsArg;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--events') {
      eventsArg = argv[++i];
      if (!eventsArg || eventsArg.startsWith('--')) throw new Error('--events requires a path');
    } else throw new Error(`Unknown flag for music: ${k}`);
  }
  return withRunStage(filmArg, 'music', (ctx) =>
    publishMix({...ctx, eventsPath: eventsArg && path.resolve(eventsArg)})
  );
}

export function runMusicStage(options) {
  if (options.owner) return mixAudio(options);
  return withRunLock(options.runDir, 'music', (ctx) => publishMix({...options, ...ctx}));
}

function publishMix({film, runDir, owner, eventsPath}) {
  getStyleMeta(component(film.style, 'style'));
  if (film.slug !== undefined) component(film.slug, 'slug');
  const workDir = fs.mkdtempSync(path.join(runDir, '.music-'));
  try {
    const {mixMeta} = mixAudio({film, runDir, owner, workDir, eventsPath});
    const names = fs.readdirSync(workDir).filter((name) => name !== 'mix.meta.json');
    for (const name of [...names, 'mix.meta.json']) {
      fs.renameSync(path.join(workDir, name), checkedPath(path.join(runDir, name)));
    }
    return {wavPath: path.join(runDir, 'audio_mix.wav'), mixMeta};
  } finally {
    fs.rmSync(workDir, {recursive: true, force: true});
  }
}
