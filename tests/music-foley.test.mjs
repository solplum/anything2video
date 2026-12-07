import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR, VENV_PYTHON} from '../scripts/lib/catalog.mjs';
import {parseMusicSegments, resolveMusicTrack, runMusic, runMusicStage, twoPassLoudnorm} from '../scripts/lib/music.mjs';
import {withRunLock} from '../scripts/lib/run-state.mjs';
import {preflightMusicArg} from '../scripts/lib/init.mjs';
import {audioLevels} from '../scripts/lib/check.mjs';
import {ffmpegLog} from '../scripts/lib/ffmpeg.mjs';
import {extractFoleyTypesFromPy} from '../scripts/lib/lint.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

test('auto BGM mood table uses only 5 verified Mixkit tracks and excludes wx-*', () => {
  const files = Object.values(MOOD_TO_BGM);
  assert.equal(new Set(files).size, 5);
  for (const [mood, file] of Object.entries(MOOD_TO_BGM)) {
    assert.ok(!file.startsWith('wx-'), `${mood} must not use wx-* track: ${file}`);
    assert.ok(fs.existsSync(path.join(BGM_DIR, file)), `missing ${file}`);
    const resolved = resolveMusicTrack({mode: 'auto', path: null}, {mood});
    assert.equal(resolved.mode, 'auto');
    assert.equal(path.basename(resolved.path), file);
  }
});

test('resolveMusicTrack supports none, custom file, and fails fast on missing file', () => {
  assert.deepEqual(resolveMusicTrack({mode: 'none', path: null}, {}), {mode: 'none', path: null, key: 'none'});
  const custom = resolveMusicTrack({mode: 'file', path: path.join(BGM_DIR, 'vertigo-597.mp3')}, {});
  assert.equal(custom.mode, 'file');
  assert.throws(() => resolveMusicTrack({mode: 'file', path: '/non/existent/track.mp3'}, {}), /Music file not found/);
});

test('foley.py synthesizes deterministic byte-identical WAV and fails fast on unknown event', () => {
  const pyBin = VENV_PYTHON;
  const foleyPy = path.join(REPO_ROOT, 'scripts/foley.py');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'a2v-foley-test-'));
  try {
    const evPath = path.join(tmpDir, 'events.json');
    fs.writeFileSync(
      evPath,
      JSON.stringify([
        {frame: 5, type: 'chalk_stroke', gain: 0.7, duration: 0.15},
        {frame: 20, type: 'chalk_wipe', gain: 0.8, duration: 0.4},
        {frame: 30, type: 'sand_sift', gain: 0.6, duration: 0.35},
        {frame: 42, type: 'sand_blow', gain: 0.7, duration: 0.45},
        {frame: 54, type: 'scroll_unroll', gain: 0.7, duration: 0.5},
        {frame: 66, type: 'ink_bloom', gain: 0.65, duration: 0.4},
        {frame: 75, type: 'stamp', gain: 0.85, duration: 0.16},
        {frame: 82, type: 'degauss', gain: 0.75, duration: 0.4},
        {frame: 88, type: 'tape_pull', gain: 0.65, duration: 0.25},
        {frame: 95, type: 'data_pulse', gain: 0.7, duration: 0.15},
        {frame: 105, type: 'slam', gain: 0.9},
      ])
    );
    const wavA = path.join(tmpDir, 'a.wav');
    const wavB = path.join(tmpDir, 'b.wav');
    const metaA = path.join(tmpDir, 'a.json');
    const metaB = path.join(tmpDir, 'b.json');

    execFileSync(pyBin, [foleyPy, '--events', evPath, '--duration', '4.5', '--style', 'chalkboard', '--out', wavA, '--meta', metaA]);
    execFileSync(pyBin, [foleyPy, '--events', evPath, '--duration', '4.5', '--style', 'chalkboard', '--out', wavB, '--meta', metaB]);

    const mA = JSON.parse(fs.readFileSync(metaA, 'utf8'));
    const mB = JSON.parse(fs.readFileSync(metaB, 'utf8'));
    assert.equal(mA.renderedEvents, 11);
    assert.equal(mA.sha256, mB.sha256);

    const badEvPath = path.join(tmpDir, 'bad.json');
    fs.writeFileSync(badEvPath, JSON.stringify([{frame: 10, type: 'totally_unknown_foley_xyz'}]));
    assert.throws(
      () => execFileSync(pyBin, [foleyPy, '--events', badEvPath, '--duration', '2', '--style', 'chalkboard', '--out', path.join(tmpDir, 'bad.wav')], {stdio: 'pipe'}),
      /Command failed/
    );
  } finally {
    fs.rmSync(tmpDir, {recursive: true, force: true});
  }
});

