import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {loadAssetsManifest} from './assets.mjs';
import {validateEvents} from './check.mjs';
import {filmContractFromConfig} from './contract.mjs';
import {ffmpegLog} from './ffmpeg.mjs';
import {generationDir, renderDigests} from './provenance.mjs';
import {withReplay} from './studio/replay.mjs';
import {loadTemplateModule, resolveFilmInputs} from './remotion-host.mjs';
import {muxScore, videoPacketFramehash} from './render.mjs';
import {assertOwner, withRunLock, withRunStage} from './run-state.mjs';
import {checkedPath, component, copyDirRecursive, disjoint, fileDigest, readJson, treeDigest, writeJson} from './files.mjs';
import {BGM_DIR, MOOD_TO_BGM, getStyleMeta, REPO_ROOT, TEMPLATE_DIR, VENV_PYTHON, sha256} from './catalog.mjs';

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

export function resolveBeatScoreEntries(script, timeline, bgmDir = BGM_DIR, runDir = REPO_ROOT) {
  const tlBeats = Array.isArray(timeline?.beats) ? timeline.beats : [];
  const scBeats = Array.isArray(script?.beats) ? script.beats : [];
  if (!tlBeats.length || tlBeats.length !== scBeats.length) {
    throw new Error('beat-segments requires matching script.beats and timeline.beats');
  }
  const fps = timeline.fps || 30;
  let fallbackTrack = `bgm:${script?.mood || 'knowledge'}`;
  return scBeats.map((scBeat, idx) => {
    const tlBeat = tlBeats[idx];
    const cue = scBeat.score ?? {track: fallbackTrack};
    fallbackTrack = cue.track;
    const rawTrack = String(cue.track).trim();
    const fromSec = (tlBeat.from - 1) / fps;
    const toSec = tlBeat.to / fps;
    const crossfadeSec = cue.crossfadeSec ?? 0.6;
    const sourceStartSec = cue.sourceStartSec ?? 0;
    const gainDb = cue.gainDb;
    if (rawTrack.startsWith('synth:')) {
      const era = rawTrack.slice(6).trim();
      if (!era) throw new Error(`Beat ${scBeat.id}: synth: track requires an era preset`);
      return {
        beatId: scBeat.id,
        kind: 'synth',
        track: rawTrack,
        era,
        fromSec,
        toSec,
        crossfadeSec,
        sourceStartSec,
        ...(gainDb !== undefined && {gainDb}),
      };
    }
    let resolvedPath;
    if (rawTrack.startsWith('bgm:')) {
      const ref = rawTrack.slice(4).trim();
      const mapped = Object.hasOwn(MOOD_TO_BGM, ref) ? MOOD_TO_BGM[ref] : ref;
      if (mapped.startsWith('wx-')) throw new Error(`Unlicensed wx-* track blocked: ${mapped}`);
      resolvedPath = path.join(bgmDir, mapped);
    } else {
      const fromRun = path.resolve(runDir, rawTrack);
      resolvedPath = fs.existsSync(fromRun) ? fromRun : path.resolve(REPO_ROOT, rawTrack);
    }
    if (!fs.existsSync(resolvedPath)) {
      throw new Error(`Beat ${scBeat.id} music track not found: ${resolvedPath}`);
    }
    return {
      beatId: scBeat.id,
      kind: 'file',
      track: rawTrack,
      path: resolvedPath,
      fromSec,
      toSec,
      crossfadeSec,
      sourceStartSec,
      ...(gainDb !== undefined && {gainDb}),
    };
  });
}

