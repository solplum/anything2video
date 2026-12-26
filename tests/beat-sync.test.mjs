import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {BGM_DIR, MOOD_TO_BGM, REPO_ROOT} from '../scripts/lib/catalog.mjs';
import {readJson, writeJson} from '../scripts/lib/files.mjs';
import {loadTemplate} from './fixtures/load-template.mjs';

const core = loadTemplate('core/index.ts');
const beatTracks = readJson(path.join(BGM_DIR, 'beat_grid.json')).tracks;
const tapisGrid = beatTracks[MOOD_TO_BGM.upbeat];

const toAuthoredFrames = (secs, fps = 30) => new Set(secs.map((s) => Math.round(s * fps) + 1));

test('beatSync core snaps boundaries, hits, pulses, and accordion weights onto real downbeats/beats', () => {
  const downbeatFrames = toAuthoredFrames(tapisGrid.downbeats_s);
  const beatFrames = toAuthoredFrames(tapisGrid.beats_s);

  const cues = core.extractBeatFrames(tapisGrid, 1, 1140, {kind: 'downbeat'});
  assert.ok(cues.length > 10);
  for (const f of cues) assert.ok(downbeatFrames.has(f), `Expected downbeat frame ${f}`);

  const picked = core.pickBeatBoundaries(tapisGrid, 386, 570, 6, {kind: 'auto'});
  assert.equal(picked.gridLocked, true);
  assert.equal(picked.boundaries.length, 6);
  assert.equal(picked.boundaries[0], 386);
  for (let i = 1; i < picked.boundaries.length; i++) {
    assert.ok(picked.boundaries[i] > picked.boundaries[i - 1], 'Boundaries must be strictly increasing');
    assert.ok(
      downbeatFrames.has(picked.boundaries[i]) || beatFrames.has(picked.boundaries[i]),
      `Boundary ${picked.boundaries[i]} must land exactly on a real BGM beat`,
    );
  }

  const segState = core.evalBeatSegment(picked.boundaries[2], 386, 570, 6, tapisGrid);
  assert.equal(segState.index, 2);
  assert.equal(segState.segmentLocal, 0);
  assert.equal(segState.gridLocked, true);

  const hit = core.pickBeatHitFrame(tapisGrid, 246, 430, 0.56, {kind: 'auto'});
  assert.equal(hit.gridLocked, true);
  assert.ok(downbeatFrames.has(hit.frame) || beatFrames.has(hit.frame), `Hit ${hit.frame} must land on real beat`);

  const onBeat = cues[1];
  const p0 = core.evalBeatPulse(onBeat, 1, 1140, tapisGrid, {kind: 'downbeat', decayFrames: 9});
  const p2 = core.evalBeatPulse(onBeat + 2, 1, 1140, tapisGrid, {kind: 'downbeat', decayFrames: 9});
  const p15 = core.evalBeatPulse(onBeat + 12, 1, 1140, tapisGrid, {kind: 'downbeat', decayFrames: 9});
  assert.equal(p0.pulse, 1);
  assert.ok(p2.pulse > 0 && p2.pulse < 1);
  assert.equal(p15.pulse, 0);

  const presets = [
    [1.0, 2.0, 1.0],
    [1.6, 1.4, 1.0],
    [1.0, 2.4, 0.9],
    [1.1, 1.5, 1.8],
  ];
  const acc = core.evalAccordionWeights(130, 129, 314, presets, tapisGrid, {transitionFrames: 10});
  assert.equal(acc.gridLocked, true);
  assert.deepEqual(acc.weights, presets[0]);

  const fallback = core.pickBeatBoundaries(null, 386, 495, 4);
  assert.equal(fallback.gridLocked, false);
  assert.deepEqual(fallback.boundaries, [386, 414, 441, 469]);

  // Inclusive segment length equal to minGapFrames locks cleanly
  const inclusiveGrid = {bpm: 120, reliable: true, beats_s: [10 / 30], downbeats_s: [10 / 30]};
  const inclusive = core.pickBeatBoundaries(inclusiveGrid, 1, 20, 2, {minGapFrames: 10, strictGrid: true});
  assert.equal(inclusive.gridLocked, true);
  assert.deepEqual(inclusive.boundaries, [1, 11]);
});