test('both mix branches preserve over-range float samples before normalization in quoted paths', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), process.platform === 'win32' ? "海报 'A' $5 " : '海报 "A" $5 '));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const write = (name, data) => fs.writeFileSync(path.join(dir, name), JSON.stringify(data));
  write('script.json', {mood: 'tech'});
  write('timeline.json', {fps: 30, totalFrames: 119});
  const wav = path.join(dir, 'audio_narration.wav');
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-f',
    'lavfi',
    '-i',
    'aevalsrc=(0.14+1.1*lt(t\\,0.003))*sin(2*PI*440*t):s=48000:d=4',
    '-ac',
    '2',
    '-af',
    'volume=1.5',
    '-c:a',
    'pcm_f32le',
    wav,
  ]);
  for (const mode of ['none', 'auto']) {
    write('film.json', {slug: 'test', style: 'cel-cartoon', music: {mode}});
    const mix = mode === 'none'
      ? runMusicStage({film: {style: 'cel-cartoon', music: {mode}}, runDir: dir})
      : runMusic(['--film', dir]);
    assert.ok(fs.existsSync(mix.wavPath));
    assert.equal(fs.statSync(path.join(dir, 'audio_foley.wav')).size, 44 + 119 * 1600 * 4);
    const raw = path.join(dir, 'audio_raw_mix.wav');
    const {streams} = JSON.parse(
      execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name', '-of', 'json', raw], {
        encoding: 'utf8',
      })
    );
    assert.equal(streams[0].codec_name, 'pcm_f32le');
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', raw, '-t', '0.1', '-f', 'f32le', '-']);
    assert.ok(new Float32Array(pcm.buffer, pcm.byteOffset, pcm.length / 4).some((v) => v > 1));
    const meta = JSON.parse(fs.readFileSync(path.join(dir, 'mix.meta.json')));
    assert.ok(Number.isFinite(meta.lufs) && meta.truePeak <= -2.0);
  }
  const absent = path.join(dir, 'absent.json');
  assert.throws(() => runMusic(['--film', dir, '--events', absent]), /Missing events/);
  assert.equal(fs.existsSync(absent), false);
  fs.writeFileSync(wav, 'truncated');
  assert.throws(() => twoPassLoudnorm(wav, path.join(dir, 'out.wav')), /ffmpeg.*exit[\s\S]*Invalid data/);
});

test('both loudnorm passes require finite output and clean process termination', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loudnorm-failure-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const isWin = process.platform === 'win32';
  const executable = path.join(dir, isWin ? 'ffmpeg.cmd' : 'ffmpeg');
  const scriptFile = path.join(dir, 'ffmpeg-mock.cjs');
  const values = Object.fromEntries(
    [
      'input_i',
      'input_tp',
      'input_lra',
      'input_thresh',
      'target_offset',
      'output_i',
      'output_tp',
      'output_lra',
      'output_thresh',
    ].map((k) => [k, '-2'])
  );
  const pathKey = Object.keys(process.env).find((k) => k.toLowerCase() === 'path') || 'PATH';
  const originalPath = process.env[pathKey];
  t.after(() => {
    process.env[pathKey] = originalPath;
  });
  process.env[pathKey] = dir;
  for (const [code, expected] of [
    ["m.input_i = 'NaN'", /pass 1/],
    ["if (process.argv.some(a=>a.includes('linear=true'))) m.output_i='-inf'", /pass 2/],
    ['process.exitCode=9', /exit 9/],
    ["process.kill(process.pid,'SIGTERM')", isWin ? /exit 1|SIGTERM/ : /SIGTERM/],
  ]) {
    if (isWin) {
      fs.writeFileSync(scriptFile, `const m=${JSON.stringify(values)};\n${code};\nconsole.error(JSON.stringify(m));\n`);
      fs.writeFileSync(executable, `@echo off\r\n"${process.execPath}" "${scriptFile}" %*\r\n`);
    } else {
      fs.writeFileSync(
        executable,
        `#!${process.execPath}\nconst m=${JSON.stringify(values)};\n${code};\nconsole.error(JSON.stringify(m));\n`,
        {mode: 0o755}
      );
    }
    assert.throws(() => twoPassLoudnorm('in', 'out'), expected);
  }
  fs.unlinkSync(executable);
  assert.throws(() => twoPassLoudnorm('in', 'out'), /ENOENT/);
});

