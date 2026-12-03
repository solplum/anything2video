import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR, VENV_PYTHON} from '../scripts/lib/catalog.mjs';
import {resolveMusicTrack, runMusic, runMusicStage, twoPassLoudnorm} from '../scripts/lib/music.mjs';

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