test('beatSync validates invalid arguments cleanly', () => {
  assert.throws(() => core.extractBeatFrames(tapisGrid, 100, 50), /startFrame <= endFrame/);
  assert.throws(() => core.pickBeatBoundaries(tapisGrid, 1, 100, 0), /count >= 1/);
  assert.throws(() => core.pickBeatBoundaries(tapisGrid, 1, 40, 6, {strictGrid: true, minGapFrames: 15}), /could not lock/);
  assert.throws(() => core.pickBeatBoundaries(undefined, 1, 30, 2, {strictGrid: true}), /requires a beatGrid/);
  assert.throws(() => core.pickBeatBoundaries(tapisGrid, 1, 30, 2, {minGapFrames: 0}), /minGapFrames >= 1/);
  assert.throws(() => core.pickBeatBoundaries(null, 1, 2, 4), /inclusive frame span/);
  assert.throws(() => core.evalAccordionWeights(10, 1, 100, [[1, 2], [1]], tapisGrid), /equal-length/);
});

test('a2v voice --beat-grid populates timeline.beatGrid for silent visual-only films without altering default --tts none', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-beat-grid-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const p = (name) => path.join(dir, name);
  const script = {
    version: 3,
    topic: 'Prism Beat Sync Test',
    title: 'Prism Beat Sync Test',
    mood: 'upbeat',
    sources: [],
    beats: [
      {id: 'B01', intent: 'Open', visual: 'Iris reveal', sourceIds: [], narration: [], durationSec: 8.0, score: {track: 'bgm:upbeat'}},
      {id: 'B02', intent: 'Split', visual: 'Accordion', sourceIds: [], narration: [], durationSec: 8.0},
      {id: 'B03', intent: 'Lockup', visual: 'Finale', sourceIds: [], narration: [], durationSec: 8.0},
    ],
  };
  writeJson(p('film.json'), {
    slug: 'beat-grid-test',
    style: 'prism-sizzle',
    tts: 'none',
    lang: 'zh',
    contract: {subtitleMode: 'none', narrationMode: 'visual-only', scoreMode: 'beat-segments'},
    music: {mode: 'beat-segments', path: null},
  });
  writeJson(p('research.json'), {grounded: false, sources: []});
  writeJson(p('script.json'), script);

  // Default without --beat-grid keeps beatGrid undefined for silent tts=none
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir], {cwd: REPO_ROOT, stdio: 'pipe'});
  assert.equal(readJson(p('timeline.json')).beatGrid, undefined);

  // With --beat-grid, single-track beat-segments resolves tapis-615.mp3 grid deterministically
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-grid'], {cwd: REPO_ROOT, stdio: 'pipe'});
  const tl = readJson(p('timeline.json'));
  assert.equal(tl.totalFrames, 720);
  assert.equal(tl.beatGrid.track, 'tapis-615.mp3');
  assert.equal(tl.beatGrid.bpm, tapisGrid.bpm);
  assert.deepEqual(tl.beatGrid.downbeats_s, tapisGrid.downbeats_s);

  // Pure synth:* beat-segments (e.g. synth:sizzle) resolves deterministic 108 BPM synth beatGrid with --beat-grid
  const synthScript = {
    ...script,
    beats: script.beats.map((b) => ({...b, score: {track: 'synth:sizzle'}})),
  };
  writeJson(p('script.json'), synthScript);
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-grid'], {cwd: REPO_ROOT, stdio: 'pipe'});
  const synthTl = readJson(p('timeline.json'));
  assert.equal(synthTl.beatGrid.track, 'synth:sizzle');
  assert.equal(synthTl.beatGrid.bpm, 108);
  assert.equal(synthTl.beatGrid.reliable, true);
  assert.equal(synthTl.beatGrid.downbeats_s[0], 0);
  assert.equal(synthTl.beatGrid.downbeats_s[1], Number((4 * (60 / 108)).toFixed(4)));
  writeJson(p('script.json'), script);

  // Custom --beat-grid-file overrides cleanly and invalidates voice cache signature
  const customGrid = p('custom_grid.json');
  writeJson(customGrid, {
    file: 'custom.mp3',
    bpm: 120,
    reliable: true,
    beats_s: [0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0],
    downbeats_s: [0.5, 2.5],
  });
  execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-grid-file', customGrid], {
    cwd: REPO_ROOT,
    stdio: 'pipe',
  });
  const customTl = readJson(p('timeline.json'));
  assert.equal(customTl.beatGrid.track, 'custom.mp3');
  assert.equal(customTl.beatGrid.bpm, 120);

  // Combining --beat-grid with --beat-grid-file fails fast
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/a2v.mjs', 'voice', '--film', dir, '--beat-grid', '--beat-grid-file', customGrid], {
      cwd: REPO_ROOT,
      stdio: 'pipe',
    }),
    /Cannot combine --beat-grid with --beat-grid-file/,
  );

  // Trailing --times without a value fails fast
  assert.throws(
    () => execFileSync(process.execPath, ['scripts/a2v.mjs', 'stills', '--film', dir, '--times'], {
      cwd: REPO_ROOT,
      stdio: 'pipe',
    }),
    /Missing value for --times/,
  );
});