test('Foley places the first sample on the authored frame and trims the final event at sample N×1600', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'foley-clock-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const py = VENV_PYTHON;
  const script = path.join(REPO_ROOT, 'scripts/foley.py');
  const events = path.join(dir, 'events.json'),
    out = path.join(dir, 'stem.wav');
  const args = [script, '--events', events, '--out', out, '--style', 'cel-cartoon', '--frames', '28', '--fps', '30'];
  for (const frame of [0, -1, 29, 1.5, '2', false, null]) {
    fs.writeFileSync(events, JSON.stringify([{frame, type: 'click'}]));
    assert.throws(() => execFileSync(py, args, {stdio: 'pipe'}), /Invalid frame/);
    assert.equal(fs.existsSync(out), false);
  }
  fs.writeFileSync(events, JSON.stringify([{frame: 28, type: 'click', gain: 0, duration: 1}]));
  const meta = path.join(dir, 'meta.json');
  execFileSync(py, [...args, '--meta', meta]);
  assert.equal(fs.statSync(out).size, 44 + 28 * 1600 * 4);
  assert.equal(JSON.parse(fs.readFileSync(meta)).renderedEvents, 1);
  execFileSync(py, [
    '-c',
    `
import sys, wave, numpy as np
from pathlib import Path
sys.path.insert(0,sys.argv[1])
import foley
foley._synth_event = lambda event,style,rng: np.ones(48000) if event['frame'] == 28 else np.ones(1)
out = Path(sys.argv[2])
foley.synthesize_foley([{'frame':1},{'frame':27},{'frame':28}], None, 'cel-cartoon', out, total_frames=28, fps=30)
with wave.open(str(out)) as wav:
    assert wav.getnframes() == 44800
    signal = np.frombuffer(wav.readframes(wav.getnframes()), dtype='<i2').reshape(-1,2)[:,0]
assert np.flatnonzero(signal).tolist() == [0,41600] + list(range(43200,44800))
`,
    path.dirname(script),
    out,
  ]);
});

test('public Foley CLI renders three repeatable distinct stereo stems at the requested pan', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'foley-timbres-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const events = path.join(dir, 'events.json');
  const out = path.join(dir, 'out.wav');
  const stems = new Set();
  for (const type of ['crt_hum', 'pop', 'swipe']) {
    fs.writeFileSync(events, JSON.stringify([{type, frame: 1, duration: 0.4, pitch: 1, pan: 1}]));
    const render = () => {
      execFileSync(VENV_PYTHON, [path.join(REPO_ROOT, 'scripts/foley.py'),
        '--frames', '12', '--seed', '470', '--style', 'cel-cartoon', '--events', events, '--out', out]);
      return fs.readFileSync(out).subarray(44);
    };
    const pcm = render();
    assert.deepEqual(render(), pcm);
    assert.equal(pcm.length, 19200 * 4);
    for (let i = 0; i < pcm.length; i += 4) assert.equal(pcm.readInt16LE(i), 0);
    assert.ok(pcm.some(Boolean));
    stems.add(pcm.toString('base64'));
  }
  assert.equal(stems.size, 3);
});

