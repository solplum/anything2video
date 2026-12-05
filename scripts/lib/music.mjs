import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {ffmpegLog} from './ffmpeg.mjs';
import {assertOwner, withRunLock, withRunStage} from './run-state.mjs';
import {checkedPath, component, fileDigest} from './files.mjs';
import {BGM_DIR, MOOD_TO_BGM, getStyleMeta, REPO_ROOT, TEMPLATE_DIR, sha256} from './catalog.mjs';

export function parseMusicSegments(manifestPath) {
  const abs = path.resolve(manifestPath);
  if (!fs.existsSync(abs)) throw new Error(`Music segments file not found: ${abs}`);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(abs, 'utf8'));
  } catch (err) {
    throw new Error(`Invalid music segments JSON (${abs}): ${err.message}`);
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error(`Music segments manifest must be an object: ${abs}`);
  }
  if (raw.duckByNarration !== undefined && typeof raw.duckByNarration !== 'boolean') {
    throw new Error('Music segments duckByNarration must be a boolean');
  }
  if (!Array.isArray(raw.segments) || raw.segments.length === 0) {
    throw new Error('Music segments manifest requires a non-empty segments array');
  }
  const baseDir = path.dirname(abs);
  const segments = raw.segments.map((seg, index) => {
    if (!seg || typeof seg !== 'object' || Array.isArray(seg)) {
      throw new Error(`Music segment #${index} must be an object`);
    }
    if (typeof seg.path !== 'string' || !seg.path.trim()) {
      throw new Error(`Music segment #${index} requires a non-empty path`);
    }
    const segPath = path.resolve(baseDir, seg.path);
    if (!fs.existsSync(segPath)) {
      throw new Error(`Music segment #${index} file not found: ${segPath}`);
    }
    if (!Number.isFinite(seg.fromSec) || seg.fromSec < 0) {
      throw new Error(`Music segment #${index} requires finite fromSec >= 0`);
    }
    if (seg.toSec !== undefined && (!Number.isFinite(seg.toSec) || seg.toSec <= seg.fromSec)) {
      throw new Error(`Music segment #${index} toSec must be > fromSec`);
    }
    const sourceStartSec = seg.sourceStartSec === undefined ? 0 : seg.sourceStartSec;
    const fadeInSec = seg.fadeInSec === undefined ? 0.3 : seg.fadeInSec;
    const fadeOutSec = seg.fadeOutSec === undefined ? 0.4 : seg.fadeOutSec;
    if (typeof sourceStartSec !== 'number' || !Number.isFinite(sourceStartSec) || sourceStartSec < 0) {
      throw new Error(`Music segment #${index} sourceStartSec must be >= 0`);
    }
    if (
      typeof fadeInSec !== 'number' ||
      typeof fadeOutSec !== 'number' ||
      !Number.isFinite(fadeInSec) ||
      fadeInSec < 0 ||
      !Number.isFinite(fadeOutSec) ||
      fadeOutSec < 0
    ) {
      throw new Error(`Music segment #${index} fadeInSec/fadeOutSec must be >= 0`);
    }
    if (seg.gainDb !== undefined && (typeof seg.gainDb !== 'number' || !Number.isFinite(seg.gainDb))) {
      throw new Error(`Music segment #${index} gainDb must be finite`);
    }
    return {
      path: segPath,
      fromSec: seg.fromSec,
      ...(seg.toSec !== undefined && {toSec: seg.toSec}),
      sourceStartSec,
      fadeInSec,
      fadeOutSec,
      ...(seg.gainDb !== undefined && {gainDb: seg.gainDb}),
    };
  });
  return {duckByNarration: raw.duckByNarration, segments, abs};
}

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
  if (musicSpec.mode === 'segments') {
    const {abs, duckByNarration, segments} = parseMusicSegments(musicSpec.path);
    return {
      mode: 'segments',
      path: abs,
      duckByNarration,
      segments,
      key: `segments-${sha256(abs).slice(0, 8)}`,
    };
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
  let effectiveTts = film.tts;
  const voiceMetaPath = path.join(runDir, 'voice.meta.json');
  if (fs.existsSync(voiceMetaPath)) {
    let vm;
    try {
      vm = JSON.parse(fs.readFileSync(voiceMetaPath, 'utf8'));
    } catch (err) {
      throw new Error(`Unreadable voice metadata (${voiceMetaPath}): ${err.message}`);
    }
    if (!vm || typeof vm !== 'object' || Array.isArray(vm)) {
      throw new Error(`Invalid voice metadata (${voiceMetaPath}): expected a JSON object`);
    }
    if (typeof vm.settings?.TTS_ENGINE === 'string' && vm.settings.TTS_ENGINE.trim()) {
      effectiveTts = vm.settings.TTS_ENGINE.trim();
    }
  }
  const hasNarration = effectiveTts !== 'none';
  const duckByNarration = hasNarration && musicSpec.duckByNarration !== false;
  let bgm = musicSpec.path;
  let bgmSha256 = null;
  let segExecPaths = null;
  if (musicSpec.mode === 'segments') {
    const archive = workDir === inputDir ? path.join(workDir, 'source', 'mix-input') : null;
    const manifestName = path.basename(bgm);
    const copiedByOrig = new Map();
    const trackDigestByOrig = new Map();
    const usedNames = new Set([manifestName.toLowerCase()]);
    if (archive) fs.mkdirSync(archive, {recursive: true});
    for (const seg of musicSpec.segments) {
      if (copiedByOrig.has(seg.path)) continue;
      let dest = seg.path;
      if (archive) {
        let name = path.basename(seg.path);
        let idx = 1;
        while (usedNames.has(name.toLowerCase())) name = `${idx++}-${path.basename(seg.path)}`;
        usedNames.add(name.toLowerCase());
        dest = path.join(archive, name);
        fs.copyFileSync(seg.path, dest, fs.constants.COPYFILE_FICLONE);
      }
      copiedByOrig.set(seg.path, dest);
      trackDigestByOrig.set(seg.path, fileDigest(dest));
    }
    segExecPaths = musicSpec.segments.map((seg) => copiedByOrig.get(seg.path));
    if (archive) {
      const archivedManifest = {
        ...(musicSpec.duckByNarration !== undefined && {duckByNarration: musicSpec.duckByNarration}),
        segments: musicSpec.segments.map((seg) => ({
          ...seg,
          path: path.basename(copiedByOrig.get(seg.path)),
        })),
      };
      const archivedManifestPath = path.join(archive, manifestName);
      fs.writeFileSync(archivedManifestPath, Buffer.from(JSON.stringify(archivedManifest, null, 2) + '\n', 'utf8'));
    }
    const canonicalSegmentsSpec = {
      duckByNarration: musicSpec.duckByNarration !== false,
      segments: musicSpec.segments.map((seg) => ({
        trackSha256: trackDigestByOrig.get(seg.path),
        fromSec: seg.fromSec,
        ...(seg.toSec !== undefined && {toSec: seg.toSec}),
        sourceStartSec: seg.sourceStartSec,
        fadeInSec: seg.fadeInSec,
        fadeOutSec: seg.fadeOutSec,
        ...(seg.gainDb !== undefined && {gainDb: seg.gainDb}),
      })),
    };
    bgmSha256 = sha256(JSON.stringify(canonicalSegmentsSpec));
  } else if (bgm) {
    if (workDir === inputDir) {
      const archive = path.join(workDir, 'source', 'mix-input');
      fs.mkdirSync(archive, {recursive: true});
      const copied = path.join(archive, path.basename(bgm));
      fs.copyFileSync(bgm, copied, fs.constants.COPYFILE_FICLONE);
      bgm = copied;
    }
    bgmSha256 = fileDigest(bgm);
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
  } else if (musicSpec.mode === 'segments') {
    for (const [idx, seg] of musicSpec.segments.entries()) {
      if (seg.fromSec >= durNum) {
        throw new Error(`Music segment #${idx} starts at ${seg.fromSec}s >= film duration ${durNum.toFixed(3)}s`);
      }
    }
    const inputs = ['-i', narWav, '-i', foleyWav];
    const chains = [];
    for (const [idx, seg] of musicSpec.segments.entries()) {
      inputs.push('-stream_loop', '-1', '-i', segExecPaths[idx]);
      const segEnd = Math.min(durNum, seg.toSec ?? durNum);
      const startSample = Math.round(seg.sourceStartSec * 48000);
      const fromSample = Math.round(seg.fromSec * 48000);
      const endSample = Math.round(segEnd * 48000);
      const segSamples = endSample - fromSample;
      if (segSamples < 1) {
        throw new Error(`Music segment #${idx} [${seg.fromSec}, ${segEnd}] is shorter than 1 sample at 48 kHz`);
      }
      const segDur = segSamples / 48000;
      let fi = Math.min(seg.fadeInSec, segDur);
      let fo = Math.min(seg.fadeOutSec, segDur);
      if (fi + fo > segDur && fi + fo > 0) {
        const scale = segDur / (fi + fo);
        fi *= scale;
        fo *= scale;
      }
      const gain = seg.gainDb ?? (hasNarration ? -19 : 0);
      const delayMs = Math.round((fromSample * 1000) / 48000);
      const parts = [
        `[${idx + 2}:a]aresample=48000`,
        `aformat=channel_layouts=stereo`,
        `atrim=start_sample=${startSample}:end_sample=${startSample + segSamples}`,
        `asetpts=PTS-STARTPTS`,
        `volume=${gain}dB`,
      ];
      if (fi > 0.005) parts.push(`afade=t=in:st=0:d=${fi.toFixed(4)}`);
      if (fo > 0.005) parts.push(`afade=t=out:st=${Math.max(0, segDur - fo).toFixed(4)}:d=${fo.toFixed(4)}`);
      if (delayMs > 0) parts.push(`adelay=${delayMs}:all=1`);
      chains.push(`${parts.join(',')}[seg${idx}]`);
    }
    const segRefs = musicSpec.segments.map((_, idx) => `[seg${idx}]`).join('');
    if (musicSpec.segments.length === 1) {
      chains.push(`${segRefs}apad,atrim=0:${dur},asetpts=PTS-STARTPTS[bgm_base]`);
    } else {
      chains.push(`${segRefs}amix=inputs=${musicSpec.segments.length}:duration=longest:normalize=0,apad,atrim=0:${dur},asetpts=PTS-STARTPTS[bgm_base]`);
    }
    if (!hasNarration) {
      chains.push(`[1:a]aresample=48000,volume=0.85[fol]`);
      chains.push(`[fol][bgm_base]amix=inputs=2:duration=first:normalize=0[out]`);
    } else if (!duckByNarration) {
      chains.push(`[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1[nar]`);
      chains.push(`[1:a]aresample=48000,volume=0.85[fol]`);
      chains.push(`[nar][fol][bgm_base]amix=inputs=3:duration=first:normalize=0[out]`);
    } else {
      chains.push(`[0:a]aresample=48000,pan=stereo|c0=c0|c1=c1,asplit=2[nar][nar_sc]`);
      chains.push(`[1:a]aresample=48000,volume=0.85[fol]`);
      chains.push(`[bgm_base][nar_sc]sidechaincompress=threshold=0.015:ratio=3:attack=50:release=1400[bgm_duck]`);
      chains.push(`[nar][fol][bgm_duck]amix=inputs=3:duration=first:normalize=0[out]`);
    }
    execFileSync(
      'ffmpeg',
      ['-y', ...inputs, '-filter_complex', chains.join(';'), '-map', '[out]', '-t', dur, '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', rawMixWav],
      {stdio: 'pipe'}
    );
  } else {
    const fadeOutStart = Math.max(0.5, durNum - 2.5).toFixed(3);
    const filter = !hasNarration
      ? [
          `[1:a]aresample=48000,volume=0.85[fol]`,
          `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`,
          `[fol][bgm_base]amix=inputs=2:duration=first:normalize=0[out]`,
        ].join(';')
      : [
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
    bgmSha256,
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