export function resolveMusicTrack(musicSpec, script, bgmDir = BGM_DIR, timeline = null, runDir = REPO_ROOT) {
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
  if (musicSpec.mode === 'beat-segments') {
    if (!timeline) return {mode: 'beat-segments', path: null, segments: [], key: 'beat-segments'};
    const segments = resolveBeatScoreEntries(script, timeline, bgmDir, runDir);
    return {
      mode: 'beat-segments',
      path: null,
      segments,
      key: `beat-segments-${sha256(JSON.stringify(segments)).slice(0, 8)}`,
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
  const pyBin = VENV_PYTHON;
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

  const musicSpec = resolveMusicTrack(film.music, script, BGM_DIR, timeline, runDir);
  let effectiveTts = film.tts;
  let narrationFilter = 'aresample=48000,pan=stereo|c0=c0|c1=c1';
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
      if (vm.settings.timelineSha) {
        const samples = timeline.totalFrames * (48000 / timeline.fps);
        narrationFilter = `aresample=48000,aformat=channel_layouts=stereo,apad=whole_len=${samples},atrim=end_sample=${samples}`;
      }
    }
  }
  const hasNarration = effectiveTts !== 'none';
  const duckByNarration = hasNarration && musicSpec.duckByNarration !== false;
  let bgm = musicSpec.path;
  let bgmSha256 = null;
  let segExecPaths = null;
  let scoreSegmentsMeta = null;
  if (musicSpec.mode === 'beat-segments') {
    const archive = workDir === inputDir ? path.join(workDir, 'source', 'mix-input') : null;
    if (archive) fs.mkdirSync(archive, {recursive: true});
    const allSynth = musicSpec.segments.every((s) => s.kind === 'synth');
    const scoreSynthPy = path.join(REPO_ROOT, 'scripts/score_synth.py');
    if (allSynth) {
      const specData = {
        segments: musicSpec.segments.map((s) => ({
          beatId: s.beatId,
          track: s.track,
          fromSec: s.fromSec,
          toSec: s.toSec,
          crossfadeSec: s.crossfadeSec,
          gainDb: s.gainDb ?? (hasNarration ? -19 : 0),
        })),
      };
      const specPath = path.join(workDir, 'score_spec.json');
      const synthWav = path.join(workDir, 'score_bgm.wav');
      const synthMetaPath = path.join(workDir, 'score.meta.json');
      fs.writeFileSync(specPath, JSON.stringify(specData, null, 2) + '\n');
      if (archive) {
        fs.copyFileSync(specPath, path.join(archive, 'score_spec.json'));
      }
      execFileSync(
        pyBin,
        [
          scoreSynthPy,
          '--spec',
          specPath,
          '--frames',
          String(timeline.totalFrames),
          '--fps',
          String(timeline.fps),
          '--out',
          synthWav,
          '--meta',
          synthMetaPath,
        ],
        {stdio: 'inherit'}
      );
      const synthMeta = JSON.parse(fs.readFileSync(synthMetaPath, 'utf8'));
      scoreSegmentsMeta = synthMeta.segments;
      bgm = synthWav;
      bgmSha256 = sha256(JSON.stringify([specData, fileDigest(scoreSynthPy), synthMeta.sha256]));
    } else {
      const resolvedSegs = musicSpec.segments.map((seg, idx) => {
        if (seg.kind === 'synth') {
          const singleSpec = path.join(workDir, `score_seg_${idx}.json`);
          const segWav = path.join(workDir, `score_seg_${idx}.wav`);
          fs.writeFileSync(
            singleSpec,
            JSON.stringify({
              segments: [{beatId: seg.beatId, track: seg.track, fromSec: 0, toSec: durNum, crossfadeSec: 0, gainDb: 0}],
            })
          );
          execFileSync(
            pyBin,
            [scoreSynthPy, '--spec', singleSpec, '--frames', String(timeline.totalFrames), '--fps', String(timeline.fps), '--out', segWav],
            {stdio: 'pipe'}
          );
          return {...seg, execPath: segWav, digest: fileDigest(segWav)};
        }
        let execPath = seg.path;
        if (archive) {
          execPath = path.join(archive, `${idx}-${path.basename(seg.path)}`);
          fs.copyFileSync(seg.path, execPath, fs.constants.COPYFILE_FICLONE);
        }
        return {...seg, execPath, digest: fileDigest(execPath)};
      });
      const scBeats = Array.isArray(script?.beats) ? script.beats : [];
      const coalesced = [];
      for (let idx = 0; idx < resolvedSegs.length; idx++) {
        const seg = resolvedSegs[idx];
        const prev = coalesced.at(-1);
        const explicitStart = scBeats[idx]?.score?.sourceStartSec !== undefined;
        if (
          prev &&
          prev.kind === 'file' &&
          seg.kind === 'file' &&
          !explicitStart &&
          prev.path === seg.path &&
          (prev.gainDb ?? null) === (seg.gainDb ?? null) &&
          Math.abs(prev.toSec - seg.fromSec) <= 1e-6
        ) {
          prev.toSec = seg.toSec;
          prev.fadeOutCrossfadeSec = seg.crossfadeSec;
          prev.beatId = `${prev.beatId}..${seg.beatId}`;
          continue;
        }
        coalesced.push({...seg, fadeInCrossfadeSec: seg.crossfadeSec, fadeOutCrossfadeSec: seg.crossfadeSec});
      }
      const overlaps = coalesced.map((seg, idx) => {
        const inCrossfade = seg.fadeInCrossfadeSec ?? seg.crossfadeSec;
        const outCrossfade = seg.fadeOutCrossfadeSec ?? seg.crossfadeSec;
        const start = idx > 0 ? Math.max(0, seg.fromSec - inCrossfade * 0.5) : seg.fromSec;
        const end = idx + 1 < coalesced.length ? Math.min(durNum, seg.toSec + outCrossfade * 0.5) : seg.toSec;
        return {
          ...seg,
          mixFromSec: start,
          mixToSec: end,
          fadeInSec: idx > 0 ? Math.min(inCrossfade, end - start) : 0.25,
          fadeOutSec: idx + 1 < coalesced.length ? Math.min(outCrossfade, end - start) : 1.0,
        };
      });
      segExecPaths = overlaps.map((s) => s.execPath);
      musicSpec.segments = overlaps.map((s) => ({
        path: s.execPath,
        fromSec: s.mixFromSec,
        toSec: s.mixToSec,
        sourceStartSec: s.sourceStartSec,
        fadeInSec: s.fadeInSec,
        fadeOutSec: s.fadeOutSec,
        ...(s.gainDb !== undefined && {gainDb: s.gainDb}),
      }));
      scoreSegmentsMeta = overlaps.map((s) => ({
        beatId: s.beatId,
        track: s.track,
        fromSec: Number(s.fromSec.toFixed(3)),
        toSec: Number(s.toSec.toFixed(3)),
      }));
      bgmSha256 = sha256(
        JSON.stringify(
          overlaps.map((s) => ({
            beatId: s.beatId,
            track: s.track,
            digest: s.digest,
            fromSec: s.fromSec,
            toSec: s.toSec,
            crossfadeSec: s.crossfadeSec,
            sourceStartSec: s.sourceStartSec,
            gainDb: s.gainDb ?? null,
          }))
        )
      );
    }
  } else if (musicSpec.mode === 'segments') {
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
      `[0:a]${narrationFilter}[nar]`,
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
  } else if (musicSpec.mode === 'segments' || (musicSpec.mode === 'beat-segments' && segExecPaths)) {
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
      chains.push(`[0:a]${narrationFilter}[nar]`);
      chains.push(`[1:a]aresample=48000,volume=0.85[fol]`);
      chains.push(`[nar][fol][bgm_base]amix=inputs=3:duration=first:normalize=0[out]`);
    } else {
      chains.push(`[0:a]${narrationFilter},asplit=2[nar][nar_sc]`);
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
    const usePreFaded = musicSpec.mode === 'beat-segments' && !segExecPaths;
    const bgmIn = usePreFaded
      ? `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS[bgm_base]`
      : `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`;
    const bgmInDucked = usePreFaded
      ? `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS[bgm_base]`
      : `[2:a]aresample=48000,atrim=0:${dur},asetpts=PTS-STARTPTS,volume=-19dB,afade=t=in:st=0:d=1.5,afade=t=out:st=${fadeOutStart}:d=2.5[bgm_base]`;
    const filter = !hasNarration
      ? [
          `[1:a]aresample=48000,volume=0.85[fol]`,
          bgmIn,
          `[fol][bgm_base]amix=inputs=2:duration=first:normalize=0[out]`,
        ].join(';')
      : [
          `[0:a]${narrationFilter}[nar_raw]`,
          `[nar_raw]asplit=2[nar][nar_sc]`,
          `[1:a]aresample=48000,volume=0.85[fol]`,
          bgmInDucked,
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
    ...(scoreSegmentsMeta && {scoreSegments: scoreSegmentsMeta}),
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
  let remux = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--film') filmArg = argv[++i];
    else if (k === '--remux') remux = true;
    else if (k === '--events') {
      eventsArg = argv[++i];
      if (!eventsArg || eventsArg.startsWith('--')) throw new Error('--events requires a path');
    } else throw new Error(`Unknown flag for music: ${k}`);
  }
  const eventsPath = eventsArg && path.resolve(eventsArg);
  return withRunStage(filmArg, 'music', (ctx) =>
    remux ? remuxMix({...ctx, eventsPath}) : publishMix({...ctx, eventsPath})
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

function stripTimelineAudioMeta({fps, totalFrames, beats, sentences}) {
  return {fps, totalFrames, beats, sentences};
}

function stripAudioScriptFields(script) {
  return {
    ...script,
    mood: undefined,
    beats: Array.isArray(script?.beats) ? script.beats.map(({score: _score, ...rest}) => rest) : script?.beats,
  };
}

function remuxMix({film, runDir, owner, eventsPath, setPhase}) {
  assertOwner(owner, runDir);
  const styleMeta = getStyleMeta(component(film.style, 'style'));
  component(film.slug, 'slug');
  const metaFile = path.join(runDir, 'render.meta.json');
  if (!fs.existsSync(metaFile)) {
    throw new Error('--remux requires a previous render generation; run a2v render first');
  }
  const prevMeta = readJson(metaFile);
  if (!prevMeta.generation || !prevMeta.digests?.files || !prevMeta.renderProps) {
    throw new Error('--remux requires a previous render generation; run a2v render first');
  }
  const prevArchive = generationDir(runDir, prevMeta.generation);
  if (!isDeepStrictEqual(readJson(path.join(prevArchive, 'render.meta.json')), prevMeta)) {
    throw new Error('Previous render metadata differs from archived generation');
  }

  const {filmDir, script, timeline} = resolveFilmInputs(film, runDir);
  const snapshot = path.join(runDir, 'film-src');
  disjoint(filmDir, snapshot);
  const base = `${film.slug}-${film.style}`;
  const mp4Name = `${base}.mp4`;
  const srtName = `${base}.srt`;
  const subtitles = [srtName];
  if (prevMeta.digests.files[`${base}.bilingual.srt`]) subtitles.push(`${base}.bilingual.srt`);
  const prevMp4 = path.join(prevArchive, mp4Name);
  for (const name of [mp4Name, 'timeline.json', ...subtitles]) {
    const file = path.join(prevArchive, name);
    if (fileDigest(file) !== prevMeta.digests.files[name]) {
      throw new Error(`Previous render artifact digest mismatch: ${file}`);
    }
  }
  if (treeDigest(filmDir) !== prevMeta.digests.filmSource) {
    throw new Error('Cannot --remux after film source changed; run a2v render');
  }
  const contract = filmContractFromConfig(film, styleMeta);
  const prevAspect = prevMeta.renderProps.aspect ?? '16:9';
  const prevSubtitleMode =
    prevMeta.renderProps.subtitleMode ?? (prevMeta.renderProps.noSubtitles ? 'none' : 'band');
  const prevNarrationMode = prevMeta.renderProps.contract?.narrationMode ?? contract.narrationMode;
  const requestedSubtitleMode = prevMeta.noSubtitles ? 'none' : contract.subtitleMode;
  if (
    (film.aspect ?? '16:9') !== prevAspect ||
    requestedSubtitleMode !== prevSubtitleMode ||
    contract.narrationMode !== prevNarrationMode
  ) {
    throw new Error('Cannot --remux after changing aspect, subtitleMode, or narrationMode; run a2v render');
  }
  const currentAssets = loadAssetsManifest(runDir).assets.map(({id, sha256: digest}) => ({id, digest}));
  const prevAssets = (prevMeta.renderProps.assetsManifest?.assets ?? []).map(({id, sha256: digest}) => ({id, digest}));
  if (!isDeepStrictEqual(currentAssets, prevAssets)) {
    throw new Error('Cannot --remux after visual assets changed; run a2v render');
  }
  const prevTimeline = readJson(path.join(prevArchive, 'timeline.json'));
  if (!isDeepStrictEqual(stripTimelineAudioMeta(timeline), stripTimelineAudioMeta(prevTimeline))) {
    throw new Error('Cannot --remux after timeline frames, beats, or subtitle cues changed; run a2v render');
  }
  if (script?.mood !== undefined && !Object.hasOwn(MOOD_TO_BGM, script.mood)) {
    throw new Error(`Invalid script mood for --remux: ${script.mood}`);
  }
  const prevScript = readJson(path.join(prevArchive, 'script.json'));
  if (!isDeepStrictEqual(stripAudioScriptFields(script), stripAudioScriptFields(prevScript))) {
    throw new Error('Cannot --remux after non-music script fields changed; run a2v render');
  }

  const evSource = eventsPath ?? path.join(runDir, 'events.json');
  if (eventsPath && !fs.existsSync(evSource)) {
    throw new Error(`Missing events input: ${evSource}`);
  }
  const evList = fs.existsSync(evSource) ? readJson(evSource) : readJson(path.join(prevArchive, 'events.json'));
  validateEvents(evList, timeline.totalFrames);
  const {VALID_FOLEY_TYPE_SET} = loadTemplateModule('core/foleyTypes.ts');
  for (const ev of evList) {
    if (!VALID_FOLEY_TYPE_SET.has(ev.type)) {
      throw new Error(`Unsupported foley type "${ev.type}" at frame ${ev.frame}`);
    }
  }

  const generation = randomUUID();
  const archive = generationDir(runDir, generation);
  const stage = fs.mkdtempSync(path.join(runDir, '.remux-'));
  try {
    setPhase('music-stage');
    copyDirRecursive(path.join(prevArchive, 'film-src'), path.join(stage, 'film-src'));
    copyDirRecursive(path.join(prevArchive, 'source'), path.join(stage, 'source'));
    fs.rmSync(path.join(stage, 'source/mix-input'), {recursive: true, force: true});
    withReplay(prevArchive, film, null, bundle => copyDirRecursive(bundle, path.join(stage, 'bundle')));
    for (const name of ['film.json', 'timeline.json', 'script.json', 'audio_narration.wav']) {
      fs.copyFileSync(checkedPath(path.join(runDir, name)), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
    }
    for (const name of ['texts.json', 'holds.json', ...subtitles]) {
      fs.copyFileSync(checkedPath(path.join(prevArchive, name)), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
    }
    const stagedEventsPath = path.join(stage, 'events.json');
    writeJson(stagedEventsPath, evList);

    setPhase('music-mix');
    const {wavPath, mixMeta} = mixAudio({
      film,
      runDir,
      owner,
      workDir: stage,
      inputDir: stage,
      eventsPath: stagedEventsPath,
    });
    fs.copyFileSync(wavPath, path.join(stage, 'bundle/public/audio.wav'), fs.constants.COPYFILE_FICLONE);

    setPhase('music-remux');
    const {streams: prevStreams} = JSON.parse(
      execFileSync(
        'ffprobe',
        [
          '-v',
          'error',
          '-select_streams',
          'v:0',
          '-show_entries',
          'stream=color_space,color_primaries,color_transfer',
          '-of',
          'json',
          prevMp4,
        ],
        {encoding: 'utf8'}
      )
    );
    const prevVideo = prevStreams?.[0] ?? {};
    const prevHasBt709 = [prevVideo.color_space, prevVideo.color_primaries, prevVideo.color_transfer].every(
      (v) => v === 'bt709'
    );
    const stageMp4 = path.join(stage, mp4Name);
    const remuxStart = performance.now();
    muxScore(
      ['-i', prevMp4],
      wavPath,
      {
        outputLocation: stageMp4,
        colorSpace: prevHasBt709 ? 'bt709' : null,
        applyBitstreamColorTags: false,
        countPacketsOnly: true,
      },
      timeline
    );
    const beforeHash = videoPacketFramehash(prevMp4);
    const afterHash = videoPacketFramehash(stageMp4);
    if (beforeHash.raw !== afterHash.raw) {
      throw new Error('Remux altered compressed video packets (framehash mismatch)');
    }
    const remuxSec = (performance.now() - remuxStart) / 1000;
    const framehashSha256 = sha256(afterHash.raw);
    const remux = {
      baseGeneration: prevMeta.generation,
      videoPackets: afterHash.packetCount,
      framehashSha256,
      remuxSec,
    };

    setPhase('music-publication');
    const meta = {
      ...prevMeta,
      generation,
      remux,
      mp4Path: path.join(runDir, mp4Name),
      srtPath: path.join(runDir, srtName),
      eventCount: evList.length,
      digests: renderDigests(stage, stage, film),
    };
    const outputs = [
      mp4Name,
      ...subtitles,
      'audio_mix.wav',
      'audio_raw_mix.wav',
      'audio_foley.wav',
      'foley.meta.json',
      'mix.meta.json',
      'events.json',
      'texts.json',
      'holds.json',
    ];
    for (const name of outputs) checkedPath(path.join(runDir, name));
    writeJson(path.join(stage, 'render.meta.json'), meta);
    fs.mkdirSync(path.dirname(archive), {recursive: true});
    fs.renameSync(stage, archive);
    fs.mkdirSync(stage);
    for (const name of outputs) {
      fs.copyFileSync(path.join(archive, name), path.join(stage, name), fs.constants.COPYFILE_FICLONE);
      fs.renameSync(path.join(stage, name), path.join(runDir, name));
    }
    copyDirRecursive(path.join(archive, 'film-src'), snapshot);
    writeJson(path.join(runDir, 'render.meta.json'), meta);
    console.log(
      `[music] remuxed ${meta.mp4Path} generation=${generation} packets=${afterHash.packetCount} framehash=${framehashSha256.slice(0, 12)} (${(remuxSec * 1000).toFixed(0)} ms)`
    );
    return {wavPath: path.join(runDir, 'audio_mix.wav'), mixMeta, mp4Path: meta.mp4Path, generation, remux};
  } finally {
    fs.rmSync(stage, {recursive: true, force: true});
  }
}