test('multi-segment BGM mode mixes timed segments with drop gap and silent tts at -16 LUFS', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'music-segments-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const trackA = path.join(dir, 'track_a.wav');
  const trackB = path.join(dir, 'track_b.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000:duration=8', '-ac', '2', trackA]);
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=330:sample_rate=48000:duration=8', '-ac', '2', trackB]);

  const manifestPath = path.join(dir, 'bgm_segments.json');
  fs.writeFileSync(manifestPath, JSON.stringify({
    segments: [
      {path: 'track_a.wav', sourceStartSec: 1.0, fromSec: 0, toSec: 2.0, fadeInSec: 0.1, fadeOutSec: 0.1},
      {path: 'track_b.wav', sourceStartSec: 2.0, fromSec: 3.5, toSec: 5.5, fadeInSec: 0.1, fadeOutSec: 0.1},
      {path: 'track_a.wav', sourceStartSec: 4.0, fromSec: 5.5, toSec: 7.0, fadeInSec: 0.1, fadeOutSec: 0.2},
    ],
  }));

  const preflight = preflightMusicArg(manifestPath);
  assert.equal(preflight.mode, 'segments');
  const resolved = resolveMusicTrack(preflight, {});
  assert.equal(resolved.mode, 'segments');
  assert.equal(resolved.segments.length, 3);

  fs.writeFileSync(path.join(dir, 'script.json'), JSON.stringify({mood: 'epic'}));
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({fps: 30, totalFrames: 210}));
  fs.writeFileSync(path.join(dir, 'events.json'), JSON.stringify([{frame: 10, type: 'gong_hit', gain: 0.8, duration: 0.3}]));
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({slug: 'seg-test', style: 'archival-parallax', tts: 'none', music: preflight}));
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '7', '-c:a', 'pcm_s16le', path.join(dir, 'audio_narration.wav')]);

  const mix = runMusic(['--film', dir]);
  assert.ok(fs.existsSync(mix.wavPath));
  assert.ok(mix.mixMeta.bgmSha256);
  assert.ok(audioLevels(mix.mixMeta.lufs, 10 ** (mix.mixMeta.truePeak / 20)).passed);

  // Verify the drop window (2.3s..3.2s) is silent while active segments (0.4s..1.4s and 4.0s..5.0s) carry audio
  const dropProbe = ffmpegLog(['-ss', '2.3', '-t', '0.9', '-i', mix.wavPath, '-af', 'volumedetect', '-f', 'null', '-']);
  const activeProbe1 = ffmpegLog(['-ss', '0.4', '-t', '1.0', '-i', mix.wavPath, '-af', 'volumedetect', '-f', 'null', '-']);
  const activeProbe2 = ffmpegLog(['-ss', '4.0', '-t', '1.0', '-i', mix.wavPath, '-af', 'volumedetect', '-f', 'null', '-']);
  const meanDb = (log) => {
    const m = log.match(/mean_volume:\s*(-inf|[-\d.]+)\s*dB/);
    assert.ok(m, `Missing mean_volume in: ${log}`);
    return m[1] === '-inf' ? -Infinity : Number(m[1]);
  };
  assert.ok(meanDb(activeProbe1) > -25);
  assert.ok(meanDb(activeProbe2) > -25);
  assert.ok(meanDb(dropProbe) < -50);

  // MIX-1: duckByNarration=false with audible narration keeps BOTH narration and BGM
  const unduckedManifest = path.join(dir, 'unducked.json');
  fs.writeFileSync(unduckedManifest, JSON.stringify({
    duckByNarration: false,
    segments: [{path: 'track_a.wav', sourceStartSec: 0, fromSec: 0, toSec: 4, fadeInSec: 3, fadeOutSec: 0}],
  }));
  fs.writeFileSync(path.join(dir, 'timeline.json'), JSON.stringify({fps: 30, totalFrames: 120}));
  fs.writeFileSync(path.join(dir, 'events.json'), '[]');
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({slug: 'seg-unduck', style: 'archival-parallax', tts: 'edge', music: {mode: 'segments', path: unduckedManifest}}));
  execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=1000:sample_rate=48000:duration=4', '-ac', '2', '-y', path.join(dir, 'audio_narration.wav')]);
  const unduckedMix = runMusic(['--film', dir]);
  assert.ok(audioLevels(unduckedMix.mixMeta.lufs, 10 ** (unduckedMix.mixMeta.truePeak / 20)).passed);

  // R15: verify BOTH 220Hz BGM and 1000Hz narration survive in the overlapping unducked mix
  const pcm = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-ss', '2.5', '-t', '1.0', '-i', unduckedMix.wavPath, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'],
    {maxBuffer: 1024 * 1024}
  );
  const toneMag = (freq) => {
    const n = pcm.length / 2;
    let re = 0;
    let im = 0;
    for (let i = 0; i < n; i++) {
      const s = pcm.readInt16LE(i * 2) / 32768;
      const phi = (2 * Math.PI * freq * i) / 8000;
      re += s * Math.cos(phi);
      im -= s * Math.sin(phi);
    }
    return Math.hypot(re, im) / n;
  };
  const mag220 = toneMag(220);
  const mag1000 = toneMag(1000);
  const mag500 = toneMag(500);
  assert.ok(mag220 > 0.004 && mag220 > mag500 * 100, `Expected 220Hz BGM stem in mix (220=${mag220}, 500=${mag500})`);
  assert.ok(mag1000 > 0.01 && mag1000 > mag500 * 100, `Expected 1000Hz narration stem in mix (1000=${mag1000}, 500=${mag500})`);

  // R3: standalone mix and render/archive mix produce identical bgmSha256 for identical segment inputs
  const stageDir = path.join(dir, '.render-stage');
  fs.mkdirSync(stageDir, {recursive: true});
  for (const name of ['script.json', 'timeline.json', 'events.json', 'audio_narration.wav']) {
    fs.copyFileSync(path.join(dir, name), path.join(stageDir, name));
  }
  const archivedMix = withRunLock(dir, 'render', ({owner}) =>
    runMusicStage({
      owner,
      runDir: dir,
      film: {slug: 'seg-unduck', style: 'archival-parallax', tts: 'edge', music: {mode: 'segments', path: unduckedManifest}},
      workDir: stageDir,
      inputDir: stageDir,
    })
  );
  assert.equal(archivedMix.mixMeta.bgmSha256, unduckedMix.mixMeta.bgmSha256);

  // R12: unreadable voice.meta.json fails fast instead of silently omitting narration
  fs.writeFileSync(path.join(dir, 'voice.meta.json'), '{corrupted json');
  assert.throws(() => runMusic(['--film', dir]), /Unreadable voice metadata/);
  fs.rmSync(path.join(dir, 'voice.meta.json'));

  // SEG-4 / SEG-1 / SEG-2 fail-fast checks
  const badManifest = path.join(dir, 'bad_segments.json');
  fs.writeFileSync(badManifest, JSON.stringify({segments: [{path: 'missing.wav', fromSec: 0, toSec: 2}]}));
  assert.throws(() => parseMusicSegments(badManifest), /file not found/);
  fs.writeFileSync(badManifest, JSON.stringify({segments: [{path: 'track_a.wav', fromSec: 3, toSec: 2}]}));
  assert.throws(() => parseMusicSegments(badManifest), /toSec must be > fromSec/);
  fs.writeFileSync(badManifest, JSON.stringify({segments: [{path: 'track_a.wav', fromSec: 0, fadeInSec: null}]}));
  assert.throws(() => parseMusicSegments(badManifest), /fadeInSec/);
  fs.writeFileSync(badManifest, JSON.stringify({segments: [{path: 'track_a.wav', fromSec: 0.3, toSec: 0.30000000000000004}]}));
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({slug: 'seg-bad', style: 'archival-parallax', tts: 'none', music: {mode: 'segments', path: badManifest}}));
  assert.throws(() => runMusic(['--film', dir]), /shorter than 1 sample/);
});

test('core/foleyTypes.ts matches every event type supported by scripts/foley.py', () => {
  const {VALID_FOLEY_TYPES} = loadTemplate('core/foleyTypes.ts');
  const fromPy = extractFoleyTypesFromPy();
  assert.deepEqual([...VALID_FOLEY_TYPES].sort(), fromPy);
});
