import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT, TEMPLATE_DIR} from '../scripts/lib/catalog.mjs';
import {resolveMusicTrack} from '../scripts/lib/music.mjs';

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
  const pyBin = path.join(TEMPLATE_DIR, '.venv/bin/python');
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
